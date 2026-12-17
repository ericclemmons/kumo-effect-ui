import * as echarts from "echarts";
// Entry point for the parity oracle (packages/kumo-parity). The oracle builds a
// page around this module and calls `mount` with one fixture tree.
// Contract: packages/kumo-parity/fixtures/spec.ts.
import { Effect, Schema, Scope } from "effect";
import { Component } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import type {
  FixtureNode as SpecNode,
  PropValue,
} from "../../kumo-parity/fixtures/spec.ts";
import {
  isRendered,
  renderFixture,
  type FixtureNode,
  type FixtureScope,
} from "./fixtures/render.ts";
import type { IconData } from "./icons/icon.ts";
import * as Icons from "./icons/phosphor/index.ts";
import { fragment } from "./utils/overlay.ts";

// Vite's `import.meta.glob`; this package has no Vite client types.
declare global {
  interface ImportMeta {
    glob<T>(pattern: string): Record<string, () => Promise<T>>;
  }
}

class MissingComponentError extends Error {
  override name = "MissingComponentError";
}

// The oracle always names icons by their `…Icon` export, so `Empty` or `Table` is never an icon.
const iconData = (name: string): IconData | undefined =>
  name.endsWith("Icon") ? (Icons as Record<string, IconData>)[name] : undefined;

const isIntrinsic = (type: string) =>
  /^[a-z]/.test(type) || type === "Fragment";

/** Intrinsic elements and fragments get this type prefix and render through `intrinsicScope`. */
const INTRINSIC = "$intrinsic:";

