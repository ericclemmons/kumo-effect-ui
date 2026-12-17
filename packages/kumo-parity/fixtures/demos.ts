import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import {
  convertRoot,
  Evaluated,
  evaluateConstant,
  SETTER,
  type LocalComponent,
  type Scope,
} from "./jsx.ts";
import type { FixtureNode, PropValue } from "./spec.ts";

export interface Demo {
  file: string;
  /** Demo function name, for example `SelectBasicDemo`. */
  name: string;
  /** Component name derived from the file (`SelectDemo.tsx` → `Select`). */
  component: string;
  tree?: FixtureNode;
  error?: string;
}

const COMPONENT_ALIASES: Record<string, string> = {
  Dropdown: "DropdownMenu",
  Toast: "Toasty",
};

/** Read every `*Demo.tsx` file and turn each exported demo function into a static tree. */
export function readDemos(demosDir: string): Demo[] {
  const files = walk(demosDir).filter((file) => file.endsWith("Demo.tsx"));
  return files.flatMap((file) => readDemoFile(file, demosDir));
}

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function readDemoFile(file: string, root: string): Demo[] {
  const base = path.basename(file, "Demo.tsx");
  const component = COMPONENT_ALIASES[base] ?? base;
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const moduleScope: Scope = new Map();
  const states = new Set<string>();
  const icons = new Map<string, string>();
  for (const statement of source.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text.startsWith("@phosphor-icons/react")
    ) {
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings))
        for (const element of bindings.elements)
          icons.set(
            element.name.text,
            (element.propertyName ?? element.name).text,
          );
    }
  }
  for (const statement of source.statements) {
    collectImports(statement, file, moduleScope);
    collectEnum(statement, moduleScope);
    collectConsts(statement, moduleScope, states);
  }
  const locals = new Map<string, LocalComponent>();
  for (const statement of source.statements) {
    const local = localComponent(statement, moduleScope, states);
    if (local) locals.set(local.name, local.component);
  }

  const demos: Demo[] = [];
  for (const statement of source.statements) {
    const fn = demoFunction(statement);
    if (!fn) continue;
    const demo: Demo = {
      file: path.relative(root, file),
      name: fn.name,
      component,
    };
    try {
      const scope: Scope = new Map(moduleScope);
      const returned = collectBody(fn.body, scope, states);
      if (!returned) throw new Error("no JSX return");
      demo.tree = convertRoot(returned, scope, { states, locals, icons });
    } catch (error) {
      demo.error = (error as Error).message;
    }
    demos.push(demo);
  }
  return demos;
}

