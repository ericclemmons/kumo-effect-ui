/**
 * The Effect UI counterpart of kumo-docs-astro's `extractDemoSnippet`: the
 * code a docs page shows for one of its own demos in `src/demos/**`, so the
 * sample is the source of the demo drawn above it.
 *
 * The snippet is the demo's `export const`, the top-level views, components
 * and messages it uses (followed transitively), and the imports they need.
 * As in kumo-docs-astro, data (array and object literals) and types are left
 * out, and comments are dropped.
 *
 * Imports of the workspace package `@kumo-effect/kumo` are shown as the name
 * the port is to be published under, so readers copy the npm import.
 */
import ts from "typescript";

/** The npm name the docs show for `@kumo-effect/kumo` (not published yet). */
export const PUBLISHED_PACKAGE = "@ericclemmons/kumo-effect-ui";

/** `@kumo-effect/kumo` (and subpaths) → `PUBLISHED_PACKAGE`, in a specifier. */
export const published = (from: string) =>
  from.replace(/^@kumo-effect\/kumo(?=\/|$)/, PUBLISHED_PACKAGE);

/** The same, for every quoted `@kumo-effect/kumo` specifier in a snippet. */
export const publishedIn = (code: string) =>
  code.replace(/(["'])@kumo-effect\/kumo(?=[/"'])/g, `$1${PUBLISHED_PACKAGE}`);

const isData = (node: ts.Expression | undefined): boolean => {
  if (!node) return true;
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node))
    return isData(node.expression);
  return (
    ts.isArrayLiteralExpression(node) ||
    ts.isObjectLiteralExpression(node) ||
    ts.isStringLiteral(node) ||
    ts.isNumericLiteral(node) ||
    ts.isNoSubstitutionTemplateLiteral(node)
  );
};

const references = (node: ts.Node): Set<string> => {
  const found = new Set<string>();
  const visit = (n: ts.Node) => {
    if (ts.isIdentifier(n)) {
      const parent = n.parent;
      const declared =
        (ts.isPropertyAccessExpression(parent) && parent.name === n) ||
        (ts.isPropertyAssignment(parent) && parent.name === n) ||
        (ts.isVariableDeclaration(parent) && parent.name === n) ||
        (ts.isParameter(parent) && parent.name === n) ||
        (ts.isBindingElement(parent) && parent.name === n) ||
        (ts.isPropertySignature(parent) && parent.name === n);
      if (!declared) found.add(n.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  return found;
};

/** The snippet for `export const <name>` in `source`, or a comment saying it wasn't found. */
export const extractEffectDemoSnippet = (
  source: string,
  name: string,
): string => {
  const file = ts.createSourceFile(
    "demo.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const imports: ts.ImportDeclaration[] = [];
  const declarations = new Map<string, ts.Statement>();
  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement)) imports.push(statement);
    else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations)
        if (
          ts.isIdentifier(declaration.name) &&
          !isData(declaration.initializer)
        )
          declarations.set(declaration.name.text, statement);
    } else if (ts.isFunctionDeclaration(statement) && statement.name)
      declarations.set(statement.name.text, statement);
  }

  const target = declarations.get(name);
  if (!target) return `// Could not find demo "${name}"`;

  const included = new Set<ts.Statement>([target]);
  const used = new Set<string>();
  const pending = [target];
  while (pending.length > 0) {
    for (const identifier of references(pending.pop()!)) {
      used.add(identifier);
      const helper = declarations.get(identifier);
      if (helper && !included.has(helper)) {
        included.add(helper);
        pending.push(helper);
      }
    }
  }

  const importLines = imports.flatMap((declaration) => {
    const clause = declaration.importClause;
    const from = published(
      (declaration.moduleSpecifier as ts.StringLiteral).text,
    );
    if (!clause) return [];
    const parts: string[] = [];
    if (clause.name && used.has(clause.name.text)) parts.push(clause.name.text);
    const bindings = clause.namedBindings;
    if (
      bindings &&
      ts.isNamespaceImport(bindings) &&
      used.has(bindings.name.text)
    )
      parts.push(`* as ${bindings.name.text}`);
    if (bindings && ts.isNamedImports(bindings)) {
      const named = bindings.elements
        .filter((element) => used.has(element.name.text))
        .map((element) => element.getText(file));
      if (named.length > 0) parts.push(`{ ${named.join(", ")} }`);
    }
    if (parts.length === 0) return [];
    const typeOnly = clause.isTypeOnly ? "type " : "";
    return [`import ${typeOnly}${parts.join(", ")} from "${from}";`];
  });

  const body = [...included]
    .sort((a, b) => a.pos - b.pos)
    .map((statement) => source.slice(statement.getStart(file), statement.end))
    .join("\n\n");
  return importLines.length > 0 ? `${importLines.join("\n")}\n\n${body}` : body;
};