/** Convert a spec value to the shape `renderFixture` takes. */
const toProp = (value: PropValue): unknown => {
  if (Array.isArray(value)) return value.map(toProp);
  if (value && typeof value === "object") {
    if ("$icon" in value && typeof value.$icon === "string")
      return { icon: value.$icon };
    if ("$module" in value) return echarts;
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

/**
 * Convert a spec tree to the port's fixture shape. Intrinsic elements and
 * fragments can sit anywhere, including inside compound components.
 */
const toNode = (node: SpecNode | string): FixtureNode => {
  if (typeof node === "string") return node;
  const props = Object.fromEntries(
    Object.entries(node.props ?? {}).map(([key, value]) => [
      key,
      toProp(value),
    ]),
  );
  // `{ icon, props }` is a rendered element (`<InfoIcon weight="fill" />`); see fixtures/types.ts.
  if (iconData(node.type) && !isRendered(node.type))
    return Object.keys(props).length
      ? { icon: node.type, props }
      : { icon: node.type };
  const children = (node.children ?? []).map(toNode);
  return {
    component: isIntrinsic(node.type) ? INTRINSIC + node.type : node.type,
    props,
    ...(children.length
      ? { children: children.length === 1 ? children[0]! : children }
      : {}),
  };
};

// React sets `defaultChecked` and `defaultValue` as properties, which reflect these attributes.
const ATTRIBUTE_NAMES: Record<string, string> = {
  htmlFor: "for",
  tabIndex: "tabindex",
  defaultChecked: "checked",
  defaultValue: "value",
};

/** A string for scalar prop values; objects and arrays are not valid attributes. */
const scalar = (value: unknown): string | undefined =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean"
    ? String(value)
    : undefined;

const styleText = (style: Record<string, unknown>) =>
  Object.entries(style)
    .map(([key, value]) => {
      const css =
        typeof value === "number" ? `${value}px` : (scalar(value) ?? "");
      return `${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${css}`;
    })
    .join(";");

const renderIntrinsic = <M>(
  h: Html.H<M>,
  tag: string,
  props: Record<string, unknown>,
): any => {
  const { children, ...rest } = props;
  if (tag === "textarea" && rest.defaultValue !== undefined) {
    const { defaultValue, ...others } = rest;
    return renderIntrinsic(h, tag, { ...others, children: defaultValue });
  }
  const kids =
    children === undefined
      ? []
      : Array.isArray(children)
        ? children
        : [children];
  if (tag === "Fragment") return kids;
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(rest)) {
    const text = scalar(value);
    if (key === "style" && value && typeof value === "object")
      attrs.style = styleText(value as Record<string, unknown>);
    else if (key === "className") attrs.class = text ?? "";
    else if (value === true) attrs[ATTRIBUTE_NAMES[key] ?? key] = "";
    else if (value !== false && text !== undefined)
      attrs[ATTRIBUTE_NAMES[key] ?? key] = text;
  }
  // The tag's own builder has `.style()`, which `h.el` lacks; `render` targets need it.
  // Void builders (`h.input`, `h.textarea`) have no `.children()`; a textarea's text needs `h.el`.
  const builder = (h as any)[tag] ?? h.el(tag as never);
  if (!kids.length) return builder.attrs(attrs as never);
  const parent =
    typeof builder.children === "function" ? builder : h.el(tag as never);
  return parent.attrs(attrs as never).children(...kids);
};

const intrinsicScope: FixtureScope = new Proxy(
  {},
  {
    get: (_, key) =>
      typeof key === "string" && key.startsWith(INTRINSIC)
        ? <M>(h: Html.H<M>, props: Record<string, unknown>) =>
            renderIntrinsic(h, key.slice(INTRINSIC.length), props)
        : undefined,
    has: (_, key) => typeof key === "string" && key.startsWith(INTRINSIC),
  },
);

/** `Dialog.Trigger` counts as rendered when its family's compound (`Dialog.Root`) is. */
const familyRendered = (type: string) => {
  const [family] = type.split(".");
  return ["Root", "Provider", ""].some((part) =>
    isRendered(part ? `${family}.${part}` : family!),
  );
};

/** Throw `MissingComponentError` for the first node type the port does not render. */
const validate = (node: SpecNode | string): void => {
  if (typeof node === "string") return;
  if (
    !isIntrinsic(node.type) &&
    !isRendered(node.type) &&
    !familyRendered(node.type) &&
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

// The ported kumo-docs-astro demos, one lazy chunk per file, keyed like `$demo`'s
// `file` (`Chart/ChartDemo`).
const portDemos = Object.fromEntries(
  Object.entries(
    // kumo-parity aliases this to packages/kumo-effect-docs/src/demos.
    import.meta.glob<Record<string, unknown>>(
      "@kumo-parity/port-demos/**/*.ts",
    ),
  ).map(([path, load]) => [
    path.replace(/^.*\/src\/demos\//, "").replace(/\.ts$/, ""),
    load,
  ]),
);

/** A `$demo` node's view: the same-named export of the port's demo file. */
const loadDemo = async <M>(
  tree: SpecNode,
): Promise<(h: Html.H<M>) => unknown> => {
  const { file, name } = tree.props as { file: string; name: string };
  const load = portDemos[file];
  if (!load) throw new MissingComponentError(`${file}.ts`);
  const demo = (await load())[name];
  if (typeof demo !== "function")
    throw new MissingComponentError(`${file}.ts ${name}`);
  // `Html.component` demos take props; plain and `islandDemo` views take only `h`.
  return Component.isComponent(demo)
    ? (h) => (demo as any)(h, {})
    : (h) => (demo as (h: Html.H<M>) => unknown)(h);
};

const scope = Effect.runSync(Scope.make());

/** The root component for one fixture tree, for `BrowserHost.mountEffect` or a test `render()`. */
export async function fixtureRoot(tree: SpecNode) {
  let view: <M>(h: Html.H<M>) => any;
  if (tree.type === "$demo") {
    const demo = await loadDemo(tree);
    view = (h) => demo(h as never);
  } else {
    validate(tree);
    const node = toNode(tree);
    const top =
      typeof node === "object" && "component" in node
        ? node
        : { component: `${INTRINSIC}Fragment`, children: node };
    view = (h) =>
      renderFixture(
        h,
        {
          id: "parity",
          component: top.component,
          ...("props" in top && top.props && { props: top.props }),
          ...(top.children !== undefined && { children: top.children }),
        },
        intrinsicScope,
      );
  }
  const Root = Html.component({
    name: "ParityRoot",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $,
    view: (h): any => {
      const drawn = view(h);
      // A view returns one node: a demo that returns several, like React's
      // `<>…</>`, draws them in a `display: contents` span the harness looks through.
      return Array.isArray(drawn) ? fragment(h, ...drawn) : drawn;
    },
  });
  return Root;
}

export async function mount(root: HTMLElement, tree: SpecNode): Promise<void> {
  const Root = await fixtureRoot(tree);
  return Effect.runPromise(
    BrowserHost.mountEffect(Root, {}, root).pipe(
      Effect.asVoid,
      Scope.provide(scope),
    ) as Effect.Effect<void>,
  );
}