function demoFunction(
  statement: ts.Statement,
): { name: string; body: ts.ConciseBody } | undefined {
  const exported =
    ts.canHaveModifiers(statement) &&
    ts
      .getModifiers(statement)
      ?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  if (!exported) return undefined;
  if (
    ts.isFunctionDeclaration(statement) &&
    statement.name &&
    statement.body &&
    /Demo$/.test(statement.name.text)
  )
    return { name: statement.name.text, body: statement.body };
  if (ts.isVariableStatement(statement)) {
    const [declaration] = statement.declarationList.declarations;
    const init = declaration?.initializer;
    if (
      declaration &&
      ts.isIdentifier(declaration.name) &&
      /Demo$/.test(declaration.name.text) &&
      init &&
      (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
    )
      return { name: declaration.name.text, body: init.body };
  }
  return undefined;
}

/** A non-exported PascalCase component with no props or only `{ children }`. */
function localComponent(
  statement: ts.Statement,
  moduleScope: Scope,
  states: Set<string>,
): { name: string; component: LocalComponent } | undefined {
  let name: string | undefined;
  let fn:
    | ts.FunctionDeclaration
    | ts.ArrowFunction
    | ts.FunctionExpression
    | undefined;
  if (ts.isFunctionDeclaration(statement) && statement.name) {
    name = statement.name.text;
    fn = statement;
  } else if (ts.isVariableStatement(statement)) {
    const [declaration] = statement.declarationList.declarations;
    const init = declaration?.initializer;
    if (
      declaration &&
      ts.isIdentifier(declaration.name) &&
      init &&
      (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
    ) {
      name = declaration.name.text;
      fn = init;
    }
  }
  if (!name || !fn?.body || !/^[A-Z]/.test(name) || /Demo$/.test(name))
    return undefined;
  const props: string[] = [];
  const [param] = fn.parameters;
  if (param) {
    if (!ts.isObjectBindingPattern(param.name)) return undefined;
    for (const element of param.name.elements)
      if (ts.isIdentifier(element.name)) props.push(element.name.text);
    if (props.some((prop) => prop !== "children")) return undefined;
  }
  const scope: Scope = new Map(moduleScope);
  const body = collectBody(fn.body, scope, states);
  return body ? { name, component: { props, body, scope } } : undefined;
}

function parseModule(file: string): ts.SourceFile {
  return ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}

/** Bind constants imported from sibling demo data files (`./data/languages`). */
function collectImports(statement: ts.Statement, file: string, scope: Scope) {
  if (
    !ts.isImportDeclaration(statement) ||
    !ts.isStringLiteral(statement.moduleSpecifier) ||
    !statement.moduleSpecifier.text.startsWith(".")
  )
    return;
  const bindings = statement.importClause?.namedBindings;
  if (!bindings || !ts.isNamedImports(bindings)) return;
  const base = path.resolve(path.dirname(file), statement.moduleSpecifier.text);
  const target = [".ts", ".tsx"]
    .map((ext) => base + ext)
    .find((candidate) => fs.existsSync(candidate));
  if (!target) return;
  const module = parseModule(target);
  const moduleScope: Scope = new Map();
  for (const inner of module.statements) {
    collectEnum(inner, moduleScope);
    collectConsts(inner, moduleScope, new Set());
  }
  for (const element of bindings.elements) {
    if (element.isTypeOnly) continue;
    const init = moduleScope.get((element.propertyName ?? element.name).text);
    if (!init) continue;
    try {
      scope.set(
        element.name.text,
        init instanceof Evaluated
          ? init
          : new Evaluated(evaluateConstant(init, moduleScope)),
      );
    } catch {
      // Not a static value (for example a component); leave it unbound.
    }
  }
}

/** `enum ThemeType { dark = "dark" }` becomes the object `{ dark: "dark" }`. */
function collectEnum(statement: ts.Statement, scope: Scope) {
  if (!ts.isEnumDeclaration(statement)) return;
  const members: Record<string, PropValue> = {};
  let next = 0;
  for (const member of statement.members) {
    const init = member.initializer;
    let value: PropValue = next;
    if (init && ts.isStringLiteral(init)) value = init.text;
    else if (init && ts.isNumericLiteral(init)) value = Number(init.text);
    else if (init) return;
    if (typeof value === "number") next = value + 1;
    members[member.name.getText()] = value;
  }
  scope.set(statement.name.text, new Evaluated(members));
}

function collectConsts(
  statement: ts.Statement,
  scope: Scope,
  states: Set<string>,
) {
  if (!ts.isVariableStatement(statement)) return;
  for (const declaration of statement.declarationList.declarations) {
    const init = declaration.initializer;
    if (!init) continue;
    if (ts.isIdentifier(declaration.name)) {
      scope.set(declaration.name.text, init);
    } else if (
      ts.isArrayBindingPattern(declaration.name) &&
      ts.isCallExpression(init) &&
      isUseState(init.expression)
    ) {
      // const [value, setValue] = useState(initial)
      const [first, setter] = declaration.name.elements;
      const [initial] = init.arguments;
      if (setter && ts.isBindingElement(setter) && ts.isIdentifier(setter.name))
        scope.set(setter.name.text, SETTER);
      if (first && ts.isBindingElement(first) && ts.isIdentifier(first.name)) {
        // `useState()` with no argument starts as `undefined`, so the prop drops.
        if (!initial) scope.set(first.name.text, UNDEFINED);
        else if (!ts.isArrowFunction(initial)) {
          scope.set(first.name.text, initial);
          states.add(first.name.text);
        }
      }
    }
  }
}

const UNDEFINED = ts.factory.createIdentifier("undefined");

function isUseState(expression: ts.Expression): boolean {
  if (ts.isIdentifier(expression)) return expression.text === "useState";
  return (
    ts.isPropertyAccessExpression(expression) &&
    expression.name.text === "useState"
  );
}

/** Collect function-level consts and return the JSX of the last top-level `return`. */
function collectBody(
  body: ts.ConciseBody,
  scope: Scope,
  states: Set<string>,
): ts.Expression | undefined {
  if (!ts.isBlock(body)) return body;
  let returned: ts.Expression | undefined;
  for (const statement of body.statements) {
    collectConsts(statement, scope, states);
    if (ts.isReturnStatement(statement) && statement.expression)
      returned = statement.expression;
  }
  return returned;
}
