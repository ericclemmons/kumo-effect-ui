// Fast DOM check, before the pixel oracle: renders each fixture with React
// (packages/kumo source) and with Effect UI, and diffs canonical HTML.
//
//   pnpm --filter @kumo-effect/kumo dom-parity [component-or-id-prefix]
//
// React is client-rendered in happy-dom and its effects flushed, so Base UI's
// post-mount attributes (tabindex, aria-labelledby, data-trigger-disabled…)
// are the reference. DOM_PARITY_REACT=ssr compares against React SSR instead.
// Effect UI is server-rendered. Portaled popups (open overlays) aren't
// captured: check those with screenshots.
//
// Fixtures come from packages/kumo-effect-docs/src/fixtures.
import { Effect, Schema } from "effect";
import { BrowserHost, Html, HtmlServer } from "effect/ui/html";
import { Window } from "happy-dom";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fixtures } from "../../kumo-effect-docs/src/fixtures/index.ts";
import {
  renderFixture,
  type Fixture,
  type FixtureNode,
} from "../src/fixtures/render.ts";

const window = new Window({ url: "http://localhost/" });
for (const key of Object.getOwnPropertyNames(window)) {
  if (!(key in globalThis)) {
    try {
      (globalThis as any)[key] = (window as any)[key];
    } catch {}
  }
}
Object.assign(globalThis, {
  window,
  document: window.document,
  IS_REACT_ACT_ENVIRONMENT: true,
});

// happy-dom has no canvas; give ECharts a 2D context that draws nothing.
const noopContext = new Proxy({} as Record<string | symbol, unknown>, {
  get: (target, key) =>
    key in target
      ? target[key]
      : key === "measureText"
        ? (text: string) => ({ width: text.length * 6 })
        : () => undefined,
  set: (target, key, value) => ((target[key] = value), true),
});
(window as any).HTMLCanvasElement.prototype.getContext = () => noopContext;

const kumoRequire = createRequire(
  fileURLToPath(new URL("../../kumo/package.json", import.meta.url)),
);
const React = kumoRequire("react") as typeof import("react");
const { renderToStaticMarkup } = kumoRequire(
  "react-dom/server",
) as typeof import("react-dom/server");
const { createRoot } = kumoRequire(
  "react-dom/client",
) as typeof import("react-dom/client");
const reactMode = process.env.DOM_PARITY_REACT ?? "client";

// Components whose client markup comes from measuring layout (positions,
// sizes), which happy-dom can't do: compare their server markup.
const measured = new Set(["Flow"]);

// Components that load data after mounting: both sides render in happy-dom
// and their async work settles before the markup is read.
const clientRendered = new Set(["ArtifactsFixture"]);
const SETTLE_ROUNDS = 12;

const reactHtml = async (
  element: any,
  ssr = false,
  settle = false,
): Promise<string> => {
  if (reactMode === "ssr" || ssr) return renderToStaticMarkup(element);
  const container = window.document.createElement("div");
  window.document.body.appendChild(container);
  const root = createRoot(container as any);
  await React.act(async () => root.render(element));
  for (let round = 0; round < (settle ? SETTLE_ROUNDS : 1); round++)
    await React.act(
      async () => new Promise((resolve) => setTimeout(resolve, 0)),
    );
  // ECharts draws into the container after mount (children, user-select,
  // the `aria` option's label). That's ECharts' DOM, not the component's, so
  // drop it: the pixel oracle compares the drawing.
  for (const chart of container.querySelectorAll(
    "[_echarts_instance_]",
  ) as Iterable<any>) {
    chart.removeAttribute("_echarts_instance_");
    chart.removeAttribute("aria-label");
    chart.style.removeProperty("user-select");
    chart.style.removeProperty("-webkit-tap-highlight-color");
    chart.replaceChildren();
  }
  // Base UI portals to <body>; ours are drawn in place. Append them, so
  // `portalsOf` finds both the same way (`canonical` skips them).
  const portals = [...window.document.body.children]
    .filter((node: any) => node.hasAttribute?.("data-base-ui-portal"))
    .map((node: any) => node.outerHTML)
    .join("");
  const html = container.innerHTML + portals;
  await React.act(async () => root.unmount());
  container.remove();
  return html;
};
// The ESM build, the one Kumo's source imports, so IconContext is shared.
const Phosphor = (await import(
  pathToFileURL(kumoRequire.resolve("@phosphor-icons/react")).href.replace(
    /\/dist\/.*$/,
    "/dist/index.es.js",
  )
)) as Record<string, unknown>;
const Kumo = {
  ...(await import("../../kumo/src/index.ts")),
  // Blocks `kumo add` installs; the package root doesn't export them.
  ...(await import("../../kumo-effect-docs/reference/artifacts-modules.ts"))
    .ArtifactsModules,
  ...(await import("../../kumo/src/blocks/page-header/index.ts")),
  ...(await import("../../kumo/src/blocks/resource-list/index.ts")),
} as unknown as Record<string, unknown>;
const { makeDemos } = await import("../../kumo-effect-docs/reference/demos.ts");
const { makeArtifactsFixture } =
  await import("../../kumo-effect-docs/reference/artifacts-fixture.ts");
