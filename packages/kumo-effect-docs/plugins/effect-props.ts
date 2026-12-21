/**
 * Props-table rows for an `@kumo-effect/kumo` component, read from its source
 * (the props parameter of the view function), so the API Reference shows the
 * Effect UI API and can't drift from it.
 *
 * `"Autocomplete"` reads the last parameter of the root view in
 * `src/components/autocomplete/autocomplete.ts` (the first argument of
 * `export const Autocomplete = Object.assign(Root, { … })`, or the exported
 * function itself); `"Autocomplete.Item"` reads the `Item` part.
 *
 * Syntax only (no type checker, which is too slow for a dev server):
 * interfaces and `extends` are followed in the file and its relative imports;
 * `keyof typeof X.size` becomes the keys' union; the default comes from
 * `@default`, else from the file's `KUMO_*_DEFAULT_VARIANTS`.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import ts from "typescript";

export interface EffectPropRow {
  readonly type: string;
  readonly required?: true;
  readonly optional?: true;
  readonly default?: string;
  readonly description?: string;
  readonly values?: ReadonlyArray<string>;
}

const componentsDir = resolve(
  import.meta.dirname,
  "../../kumo-effect/src/components",
);

const blocksDir = resolve(componentsDir, "../blocks");

const files = new Map<string, ts.SourceFile>();
const parse = (path: string) => {
  let file = files.get(path);
  if (!file) {
    file = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );
    files.set(path, file);
  }
  return file;
};

/** The paths the last `extractEffectProps` read, for the plugin to watch. */
export const readFiles = () => [...files.keys()];

const kebab = (name: string) =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** `components/<kebab>/<kebab>.ts`, else the component or block file that exports `name`. */
const componentFile = (name: string): string | undefined => {
  const guess = resolve(componentsDir, kebab(name), `${kebab(name)}.ts`);
  const exported = new RegExp(`^export (const|function) ${name}\\b`, "m");
  if (existsSync(guess) && exported.test(readFileSync(guess, "utf8")))
    return guess;
  for (const root of [componentsDir, blocksDir])
    for (const dir of readdirSync(root, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue;
      for (const file of readdirSync(resolve(root, dir.name))) {
        const path = resolve(root, dir.name, file);
        if (file.endsWith(".ts") && exported.test(readFileSync(path, "utf8")))
          return path;
      }
    }
  return undefined;
};

type Declaration =
  | ts.InterfaceDeclaration
  | ts.TypeAliasDeclaration
  | ts.VariableDeclaration
  | ts.FunctionDeclaration;

/** A top-level declaration named `name` in `file`, following relative imports. */
const find = (
  file: ts.SourceFile,
  name: string,
): { file: ts.SourceFile; node: Declaration } | undefined => {
  for (const statement of file.statements) {
    if (
      (ts.isInterfaceDeclaration(statement) ||
        ts.isTypeAliasDeclaration(statement) ||
        ts.isFunctionDeclaration(statement)) &&
      statement.name?.text === name
    )
      return { file, node: statement };
    if (ts.isVariableStatement(statement))
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name) && declaration.name.text === name)
          return { file, node: declaration };
    if (ts.isImportDeclaration(statement)) {
      const from = (statement.moduleSpecifier as ts.StringLiteral).text;
      const bindings = statement.importClause?.namedBindings;
      if (!from.startsWith(".") || !bindings || !ts.isNamedImports(bindings))
        continue;
      const element = bindings.elements.find((e) => e.name.text === name);
      if (!element) continue;
      const path = resolve(dirname(file.fileName), from);
      if (!existsSync(path)) continue;
      return find(parse(path), (element.propertyName ?? element.name).text);
    }
  }
  return undefined;
};

const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isAsExpression(node) || ts.isParenthesizedExpression(node)
    ? unwrap(node.expression)
    : node;

