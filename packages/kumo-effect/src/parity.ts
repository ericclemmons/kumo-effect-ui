// Entry point for the parity oracle (packages/kumo-parity). The oracle builds a
// page around this module and calls `mount` with one fixture tree.
// Contract: packages/kumo-parity/fixtures/spec.ts.
import { Effect, Schema, Scope } from "effect";
import { BrowserHost, Html } from "effect/ui/html";
import type {
  FixtureNode as SpecNode,
  PropValue,
} from "../../kumo-parity/fixtures/spec.ts";
import {
  isRendered,
  renderFixture,
  type FixtureNode,
} from "./fixtures/render.ts";
import { Icon, type IconData } from "./icons/icon.ts";
import * as Icons from "./icons/phosphor/index.ts";

class MissingComponentError extends Error {
  override name = "MissingComponentError";
}

// The oracle always names icons by their `…Icon` export, so `Empty` or `Table` is never an icon.
const iconData = (name: string): IconData | undefined =>
  name.endsWith("Icon") ? (Icons as Record<string, IconData>)[name] : undefined;

const isIntrinsic = (type: string) => /^[a-z]/.test(type);

/** Convert a spec value to the shape `renderFixture` takes. */
const toProp = (value: PropValue): unknown => {
  if (Array.isArray(value)) return value.map(toProp);
  if (value && typeof value === "object") {
    if ("$icon" in value && typeof value.$icon === "string")
      return { icon: value.$icon };
    if ("$element" in value) return toNode(value.$element as SpecNode);
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        toProp(inner as PropValue),
      ]),
    );
  }
  return value;
};

/** A spec subtree made only of Kumo components, icons and text. */
const toNode = (node: SpecNode | string): FixtureNode => {
  if (typeof node === "string") return node;
  if (iconData(node.type) && !isRendered(node.type)) return { icon: node.type };
  if (
    isIntrinsic(node.type) ||
    node.type === "Fragment" ||
    !isRendered(node.type)
  )
    throw new MissingComponentError(node.type);
  const props = Object.fromEntries(
    Object.entries(node.props ?? {}).map(([key, value]) => [
      key,
      toProp(value),
    ]),
  );
  const children = (node.children ?? []).map(toNode);
  return {
    component: node.type,
    props,
    ...(children.length
      ? { children: children.length === 1 ? children[0]! : children }
      : {}),
  };
};

const ATTRIBUTE_NAMES: Record<string, string> = {
  htmlFor: "for",
  tabIndex: "tabindex",
};

/** A string for scalar prop values; objects and arrays are not valid attributes. */
const scalar = (value: PropValue): string | undefined =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean"
    ? String(value)
    : undefined;

const styleText = (style: Record<string, PropValue>) =>
  Object.entries(style)
    .map(([key, value]) => {
      const css =
        typeof value === "number" ? `${value}px` : (scalar(value) ?? "");
      return `${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${css}`;
    })
    .join(";");

const renderSpec = <M>(h: Html.H<M>, node: SpecNode | string): any => {
  if (typeof node === "string") return node;
  if (node.type === "Fragment")
    return (node.children ?? []).map((child) => renderSpec(h, child));
  if (!isIntrinsic(node.type)) {
    const data = iconData(node.type);
    if (data && !isRendered(node.type)) return Icon(h, data);
    const fixture = toNode(node) as Exclude<
      FixtureNode,
      string | number | { icon: string }
    >;
    return renderFixture(h, {
      id: "parity",
      component: fixture.component,
      ...(fixture.props && { props: fixture.props }),
      ...(fixture.children !== undefined && { children: fixture.children }),
    });
  }
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(node.props ?? {})) {
    const text = scalar(value);
    if (key === "style" && value && typeof value === "object")
      attrs.style = styleText(value as Record<string, PropValue>);
    else if (key === "className") attrs.class = text ?? "";
    else if (value === true) attrs[ATTRIBUTE_NAMES[key] ?? key] = "";
    else if (value !== false && text !== undefined)
      attrs[ATTRIBUTE_NAMES[key] ?? key] = text;
  }
  return h
    .el(node.type as never)
    .attrs(attrs as never)
    .children(...(node.children ?? []).map((child) => renderSpec(h, child)));
};

/** Throw `MissingComponentError` for the first node type the port does not render. */
const validate = (node: SpecNode | string): void => {
  if (typeof node === "string") return;
  if (
    !isIntrinsic(node.type) &&
    node.type !== "Fragment" &&
    !isRendered(node.type) &&
    !iconData(node.type)
  )
    throw new MissingComponentError(node.type);
  for (const child of node.children ?? []) validate(child);
  for (const value of Object.values(node.props ?? {})) {
    if (value && typeof value === "object" && "$element" in value)
      validate(value.$element as SpecNode);
    if (value && typeof value === "object" && "$icon" in value) {
      const icon = typeof value.$icon === "string" ? value.$icon : "";
      if (!iconData(icon)) throw new MissingComponentError(icon);
    }
  }
};

const scope = Effect.runSync(Scope.make());

export function mount(root: HTMLElement, tree: SpecNode): Promise<void> {
  validate(tree);
  const Root = Html.component({
    name: "ParityRoot",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $,
    view: (h) => renderSpec(h, tree),
  });
  return Effect.runPromise(
    BrowserHost.mountEffect(Root, {}, root).pipe(
      Effect.asVoid,
      Scope.provide(scope),
    ) as Effect.Effect<void>,
  );
}