const { makeNavigationDemos } =
  await import("../../kumo-effect-docs/reference/navigation-demos.ts");

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" &&
  v !== null &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));

const modules: Record<string, unknown> = { echarts: kumoRequire("echarts") };

const phosphor = (icon: string) =>
  Phosphor[icon.endsWith("Icon") ? icon : `${icon}Icon`];

const reactProp = (value: unknown): unknown => {
  // `{ node }`: a rendered node, such as an icon element; arrays and plain
  // records are walked, for props like MenuBar's `options`.
  if (isRecord(value) && "node" in value) return reactNode(value.node as any);
  if (Array.isArray(value)) return value.map(reactProp);
  if (
    isRecord(value) &&
    typeof value.module === "string" &&
    Object.keys(value).length === 1
  ) {
    return modules[value.module];
  }
  if (
    isRecord(value) &&
    typeof value.icon !== "string" &&
    typeof value.component !== "string"
  )
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, reactProp(v)]),
    );
  if (
    isRecord(value) &&
    typeof value.icon === "string" &&
    value.props !== undefined
  ) {
    return React.createElement(
      phosphor(value.icon) as any,
      value.props as object,
    );
  }
  if (isRecord(value) && typeof value.icon === "string")
    return phosphor(value.icon);
  if (isRecord(value) && typeof value.component === "string")
    return reactNode(value as FixtureNode);
  return value;
};

const reactNode = (
  node: FixtureNode | ReadonlyArray<FixtureNode> | undefined,
): any => {
  if (node === undefined) return undefined;
  if (Array.isArray(node)) return node.map(reactNode);
  if (typeof node === "string" || typeof node === "number") return node;
  if ("icon" in node)
    return React.createElement(phosphor(node.icon) as any, (node as any).props);
  const { component, props = {}, children } = node as any;
  // A lowercase `component` is an HTML element, such as a demo's `main`.
  const type = /^[a-z]/.test(component)
    ? component
    : component.split(".").reduce((o: any, k: string) => o?.[k], {
        ...Kumo,
        ...makeDemos(React as never, Kumo),
        ...makeNavigationDemos(React as never, Kumo),
        ...makeArtifactsFixture(React as never),
      });
  if (!type) throw new Error(`@cloudflare/kumo has no ${component}`);
  const resolved: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props as object))
    resolved[k] = reactProp(v);
  return React.createElement(
    type,
    resolved,
    ...([] as any[]).concat(reactNode(children) ?? []),
  );
};

const effectHtml = async (fixture: Fixture) => {
  const Root = Html.component({
    name: "Root",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $,
    view: (h) => h.div(renderFixture(h, fixture)),
  });
  if (clientRendered.has(fixture.component)) {
    // Node has its own Event classes; the host dispatches on happy-dom nodes.
    for (const key of ["Event", "CustomEvent", "EventTarget"])
      (globalThis as any)[key] = (window as any)[key];
    const container = window.document.createElement("div");
    window.document.body.appendChild(container);
    const settle = Effect.promise(
      () => new Promise((resolve) => setTimeout(resolve, 0)),
    );
    const html = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          yield* BrowserHost.mountEffect(Root, {}, container as any);
          for (let round = 0; round < SETTLE_ROUNDS; round++) yield* settle;
          // React writes a controlled input's value as an attribute on
          // mount; the host sets the property. The modal host marks the
          // page behind an open dialog `inert`, where Base UI uses its own
          // markers; neither paints.
          for (const input of container.querySelectorAll("input, textarea"))
            input.setAttribute("value", (input as any).value ?? "");
          for (const node of container.querySelectorAll("[inert]"))
            node.removeAttribute("inert");
          return container.innerHTML;
        }),
      ) as Effect.Effect<string>,
    );
    container.remove();
    return html;
  }
  const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Root, {}));
  return html;
};