const objectProperty = (
  file: ts.SourceFile,
  object: ts.Expression,
  key: string,
): { file: ts.SourceFile; node: ts.Expression } | undefined => {
  object = unwrap(object);
  if (ts.isIdentifier(object)) {
    const found = find(file, object.text);
    return found &&
      ts.isVariableDeclaration(found.node) &&
      found.node.initializer
      ? objectProperty(found.file, found.node.initializer, key)
      : undefined;
  }
  if (ts.isPropertyAccessExpression(object)) {
    const parent = objectProperty(file, object.expression, object.name.text);
    return parent && objectProperty(parent.file, parent.node, key);
  }
  if (!ts.isObjectLiteralExpression(object)) return undefined;
  for (const property of object.properties)
    if (ts.isShorthandPropertyAssignment(property)) {
      if (property.name.text === key) return { file, node: property.name };
    } else if (
      ts.isPropertyAssignment(property) &&
      property.name.getText(file).replace(/["']/g, "") === key
    )
      return { file, node: property.initializer };
  return undefined;
};

/** `keyof typeof X.size` → the keys of `X.size`. */
const keyofValues = (
  file: ts.SourceFile,
  type: ts.TypeNode,
): string[] | undefined => {
  if (ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName)) {
    const found = find(file, type.typeName.text);
    return found && ts.isTypeAliasDeclaration(found.node)
      ? keyofValues(found.file, found.node.type)
      : undefined;
  }
  if (
    !ts.isTypeOperatorNode(type) ||
    type.operator !== ts.SyntaxKind.KeyOfKeyword ||
    !ts.isTypeQueryNode(type.type)
  )
    return undefined;
  const path = type.type.exprName.getText(file).split(".");
  let value: { file: ts.SourceFile; node: ts.Expression } | undefined;
  const [root, ...keys] = path;
  const found = find(file, root!);
  if (
    !found ||
    !ts.isVariableDeclaration(found.node) ||
    !found.node.initializer
  )
    return undefined;
  value = { file: found.file, node: found.node.initializer };
  for (const key of keys) {
    value = value && objectProperty(value.file, value.node, key);
  }
  const object = value && unwrap(value.node);
  if (!object || !ts.isObjectLiteralExpression(object)) return undefined;
  return object.properties.map((p) =>
    p.name!.getText(value!.file).replace(/["']/g, ""),
  );
};

/** `"a" | "b" | undefined` → `["a", "b"]`. */
const literalValues = (type: ts.TypeNode): string[] | undefined => {
  const parts = (ts.isUnionTypeNode(type) ? [...type.types] : [type]).filter(
    (t) => t.kind !== ts.SyntaxKind.UndefinedKeyword,
  );
  const values = parts.map((t) =>
    ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal)
      ? t.literal.text
      : undefined,
  );
  return values.length > 1 && values.every((v) => v !== undefined)
    ? (values as string[])
    : undefined;
};

const typeText = (file: ts.SourceFile, type: ts.TypeNode): string => {
  let parts = ts.isUnionTypeNode(type) ? [...type.types] : [type];
  parts = parts.filter((t) => t.kind !== ts.SyntaxKind.UndefinedKeyword);
  const [only] = parts;
  if (parts.length === 1 && only && ts.isParenthesizedTypeNode(only))
    return typeText(file, only.type);
  return parts
    .map((t) => t.getText(file))
    .join(" | ")
    .replace(/\s+/g, " ")
    .replace(/^\| /, "");
};

const defaults = (file: ts.SourceFile) => {
  for (const statement of file.statements)
    if (ts.isVariableStatement(statement))
      for (const declaration of statement.declarationList.declarations)
        if (
          ts.isIdentifier(declaration.name) &&
          /^KUMO_\w+_DEFAULT_VARIANTS$/.test(declaration.name.text) &&
          declaration.initializer
        )
          return declaration.initializer;
  return undefined;
};

const members = (
  file: ts.SourceFile,
  type: ts.TypeNode | undefined,
  out: Map<string, { file: ts.SourceFile; member: ts.PropertySignature }>,
) => {
  if (!type) return;
  if (ts.isTypeLiteralNode(type)) {
    for (const member of type.members)
      if (ts.isPropertySignature(member) && !out.has(member.name.getText(file)))
        out.set(member.name.getText(file).replace(/["']/g, ""), {
          file,
          member,
        });
    return;
  }
  if (ts.isIntersectionTypeNode(type)) {
    for (const part of type.types) members(file, part, out);
    return;
  }
  if (!ts.isTypeReferenceNode(type) || !ts.isIdentifier(type.typeName)) return;
  // `Omit<T, "a" | "b">` / `Pick<T, "a">`.
  const [target, keys] = type.typeArguments ?? [];
  if (
    (type.typeName.text === "Omit" || type.typeName.text === "Pick") &&
    target &&
    keys
  ) {
    const listed = new Set(literalValues(keys) ?? []);
    if (ts.isLiteralTypeNode(keys) && ts.isStringLiteral(keys.literal))
      listed.add(keys.literal.text);
    const inner = new Map<
      string,
      { file: ts.SourceFile; member: ts.PropertySignature }
    >();
    members(file, target, inner);
    const pick = type.typeName.text === "Pick";
    for (const [name, value] of inner)
      if (listed.has(name) === pick && !out.has(name)) out.set(name, value);
    return;
  }
  const found = find(file, type.typeName.text);
  if (!found) return;
  if (ts.isTypeAliasDeclaration(found.node)) {
    members(found.file, found.node.type, out);
    return;
  }
  if (!ts.isInterfaceDeclaration(found.node)) return;
  members(
    found.file,
    ts.factory.createTypeLiteralNode(found.node.members),
    out,
  );
  for (const clause of found.node.heritageClauses ?? [])
    for (const base of clause.types)
      if (ts.isIdentifier(base.expression))
        members(
          found.file,
          ts.factory.createTypeReferenceNode(base.expression),
          out,
        );
};

const viewFunction = (
  file: ts.SourceFile,
  name: string,
): ts.SignatureDeclaration | undefined => {
  const found = find(file, name);
  if (!found) return undefined;
  if (ts.isFunctionDeclaration(found.node)) return found.node;
  if (!ts.isVariableDeclaration(found.node) || !found.node.initializer)
    return undefined;
  const init = unwrap(found.node.initializer);
  if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) return init;
  // `export const Button: { … } = renderButton as never`.
  if (ts.isIdentifier(init)) return viewFunction(found.file, init.text);
  // `{ Root, Trigger, … }`: the root view.
  if (ts.isObjectLiteralExpression(init)) {
    const root = objectProperty(found.file, init, "Root");
    return root && ts.isIdentifier(root.node)
      ? viewFunction(root.file, root.node.text)
      : undefined;
  }
  // `Object.assign(Root, { Part, … })`: the root view.
  if (ts.isCallExpression(init) && init.arguments[0]) {
    const [first] = init.arguments;
    return ts.isIdentifier(first)
      ? viewFunction(found.file, first.text)
      : undefined;
  }
  return undefined;
};

const partFunction = (file: ts.SourceFile, component: string, part: string) => {
  const found = find(file, component);
  const init =
    found && ts.isVariableDeclaration(found.node) && found.node.initializer
      ? unwrap(found.node.initializer)
      : undefined;
  const parts =
    init && ts.isCallExpression(init)
      ? init.arguments[1]
      : init && ts.isObjectLiteralExpression(init)
        ? init
        : undefined;
  const property = parts && objectProperty(file, parts, part);
  return property && ts.isIdentifier(property.node)
    ? viewFunction(property.file, property.node.text)
    : undefined;
};

/** Props rows for `"Name"` or `"Name.Part"`. Throws when it can't find them. */
export const extractEffectProps = (
  component: string,
): Record<string, EffectPropRow> => {
  // Parsed afresh each call, so edits to the component show on reload.
  files.clear();
  const [name = "", part] = component.split(".");
  const path = componentFile(name);
  if (!path)
    throw new Error(
      `effectProps("${component}"): no export in ${componentsDir}`,
    );
  const file = parse(path);
  const fn = part ? partFunction(file, name, part) : viewFunction(file, name);
  if (!fn) throw new Error(`effectProps("${component}"): no view function`);
  const props = fn.parameters[fn.parameters.length - 1];
  const found = new Map<
    string,
    { file: ts.SourceFile; member: ts.PropertySignature }
  >();
  members(fn.getSourceFile(), props?.type, found);
  const variantDefaults = defaults(file);

  const rows: Record<string, EffectPropRow> = {};
  for (const [prop, { file: memberFile, member }] of found) {
    if (!member.type) continue;
    const values =
      keyofValues(memberFile, member.type) ?? literalValues(member.type);
    const docs = ts.getJSDocCommentsAndTags(member).filter(ts.isJSDoc);
    const description = docs
      .map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? "")
      .join(" ")
      .trim();
    const tagged = ts
      .getJSDocTags(member)
      .find((tag) => tag.tagName.text === "default");
    let fallback: string | undefined;
    if (!tagged && variantDefaults) {
      const value = objectProperty(file, variantDefaults, prop);
      if (value && ts.isStringLiteral(unwrap(value.node)))
        fallback = (unwrap(value.node) as ts.StringLiteral).text;
    }
    const taggedDefault = tagged
      ? ts
          .getTextOfJSDocComment(tagged.comment)
          ?.trim()
          .replace(/^"(.*)"$/, "$1")
      : undefined;
    const value = taggedDefault ?? fallback;
    rows[prop] = {
      type: values ? "enum" : typeText(memberFile, member.type),
      ...(values ? { values } : {}),
      ...(member.questionToken ? { optional: true } : { required: true }),
      ...(value !== undefined ? { default: value } : {}),
      ...(description ? { description } : {}),
    };
  }
  return rows;
};
