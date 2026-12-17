import { ChartPalette, cn } from "@cloudflare/kumo";
import ts from "typescript";
import type { FixtureNode, PropValue } from "./spec.ts";

export class UnsupportedJsx extends Error {}

/** Identifiers that resolve to literal expressions (module constants, `useState` initial values). */
export type Scope = Map<string, ts.Expression | Evaluated>;

/** An already evaluated value, for example a `.map()` callback argument. */
export class Evaluated {
  readonly value: PropValue;
  constructor(value: PropValue) {
    this.value = value;
  }
}

let scope: Scope = new Map();
let options: ConvertOptions = {};
let idCount = 0;
const childrenStack: Array<Array<FixtureNode | string>> = [];

/** A component defined in the demo file, expanded inline. */
export interface LocalComponent {
  /** Destructured prop names. Only `children` is substituted. */
  props: string[];
  body: ts.Expression;
  scope: Scope;
}

export interface ConvertOptions {
  /** `useState` value names. Controlled props bound to them become `default*` props. */
  states?: Set<string>;
  locals?: Map<string, LocalComponent>;
  /** Names imported from `@phosphor-icons/react`. */
  icons?: Map<string, string>;
}

const CHILDREN = ts.factory.createIdentifier("__parity_children__");
const UNCONTROLLED: Record<string, string> = {
  value: "defaultValue",
  checked: "defaultChecked",
  open: "defaultOpen",
  pressed: "defaultPressed",
};

/** Scope marker for a `useState` setter. Props bound to it are dropped like event handlers. */
export const SETTER = ts.factory.createIdentifier("__parity_setter__");