// Ids are generated differently by React and Effect UI; compare their shape.
const idLike = new Set([
  "id",
  "data-artifacts-view",
  "aria-describedby",
  "aria-labelledby",
  "aria-controls",
  "aria-activedescendant",
  "data-id",
  "for",
  "htmlFor",
  "data-rootownerid",
]);

// Attributes effect/ui/kit writes to find its own elements again. Kumo's
// CSS never selects on them.
const kitWiring = new Set([
  "data-tooltip-trigger",
  "data-dialog-trigger",
  "data-menu-trigger",
  "data-menu-active",
  "data-menu-popup",
  "data-menu-item",
  "data-select-value",
]);
const isKitWiring = (name: string) =>
  kitWiring.has(name) ||
  name.startsWith("data-combobox-") ||
  name.startsWith("data-scroll-area-") ||
  name.startsWith("data-dialog-");
// DOM_PARITY_IGNORE=tabindex,… drops attributes a port sets as Base UI does
// after hydration (the server markup differs), to check the rest.
const ignored = new Set(
  (process.env.DOM_PARITY_IGNORE ?? "").split(",").filter(Boolean),
);

const canonical = (html: string): string => {
  const container = window.document.createElement("div");
  container.innerHTML = html;
  const ids = new Map<string, string>();
  const mapId = (v: string) =>
    ids.get(v) ?? (ids.set(v, `id${ids.size}`), `id${ids.size - 1}`);
  const walk = (node: any, depth: number): string => {
    const pad = "  ".repeat(depth);
    // Base UI marks a live region's first text with a word joiner for 200ms.
    if (node.nodeType === 3)
      return node.textContent.trim()
        ? `${pad}"${node.textContent.replace(/\u2060/g, "")}"\n`
        : "";
    if (node.nodeType !== 1) return "";
    // Effect UI views return one node, so overlays wrap their trigger and
    // portal in a `display: contents` span (see components/tooltip). React
    // renders them as siblings.
    if (node.hasAttribute("data-kumo-fragment"))
      return [...node.childNodes].map((c) => walk(c, depth)).join("");
    // React's server render draws no portals; compare.mjs --dom checks them
    // in the browser.
    if (node.hasAttribute("data-base-ui-portal")) return "";
    // Base UI's focus plumbing around an open popup: hidden focus guards and
    // the `aria-owns` span linking its portal. The kit manages focus without
    // them.
    if (
      node.hasAttribute("data-base-ui-focus-guard") ||
      // The kit's "removed" live region inside Combobox chips.
      (node.tagName === "SPAN" &&
        node.getAttribute("role") === "status" &&
        node.parentElement?.hasAttribute("data-combobox-chips")) ||
      (node.tagName === "SPAN" &&
        node.hasAttribute("aria-owns") &&
        node.attributes.length === 2)
    )
      return "";
    const attrs = [...node.attributes]
      .filter((a: any) => !isKitWiring(a.name) && !ignored.has(a.name))
      // A controlled select's server render marks its option `selected`, in
      // React too; React's client render sets the property instead.
      .filter(
        (a: any) => !(a.name === "selected" && node.localName === "option"),
      )
      // Name order, so ids are numbered the same whatever order each side
      // wrote the attributes in.
      .sort((a: any, b: any) =>
        a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
      )
      .map((a: any) => {
        let value: string = a.value;
        if (a.name === "style") {
          // Round-trip through the DOM, so longhands and their shorthand
          // (`padding-top…` vs `padding`) compare equal.
          const probe = window.document.createElement("div");
          probe.setAttribute("style", value);
          value = probe.style.cssText || value;
        }
        if (a.name === "style")
          value = value
            .replace(/\s*([:;,])\s*/g, "$1")
            .replace(/;$/, "")
            // SkeletonLine draws these at random, on both sides.
            .replace(
              /(--skeleton-width|--shimmer-duration|--shimmer-delay):[^;]*/g,
              "$1:*",
            )
            // ScrollArea's measurements, which only a mounted one writes;
            // the kit hides the native scrollbar inline, Base UI with a class.
            .replace(/;?--scroll-area-[a-z-]+:[^;]*/g, "")
            .replace(/;?scrollbar-width:none/g, "")
            .replace(/^;/, "")
            // The DOM serializes `0` lengths as `0px`.
            .replace(/(^|[:\s,(])0px\b/g, "$10")
            // React sets `aspectRatio: "1"` through the CSSOM, which reads back as `1 / 1`.
            .replace(/aspect-ratio:(\d+(?:\.\d+)?) \/ 1\b/g, "aspect-ratio:$1")
            // SkeletonLine picks these at random (React: Math.random per mount).
            .replace(
              /(--skeleton-width|--shimmer-duration|--shimmer-delay):[^;]+/g,
              "$1:random",
            );
        if (a.name === "class")
          value = value.replace(/\s*\bbase-ui-disable-scrollbar\b/, "");
        // Base UI's ScrollArea suffixes its id.
        if (a.name === "data-id")
          value = value.replace(/-(viewport|scrollbar)$/, "");
        // SVG paint references (`fill="url(#id)"`) point at generated ids too.
        value = value.replace(
          /url\(#([^)]+)\)/g,
          (_, id: string) => `url(#${mapId(id)})`,
        );
        if (idLike.has(a.name)) value = value.split(" ").map(mapId).join(" ");
        return `${a.name}="${value}"`;
      })
      .sort();
    const children = [...node.childNodes]
      .map((c) => walk(c, depth + 1))
      .join("");
    return `${pad}<${node.tagName.toLowerCase()} ${attrs.join(" ")}>\n${children}`;
  };
  return [...container.childNodes].map((c: any) => walk(c, 0)).join("");
};

/**
 * The open menus in portals, which `canonical` skips: React's from <body>,
 * ours from in place. Only menus for now; the kit's dialog and toast portals
 * differ in focus guards and wiring, and are checked in the browser.
 */
const portalsOf = (html: string): string => {
  const container = window.document.createElement("div");
  container.innerHTML = html;
  const menus = [
    ...container.querySelectorAll('[data-base-ui-portal] [role="menu"]'),
  ];
  // Our server render draws an opening popup's first frame; React here is
  // client-rendered with its effects flushed.
  for (const menu of menus)
    for (const node of [menu, ...menu.querySelectorAll("*")])
      node.removeAttribute("data-starting-style");
  return menus.map((node: any) => node.outerHTML).join("");
};

const filter = process.argv[2]?.toLowerCase();
let pass = 0;
const failures: string[] = [];
for (const fixture of fixtures) {
  if (
    filter &&
    !fixture.id.includes(filter) &&
    fixture.component.toLowerCase() !== filter
  )
    continue;
  const reference = await reactHtml(
    React.createElement("div", null, reactNode(fixture)),
    measured.has(fixture.component),
    clientRendered.has(fixture.component),
  );
  let ours: string;
  try {
    ours = await effectHtml(fixture);
  } catch (error) {
    failures.push(`✗ ${fixture.id}: ${String(error)}`);
    continue;
  }
  const cleaned = ours.replace(/<!--[^>]*-->/g, "");
  const a = canonical(reference) + canonical(portalsOf(reference));
  const b = canonical(cleaned) + canonical(portalsOf(cleaned));
  if (process.env.DOM_PARITY_SHOW)
    console.log(`# ${fixture.id}\n## react\n${a}## effect\n${b}`);
  if (a === b) {
    pass++;
    continue;
  }
  const al = a.split("\n");
  const bl = b.split("\n");
  const lines: string[] = [];
  for (let i = 0; i < Math.max(al.length, bl.length); i++) {
    if (al[i] !== bl[i])
      lines.push(`  - react:  ${al[i] ?? ""}`, `  + effect: ${bl[i] ?? ""}`);
    if (lines.length > 12) break;
  }
  failures.push(`✗ ${fixture.id}\n${lines.join("\n")}`);
}
console.log(failures.join("\n"));
console.log(`\nDOM parity: ${pass}/${pass + failures.length}`);
process.exit(failures.length ? 1 : 0);
