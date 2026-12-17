// Prints React's server markup for one fixture file, to see the DOM a port
// must produce before it renders:
//
//   pnpm --filter @kumo-effect/kumo react-html <fixture-file> [id-substring]
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const kumoRequire = createRequire(
  fileURLToPath(new URL("../../kumo/package.json", import.meta.url)),
);
const React = kumoRequire("react") as any;
const { renderToStaticMarkup } = kumoRequire("react-dom/server") as any;
const Phosphor = kumoRequire("@phosphor-icons/react") as any;
const Kumo = (await import("../../kumo/src/index.ts")) as any;
const mod = await import(
  `../../kumo-effect-docs/src/fixtures/${process.argv[2]}.ts`
);
const fixtures: any[] = Object.values(mod)[0] as any;
const phosphor = (i: string) => Phosphor[i.endsWith("Icon") ? i : `${i}Icon`];
const isRecord = (v: any) =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const reactProp = (value: any): any => {
  if (Array.isArray(value)) return value.map(reactProp);
  if (
    isRecord(value) &&
    typeof value.icon === "string" &&
    value.props !== undefined
  )
    return React.createElement(phosphor(value.icon), value.props);
  if (isRecord(value) && typeof value.icon === "string")
    return phosphor(value.icon);
  if (isRecord(value) && typeof value.component === "string")
    return reactNode(value);
  return value;
};
const reactNode = (node: any): any => {
  if (node === undefined) return undefined;
  if (Array.isArray(node)) return node.map(reactNode);
  if (typeof node !== "object") return node;
  if ("icon" in node)
    return React.createElement(phosphor(node.icon), node.props);
  const type = node.component
    .split(".")
    .reduce((o: any, k: string) => o?.[k], Kumo);
  const resolved: any = {};
  for (const [k, v] of Object.entries(node.props ?? {}))
    resolved[k] = reactProp(v);
  return React.createElement(
    type,
    resolved,
    ...[].concat(reactNode(node.children) ?? []),
  );
};
for (const f of fixtures) {
  if (process.argv[3] && !f.id.includes(process.argv[3])) continue;
  console.log("==", f.id);
  console.log(renderToStaticMarkup(reactNode(f)).replace(/></g, ">\n<"));
}
