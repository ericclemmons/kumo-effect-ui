// Client-renders fixtures with React (packages/kumo source) in happy-dom and
// prints the body HTML after effects settle, to read the DOM Base UI writes
// for open overlays (portals, data-*, inline styles) that server rendering
// leaves out.
//
//   pnpm --filter @kumo-effect/kumo react-dom <fixture-id-prefix>
import { Window } from "happy-dom";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const window = new Window({ url: "http://localhost/" });
const g = globalThis as any;
for (const key of Object.getOwnPropertyNames(window)) {
  if (key in g) continue;
  try {
    g[key] = (window as any)[key];
  } catch {}
}
g.window = window;
g.document = window.document;
Object.defineProperty(g, "navigator", {
  value: window.navigator,
  configurable: true,
});
g.HTMLElement = window.HTMLElement;
g.Element = window.Element;
g.Node = window.Node;
g.getComputedStyle = window.getComputedStyle.bind(window);
g.requestAnimationFrame = (cb: any) => setTimeout(() => cb(Date.now()), 0);
g.cancelAnimationFrame = (id: any) => clearTimeout(id);
g.IS_REACT_ACT_ENVIRONMENT = true;

const { fixtures } =
  await import("../../kumo-effect-docs/src/fixtures/index.ts");
const kumoRequire = createRequire(
  fileURLToPath(new URL("../../kumo/package.json", import.meta.url)),
);
const React = kumoRequire("react") as typeof import("react");
const { createRoot } = kumoRequire(
  "react-dom/client",
) as typeof import("react-dom/client");
const { act } = React as any;
const Phosphor = kumoRequire("@phosphor-icons/react") as Record<
  string,
  unknown
>;
const Kumo = (await import("../../kumo/src/index.ts")) as unknown as Record<
  string,
  unknown
>;
const { makeDemos } = await import("../../kumo-effect-docs/reference/demos.ts");

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" &&
  v !== null &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));
const reactProp = (value: unknown): unknown => {
  // `{ node }`: a rendered node, such as an icon element; arrays and plain
  // records are walked, for props like MenuBar's `options`.
  if (isRecord(value) && "node" in value) return reactNode(value.node as any);
  if (Array.isArray(value)) return value.map(reactProp);
  if (
    isRecord(value) &&
    typeof value.icon !== "string" &&
    typeof value.component !== "string"
  )
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, reactProp(v)]),
    );
  if (isRecord(value) && typeof value.icon === "string") {
    const name = value.icon.endsWith("Icon") ? value.icon : `${value.icon}Icon`;
    return Phosphor[name];
  }
  if (isRecord(value) && typeof value.component === "string")
    return reactNode(value);
  return value;
};
const reactNode = (node: any): any => {
  if (node === undefined) return undefined;
  if (Array.isArray(node)) return node.map(reactNode);
  if (typeof node === "string" || typeof node === "number") return node;
  if ("icon" in node) return React.createElement(reactProp(node) as any);
  const { component, props = {}, children } = node;
  // A lowercase `component` is an HTML element, such as a demo's `main`.
  const type = /^[a-z]/.test(component)
    ? component
    : component.split(".").reduce((o: any, k: string) => o?.[k], {
        ...Kumo,
        ...makeDemos(React as never, Kumo),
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

const filter = process.argv[2] ?? "";
for (const fixture of fixtures) {
  if (!fixture.id.startsWith(filter)) continue;
  document.body.innerHTML = "";
  const container = document.createElement("div");
  container.id = "fixture-root";
  document.body.appendChild(container);
  const root = createRoot(container as any);
  await act(async () => root.render(reactNode(fixture)));
  await act(async () => new Promise((r) => setTimeout(r, 50)));
  console.log(
    `=== ${fixture.id}\n${document.body.innerHTML.replace(/></g, ">\n<")}\n`,
  );
  await act(async () => root.unmount());
}
process.exit(0);