/** Parse a static JSX snippet (a registry example) into a fixture tree. */
export function parseJsx(source: string): FixtureNode {
  const file = ts.createSourceFile(
    "example.tsx",
    `const __example = (<>${source}</>);`,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const statement = file.statements[0];
  if (!statement || !ts.isVariableStatement(statement))
    throw new UnsupportedJsx("no expression");
  const [declaration] = statement.declarationList.declarations;
  let expression = declaration?.initializer;
  while (expression && ts.isParenthesizedExpression(expression))
    expression = expression.expression;
  if (!expression || !ts.isJsxFragment(expression))
    throw new UnsupportedJsx("not JSX");
  return convertRoot(expression, new Map());
}

/** Convert a JSX expression from a parsed file, resolving identifiers through `rootScope`. */
export function convertRoot(
  expression: ts.Expression,
  rootScope: Scope,
  convertOptions: ConvertOptions = {},
): FixtureNode {
  scope = rootScope;
  options = convertOptions;
  idCount = 0;
  return convertExpression(expression);
}

/** Evaluate a constant in its own module scope, for example an export of a sibling data file. */
export function evaluateConstant(
  expression: ts.Expression,
  moduleScope: Scope,
): PropValue {
  const [outerScope, outerOptions] = [scope, options];
  scope = moduleScope;
  options = {};
  try {
    return convertValue(expression, "constant");
  } finally {
    scope = outerScope;
    options = outerOptions;
  }
}

function convertExpression(expression: ts.Expression): FixtureNode {
  while (ts.isParenthesizedExpression(expression))
    expression = expression.expression;
  if (ts.isJsxElement(expression) || ts.isJsxSelfClosingElement(expression))
    return convertElement(expression);
  if (!ts.isJsxFragment(expression)) throw new UnsupportedJsx("not JSX");
  const children = convertChildren(expression.children);
  const elements = children.filter(
    (child): child is FixtureNode => typeof child !== "string",
  );
  if (children.length === 1 && elements.length === 1) return elements[0]!;
  return { type: "Fragment", children };
}

function tagName(name: ts.JsxTagNameExpression): string {
  if (ts.isIdentifier(name)) return name.text;
  if (ts.isPropertyAccessExpression(name))
    return `${tagName(name.expression)}.${name.name.text}`;
  throw new UnsupportedJsx(`tag ${name.getText()}`);
}

function convertElement(
  node: ts.JsxElement | ts.JsxSelfClosingElement | ts.JsxFragment,
  forwardedProps?: string,
): FixtureNode {
  if (ts.isJsxFragment(node))
    return { type: "Fragment", children: convertChildren(node.children) };
  const opening = ts.isJsxElement(node) ? node.openingElement : node;
  const local = options.locals?.get(tagName(opening.tagName));
  if (local) return expandLocal(local, node);
  const type = tagName(opening.tagName);
  const result: FixtureNode = { type: options.icons?.get(type) ?? type };
  const props: Record<string, PropValue> = {};
  for (const attribute of opening.attributes.properties) {
    if (ts.isJsxSpreadAttribute(attribute)) {
      // `render={(props) => <Button {...props} />}` is the same as `render={<Button />}`.
      if (
        forwardedProps &&
        ts.isIdentifier(attribute.expression) &&
        attribute.expression.text === forwardedProps
      )
        continue;
      throw new UnsupportedJsx("spread props");
    }
    const name = attribute.name.getText();
    // Event handlers and refs are dropped: fixtures are uncontrolled.
    if (/^on[A-Z]/.test(name) || name === "ref" || name === "key") continue;
    const initializer = attribute.initializer;
    if (!initializer) props[name] = true;
    else if (ts.isStringLiteral(initializer)) props[name] = initializer.text;
    else if (ts.isJsxExpression(initializer)) {
      if (!initializer.expression) continue;
      const expression = initializer.expression;
      if (ts.isIdentifier(expression) && scope.get(expression.text) === SETTER)
        continue;
      // `prop={undefined}` (for example `useState()` with no initial value) is the same as leaving the prop out.
      if (isUndefined(expression)) continue;
      const uncontrolled = UNCONTROLLED[name];
      const isState =
        ts.isIdentifier(expression) && options.states?.has(expression.text);
      const value = convertValue(expression, name);
      if (containsInternal(value))
        throw new UnsupportedJsx(`Set or Date in ${name}`);
      props[isState && uncontrolled ? uncontrolled : name] = value;
    } else props[name] = { $element: convertElement(initializer) };
  }
  if (Object.keys(props).length) result.props = props;
  if (ts.isJsxElement(node)) {
    const children = convertChildren(node.children);
    if (children.length) result.children = children;
  }
  return result;
}

function convertChildren(
  children: ts.NodeArray<ts.JsxChild>,
): Array<FixtureNode | string> {
  const out: Array<FixtureNode | string> = [];
  for (const child of children) {
    if (ts.isJsxText(child)) {
      const text = jsxText(child.text);
      if (text) out.push(text);
    } else if (ts.isJsxExpression(child)) {
      if (!child.expression) continue;
      if (
        ts.isIdentifier(child.expression) &&
        scope.get(child.expression.text) === CHILDREN
      ) {
        out.push(...(childrenStack.at(-1) ?? []));
        continue;
      }
      const value = convertValue(child.expression, "children");
      for (const item of Array.isArray(value) ? value : [value]) {
        if (typeof item === "string" || typeof item === "number")
          out.push(String(item));
        else if (item && typeof item === "object" && "$element" in item)
          out.push(item.$element as FixtureNode);
        else if (item === null || typeof item === "boolean") continue;
        else throw new UnsupportedJsx("non-text child expression");
      }
    } else out.push(convertElement(child));
  }
  // Merge adjacent strings the way React renders them.
  return out.reduce<Array<FixtureNode | string>>((acc, item) => {
    const last = acc.at(-1);
    if (typeof item === "string" && typeof last === "string")
      acc[acc.length - 1] = last + item;
    else acc.push(item);
    return acc;
  }, []);
}

function expandLocal(
  local: LocalComponent,
  node: ts.JsxElement | ts.JsxSelfClosingElement,
): FixtureNode {
  const children = ts.isJsxElement(node) ? convertChildren(node.children) : [];
  const outer = scope;
  scope = new Map(local.scope);
  if (local.props.includes("children")) scope.set("children", CHILDREN);
  childrenStack.push(children);
  try {
    return convertExpression(local.body);
  } finally {
    childrenStack.pop();
    scope = outer;
  }
}

/** JSX whitespace rules: trim lines, drop whitespace-only lines, join with a space. */
function jsxText(raw: string): string {
  const lines = raw.split(/\r\n|\n|\r/);
  let result = "";
  lines.forEach((line, index) => {
    let text = line.replace(/\t/g, " ");
    if (index !== 0) text = text.replace(/^[ ]+/, "");
    if (index !== lines.length - 1) text = text.replace(/[ ]+$/, "");
    if (text) {
      if (result && index !== 0) result += " ";
      result += text;
    }
  });
  return result;
}

function convertValue(expression: ts.Expression, prop: string): PropValue {
  if (ts.isParenthesizedExpression(expression))
    return convertValue(expression.expression, prop);
  if (
    ts.isStringLiteral(expression) ||
    ts.isNoSubstitutionTemplateLiteral(expression)
  )
    return expression.text;
  if (ts.isNumericLiteral(expression)) return Number(expression.text);
  if (
    ts.isPrefixUnaryExpression(expression) &&
    expression.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(expression.operand)
  )
    return -Number(expression.operand.text);
  if (expression.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (expression.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (expression.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression))
    return convertValue(expression.expression, prop);
  if (ts.isIdentifier(expression)) {
    if (expression.text === "undefined") return null;
    const bound = scope.get(expression.text);
    if (bound === CHILDREN)
      return (childrenStack.at(-1) ?? []).map((child) =>
        typeof child === "string" ? child : { $element: child },
      );
    if (bound instanceof Evaluated) return bound.value;
    const icon = options.icons?.get(expression.text);
    if (!bound && icon) return { $icon: icon };
    if (bound) return convertValue(bound, prop);
    if (/Icon$/.test(expression.text)) return { $icon: expression.text };
    if (expression.text === "echarts") return { $module: "echarts" };
    throw new UnsupportedJsx(`identifier ${expression.text} in ${prop}`);
  }
  if (ts.isArrowFunction(expression) && prop === "render") {
    const [param] = expression.parameters;
    let body: ts.ConciseBody = expression.body;
    while (ts.isParenthesizedExpression(body)) body = body.expression;
    if (ts.isJsxElement(body) || ts.isJsxSelfClosingElement(body))
      return {
        $element: convertElement(
          body,
          param && ts.isIdentifier(param.name) ? param.name.text : undefined,
        ),
      };
  }
  if (
    ts.isJsxElement(expression) ||
    ts.isJsxSelfClosingElement(expression) ||
    ts.isJsxFragment(expression)
  )
    return { $element: convertElement(expression) };
  if (ts.isArrayLiteralExpression(expression))
    return expression.elements.flatMap((element) => {
      if (!ts.isSpreadElement(element)) return [convertValue(element, prop)];
      const spread = convertValue(element.expression, prop);
      if (isSet(spread)) return spread.$set;
      if (!Array.isArray(spread))
        throw new UnsupportedJsx(`spread of non-array in ${prop}`);
      return spread;
    });
  if (ts.isObjectLiteralExpression(expression)) {
    const object: Record<string, PropValue> = {};
    for (const property of expression.properties) {
      if (ts.isShorthandPropertyAssignment(property)) {
        object[property.name.text] = convertValue(property.name, prop);
        continue;
      }
      if (ts.isSpreadAssignment(property)) {
        const spread = convertValue(property.expression, prop);
        if (spread === null) continue;
        if (!isPlainObject(spread))
          throw new UnsupportedJsx(`spread of non-object in ${prop}`);
        Object.assign(object, spread);
        continue;
      }
      if (!ts.isPropertyAssignment(property))
        throw new UnsupportedJsx(`object member in ${prop}`);
      const key = property.name;
      const keyText =
        ts.isIdentifier(key) ||
        ts.isStringLiteral(key) ||
        ts.isNumericLiteral(key)
          ? key.text
          : undefined;
      if (keyText === undefined)
        throw new UnsupportedJsx(`computed key in ${prop}`);
      object[keyText] = convertValue(property.initializer, prop);
    }
    return object;
  }
  const evaluated = evaluate(expression, prop);
  if (evaluated) return evaluated.value;
  throw new UnsupportedJsx(`${ts.SyntaxKind[expression.kind]} in ${prop}`);
}

const scalarText = (value: PropValue): string =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean"
    ? String(value)
    : "";

const isPlainObject = (value: PropValue): value is Record<string, PropValue> =>
  !!value &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  !("$element" in value) &&
  !("$icon" in value) &&
  !("$module" in value) &&
  !isSet(value) &&
  !isDate(value);

const truthy = (value: PropValue) =>
  Array.isArray(value) || (value !== null && typeof value === "object")
    ? true
    : Boolean(value);

/**
 * Sets and dates only exist while evaluating (`selected.has(id)`,
 * `today.getMonth()`). The fixture spec is JSON, so they must not reach a prop.
 */
type SetValue = { $set: PropValue[] };
type DateValue = { $date: number };

const isSet = (value: PropValue): value is SetValue =>
  !!value &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  "$set" in value;

const isDate = (value: PropValue): value is DateValue =>
  !!value &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  "$date" in value;

function containsInternal(value: PropValue): boolean {
  if (Array.isArray(value)) return value.some(containsInternal);
  if (!value || typeof value !== "object") return false;
  if (isSet(value) || isDate(value)) return true;
  if ("$element" in value) return false;
  return Object.values(value).some((inner) =>
    containsInternal(inner as PropValue),
  );
}

/** Matches `FIXED_TIME` in src/capture.ts, the clock every capture runs with. */
const NOW = Date.parse("2026-01-15T12:00:00Z");

/** Whether `expression` is `undefined`, directly, through a binding or via an optional chain on it. */
function isUndefined(expression: ts.Expression): boolean {
  while (
    ts.isParenthesizedExpression(expression) ||
    ts.isAsExpression(expression) ||
    ts.isNonNullExpression(expression)
  )
    expression = expression.expression;
  if (ts.isIdentifier(expression)) {
    if (expression.text === "undefined") return !scope.has("undefined");
    const bound = scope.get(expression.text);
    return !!bound && !(bound instanceof Evaluated) && isUndefined(bound);
  }
  if (
    (ts.isPropertyAccessExpression(expression) ||
      ts.isElementAccessExpression(expression) ||
      ts.isCallExpression(expression)) &&
    expression.questionDotToken
  )
    return isUndefined(expression.expression);
  if (
    ts.isPropertyAccessExpression(expression) ||
    ts.isElementAccessExpression(expression) ||
    ts.isCallExpression(expression)
  )
    return inOptionalChain(expression) && isUndefined(expression.expression);
  return false;
}

/** Whether a property access or call sits in an optional chain (`a?.b.c()`). */
function inOptionalChain(expression: ts.Node): boolean {
  let node: ts.Node = expression;
  while (
    ts.isPropertyAccessExpression(node) ||
    ts.isElementAccessExpression(node) ||
    ts.isCallExpression(node)
  ) {
    if (node.questionDotToken) return true;
    node = node.expression;
  }
  return false;
}

/** Pure Kumo helpers, called at build time with the published package. */
const KUMO_CALLS: Record<string, (...args: never[]) => unknown> = {
  cn,
  "ChartPalette.semantic": ChartPalette.semantic,
  "ChartPalette.categorical": ChartPalette.categorical,
  "ChartPalette.text": ChartPalette.text,
};

function evaluateNew(
  expression: ts.NewExpression,
  prop: string,
): Evaluated | undefined {
  const name = expression.expression.getText();
  const args = (expression.arguments ?? []).map((arg) =>
    convertValue(arg, prop),
  );
  if (name === "Set") {
    const [items] = args;
    if (items === undefined || items === null)
      return new Evaluated({ $set: [] });
    if (!Array.isArray(items)) return undefined;
    return new Evaluated({
      $set: items.filter(
        (item, index) =>
          items.findIndex((other) => sameValue(other, item)) === index,
      ),
    });
  }
  if (name === "Date") {
    if (args.length === 0) return new Evaluated({ $date: NOW });
    if (args.length === 1 && typeof args[0] === "number")
      return new Evaluated({ $date: args[0] });
    if (args.length === 1 && isDate(args[0]!))
      return new Evaluated({ $date: args[0].$date });
    if (args.every((arg) => typeof arg === "number")) {
      // Captures run with `timezoneId: "UTC"`, so local time is UTC.
      const [year, month, day = 1, ...rest] = args as number[];
      return new Evaluated({ $date: Date.UTC(year!, month!, day, ...rest) });
    }
  }
  return undefined;
}

const sameValue = (a: PropValue, b: PropValue) =>
  a === b ||
  (a !== null &&
    typeof a === "object" &&
    JSON.stringify(a) === JSON.stringify(b));

const DATE_METHODS: Record<string, (date: Date) => number> = {
  getFullYear: (date) => date.getUTCFullYear(),
  getMonth: (date) => date.getUTCMonth(),
  getDate: (date) => date.getUTCDate(),
  getDay: (date) => date.getUTCDay(),
  getHours: (date) => date.getUTCHours(),
  getMinutes: (date) => date.getUTCMinutes(),
  getTime: (date) => date.getTime(),
};

/** Calls to hooks, demo-local functions and pure Kumo helpers. */
function evaluateCall(
  expression: ts.CallExpression,
  prop: string,
): Evaluated | undefined {
  const value = (inner: ts.Expression) => convertValue(inner, prop);
  const callee = expression.expression;
  const name = callee.getText();
  const args = expression.arguments;
  const [head] = name.split(".");
  if (head && scope.has(head) && !ts.isIdentifier(callee)) return undefined;
  // Both apps get the same tree, so reading the theme as light keeps them comparable.
  if (name === "useIsDarkMode" && !scope.has(name)) return new Evaluated(false);
  if (name === "useId" || name === "React.useId")
    return new Evaluated(`parity-id-${idCount++}`);
  const [factory] = args;
  if (
    (name === "useMemo" || name === "React.useMemo") &&
    factory &&
    (ts.isArrowFunction(factory) || ts.isFunctionExpression(factory))
  )
    return new Evaluated(callWith(factory, [], prop));
  const kumoCall = KUMO_CALLS[name];
  if (kumoCall && !scope.has(head!)) {
    const values = args.map(value);
    if (values.some((arg) => arg !== null && typeof arg === "object"))
      return undefined;
    const result = (kumoCall as (...a: unknown[]) => unknown)(...values);
    if (
      typeof result === "string" ||
      typeof result === "number" ||
      typeof result === "boolean"
    )
      return new Evaluated(result);
    return undefined;
  }
  if (name === "String" && args[0]) {
    const arg = value(args[0]);
    if (arg !== null && typeof arg === "object") return undefined;
    return new Evaluated(String(arg));
  }
  if (name === "Number" && args[0])
    return new Evaluated(Number(value(args[0])));
  if (ts.isIdentifier(callee)) {
    const bound = scope.get(callee.text);
    if (
      bound &&
      !(bound instanceof Evaluated) &&
      (ts.isArrowFunction(bound) || ts.isFunctionExpression(bound))
    )
      return new Evaluated(callWith(bound, args.map(value), prop));
  }
  return undefined;
}

/** Built-in methods on evaluated arrays, strings, numbers, sets and dates. */
function evaluateMethod(
  target: PropValue,
  method: string,
  expression: ts.CallExpression,
  prop: string,
): Evaluated | undefined {
  const value = (inner: ts.Expression) => convertValue(inner, prop);
  const [first] = expression.arguments;
  const callback =
    first && (ts.isArrowFunction(first) || ts.isFunctionExpression(first))
      ? first
      : undefined;
  if (isSet(target) && method === "has" && first) {
    const needle = value(first);
    return new Evaluated(target.$set.some((item) => sameValue(item, needle)));
  }
  if (isDate(target)) {
    const read = DATE_METHODS[method];
    return read ? new Evaluated(read(new Date(target.$date))) : undefined;
  }
  if (Array.isArray(target)) {
    if (method === "includes" && first) {
      const needle = value(first);
      return new Evaluated(target.some((item) => sameValue(item, needle)));
    }
    if (method === "indexOf" && first) {
      const needle = value(first);
      return new Evaluated(target.findIndex((item) => sameValue(item, needle)));
    }
    if (!callback) return undefined;
    const test = (item: PropValue, index: number) =>
      truthy(callWith(callback, [item, index], prop));
    switch (method) {
      case "find":
        return new Evaluated(target.find(test) ?? null);
      case "findIndex":
        return new Evaluated(target.findIndex(test));
      case "some":
        return new Evaluated(target.some(test));
      case "every":
        return new Evaluated(target.every(test));
    }
    return undefined;
  }
  const args = expression.arguments.map(value);
  if (typeof target === "string") {
    const string: Record<string, () => PropValue> = {
      toUpperCase: () => target.toUpperCase(),
      toLowerCase: () => target.toLowerCase(),
      trim: () => target.trim(),
      startsWith: () => target.startsWith(String(args[0])),
      endsWith: () => target.endsWith(String(args[0])),
      includes: () => target.includes(String(args[0])),
      charAt: () => target.charAt(Number(args[0] ?? 0)),
      slice: () => target.slice(...(args as number[])),
      padStart: () => target.padStart(Number(args[0]), String(args[1] ?? " ")),
      toString: () => target,
    };
    return string[method] ? new Evaluated(string[method]()) : undefined;
  }
  if (typeof target === "number") {
    if (method === "toFixed")
      return new Evaluated(target.toFixed(Number(args[0] ?? 0)));
    if (method === "toString") return new Evaluated(String(target));
  }
  return undefined;
}

/** A tiny static evaluator for the expressions docs demos use on constant data. */
function evaluate(
  expression: ts.Expression,
  prop: string,
): Evaluated | undefined {
  const value = (inner: ts.Expression) => convertValue(inner, prop);
  if (ts.isPropertyAccessExpression(expression)) {
    const target = value(expression.expression);
    const key = expression.name.text;
    if (Array.isArray(target) && key === "length")
      return new Evaluated(target.length);
    if (typeof target === "string" && key === "length")
      return new Evaluated(target.length);
    if (isSet(target))
      return key === "size" ? new Evaluated(target.$set.length) : undefined;
    if (isPlainObject(target)) return new Evaluated(target[key] ?? null);
    if (target === null && inOptionalChain(expression))
      return new Evaluated(null);
    return undefined;
  }
  if (ts.isElementAccessExpression(expression)) {
    const target = value(expression.expression);
    const key = value(expression.argumentExpression);
    if (Array.isArray(target) && typeof key === "number")
      return new Evaluated(target[key] ?? null);
    if (isPlainObject(target) && typeof key === "string")
      return new Evaluated(target[key] ?? null);
    return undefined;
  }
  if (ts.isTemplateExpression(expression)) {
    let text = expression.head.text;
    for (const span of expression.templateSpans) {
      const part = value(span.expression);
      if (part !== null && typeof part === "object")
        throw new UnsupportedJsx(`object in template in ${prop}`);
      text += String(part) + span.literal.text;
    }
    return new Evaluated(text);
  }
  if (ts.isConditionalExpression(expression))
    return new Evaluated(
      truthy(value(expression.condition))
        ? value(expression.whenTrue)
        : value(expression.whenFalse),
    );
  if (
    ts.isPrefixUnaryExpression(expression) &&
    expression.operator === ts.SyntaxKind.ExclamationToken
  )
    return new Evaluated(!truthy(value(expression.operand)));
  if (ts.isBinaryExpression(expression)) {
    const op = expression.operatorToken.kind;
    const left = value(expression.left);
    if (op === ts.SyntaxKind.AmpersandAmpersandToken)
      return new Evaluated(truthy(left) ? value(expression.right) : left);
    if (op === ts.SyntaxKind.BarBarToken)
      return new Evaluated(truthy(left) ? left : value(expression.right));
    if (op === ts.SyntaxKind.QuestionQuestionToken)
      return new Evaluated(left ?? value(expression.right));
    const right = value(expression.right);
    const comparable = (v: PropValue) => v === null || typeof v !== "object";
    if (!comparable(left) || !comparable(right)) return undefined;
    const l = left as string | number | boolean | null;
    const r = right as string | number | boolean | null;
    switch (op) {
      case ts.SyntaxKind.EqualsEqualsEqualsToken:
      case ts.SyntaxKind.EqualsEqualsToken:
        return new Evaluated(l === r);
      case ts.SyntaxKind.ExclamationEqualsEqualsToken:
      case ts.SyntaxKind.ExclamationEqualsToken:
        return new Evaluated(l !== r);
      case ts.SyntaxKind.LessThanToken:
        return new Evaluated((l as number) < (r as number));
      case ts.SyntaxKind.GreaterThanToken:
        return new Evaluated((l as number) > (r as number));
      case ts.SyntaxKind.LessThanEqualsToken:
        return new Evaluated((l as number) <= (r as number));
      case ts.SyntaxKind.GreaterThanEqualsToken:
        return new Evaluated((l as number) >= (r as number));
      case ts.SyntaxKind.PlusToken:
        return new Evaluated(
          typeof l === "number" && typeof r === "number"
            ? l + r
            : String(l) + String(r),
        );
      case ts.SyntaxKind.MinusToken:
        return new Evaluated((l as number) - (r as number));
      case ts.SyntaxKind.AsteriskToken:
        return new Evaluated((l as number) * (r as number));
      case ts.SyntaxKind.SlashToken:
        return new Evaluated((l as number) / (r as number));
      case ts.SyntaxKind.PercentToken:
        return new Evaluated((l as number) % (r as number));
    }
    return undefined;
  }
  if (ts.isNewExpression(expression)) return evaluateNew(expression, prop);
  if (ts.isCallExpression(expression)) {
    const special = evaluateCall(expression, prop);
    if (special) return special;
  }
  if (
    ts.isCallExpression(expression) &&
    ts.isPropertyAccessExpression(expression.expression) &&
    !["Array", "Object"].includes(expression.expression.expression.getText())
  ) {
    const method = expression.expression.name.text;
    const target = value(expression.expression.expression);
    const [callback] = expression.arguments;
    if (target === null && inOptionalChain(expression))
      return new Evaluated(null);
    const builtin = evaluateMethod(target, method, expression, prop);
    if (builtin) return builtin;
    if (Array.isArray(target) && method === "join") {
      const separator = callback ? scalarText(value(callback)) : ",";
      return new Evaluated(target.map(String).join(String(separator)));
    }
    if (
      Array.isArray(target) &&
      (method === "map" || method === "filter") &&
      callback &&
      (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))
    ) {
      const results = target.map((item, index) =>
        callWith(callback, [item, index], prop),
      );
      return new Evaluated(
        method === "map"
          ? results
          : target.filter((_, index) => truthy(results[index]!)),
      );
    }
    if (Array.isArray(target) && method === "slice") {
      const [start, end] = expression.arguments.map(value) as Array<
        number | undefined
      >;
      return new Evaluated(target.slice(start, end));
    }
  }
  if (
    ts.isCallExpression(expression) &&
    expression.expression.getText() === "Array.from"
  ) {
    const [source, mapper] = expression.arguments;
    const from = source ? value(source) : null;
    const items = Array.isArray(from)
      ? from
      : isSet(from)
        ? from.$set
        : isPlainObject(from) && typeof from.length === "number"
          ? Array.from({ length: from.length }, () => null)
          : undefined;
    if (!items) return undefined;
    if (!mapper) return new Evaluated(items);
    if (!ts.isArrowFunction(mapper) && !ts.isFunctionExpression(mapper))
      return undefined;
    return new Evaluated(
      items.map((item, index) => callWith(mapper, [item, index], prop)),
    );
  }
  if (
    ts.isCallExpression(expression) &&
    ts.isPropertyAccessExpression(expression.expression) &&
    ts.isIdentifier(expression.expression.expression) &&
    expression.expression.expression.text === "Object"
  ) {
    const [arg] = expression.arguments;
    const target = arg ? value(arg) : null;
    if (!isPlainObject(target)) return undefined;
    const method = expression.expression.name.text;
    if (method === "entries")
      return new Evaluated(Object.entries(target).map(([k, v]) => [k, v]));
    if (method === "keys") return new Evaluated(Object.keys(target));
    if (method === "values") return new Evaluated(Object.values(target));
  }
  return undefined;
}

/** Call an inline callback with evaluated arguments by binding its parameters in a child scope. */
function callWith(
  fn: ts.ArrowFunction | ts.FunctionExpression,
  args: PropValue[],
  prop: string,
): PropValue {
  const outer = scope;
  scope = new Map(outer);
  try {
    fn.parameters.forEach((param, index) => {
      const arg = args[index];
      bindPattern(
        param.name,
        arg === undefined && param.initializer
          ? convertValue(param.initializer, prop)
          : (arg ?? null),
      );
    });
    if (!ts.isBlock(fn.body)) return convertValue(fn.body, prop);
    const result = runBlock(fn.body.statements, prop);
    if (result === undefined)
      throw new UnsupportedJsx(`callback body in ${prop}`);
    return result;
  } finally {
    scope = outer;
  }
}

/**
 * Run a callback body made of `const` declarations, `if (…) return …;` and
 * `return …;`. Returns `undefined` when it uses anything else or falls through.
 */
function runBlock(
  statements: readonly ts.Statement[],
  prop: string,
): PropValue | undefined {
  for (const statement of statements) {
    if (ts.isReturnStatement(statement))
      return statement.expression
        ? convertValue(statement.expression, prop)
        : null;
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        const init = declaration.initializer;
        if (!init) return undefined;
        if (
          ts.isIdentifier(declaration.name) &&
          (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
        )
          scope.set(declaration.name.text, init);
        else bindPattern(declaration.name, convertValue(init, prop));
      }
      continue;
    }
    if (ts.isIfStatement(statement)) {
      const branch = truthy(convertValue(statement.expression, prop))
        ? statement.thenStatement
        : statement.elseStatement;
      if (!branch) continue;
      const inner = ts.isBlock(branch) ? branch.statements : [branch];
      const result = runBlock(inner, prop);
      if (result !== undefined) return result;
      if (!inner.every(ts.isVariableStatement)) return undefined;
      continue;
    }
    return undefined;
  }
  return undefined;
}

function bindPattern(name: ts.BindingName, value: PropValue) {
  if (ts.isIdentifier(name)) {
    scope.set(name.text, new Evaluated(value));
  } else if (ts.isObjectBindingPattern(name)) {
    for (const element of name.elements) {
      const key = element.propertyName
        ? element.propertyName.getText()
        : (element.name as ts.Identifier).text;
      bindPattern(
        element.name,
        isPlainObject(value) ? (value[key] ?? null) : null,
      );
    }
  } else {
    name.elements.forEach((element, index) => {
      if (ts.isBindingElement(element))
        bindPattern(
          element.name,
          Array.isArray(value) ? (value[index] ?? null) : null,
        );
    });
  }
}
