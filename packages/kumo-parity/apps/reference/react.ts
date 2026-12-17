import * as echarts from "echarts";
import * as Kumo from "@cloudflare/kumo";
import * as Phosphor from "@phosphor-icons/react";
import { createElement, Fragment, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { demos } from "virtual:kumo-parity-demos";
import worldGeoJson from "virtual:world-geojson";
import type { FixtureNode, PropValue } from "../../fixtures/spec.ts";
import { MissingComponentError, type Mount } from "../shared/harness.ts";

const kumo = Kumo as unknown as Record<string, unknown>;
const icons = Phosphor as unknown as Record<string, unknown>;

function resolveType(type: string): unknown {
  if (type === "Fragment") return Fragment;
  if (/^[a-z]/.test(type)) return type;
  const [head, ...rest] = type.split(".");
  let value: unknown = kumo[head!] ?? icons[head!] ?? icons[`${head}Icon`];
  for (const key of rest)
    value = (value as Record<string, unknown> | undefined)?.[key];
  if (!value) throw new MissingComponentError(type);
  return value;
}

function toProp(value: PropValue): unknown {
  if (Array.isArray(value)) return value.map(toProp);
  if (value && typeof value === "object") {
    if ("$icon" in value && typeof value.$icon === "string")
      return resolveType(value.$icon);
    if ("$module" in value) return echarts;
    if ("$element" in value) return toElement(value.$element as FixtureNode);
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        toProp(inner as PropValue),
      ]),
    );
  }
  return value;
}

export function toElement(node: FixtureNode | string, key?: number): ReactNode {
  if (typeof node === "string") return node;
  const props: Record<string, unknown> = { key };
  for (const [name, value] of Object.entries(node.props ?? {}))
    props[name] = toProp(value);
  const children = (node.children ?? []).map((child, index) =>
    toElement(child, index),
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createElement(
    resolveType(node.type) as any,
    props,
    ...(children.length
      ? [children.length === 1 ? children[0] : children]
      : []),
  );
}

/** A `$demo` node: the named export of the kumo-docs-astro demo file, rendered with no props (map demos get the world GeoJSON). */
async function demoElement(node: FixtureNode): Promise<ReactNode> {
  const { file, name } = node.props as { file: string; name: string };
  const load = (
    demos as Record<string, () => Promise<Record<string, unknown>>>
  )[file];
  if (!load) throw new Error(`No demo file ${file}.tsx`);
  const Demo = (await load())[name];
  if (typeof Demo !== "function")
    throw new Error(`${file}.tsx has no export ${name}`);
  // Map demos take the world GeoJSON their docs page fetches (charts/maps.astro);
  // the port's demos read the same file from `virtual:world-geojson`.
  return createElement(
    Demo as (props: object) => ReactNode,
    /MapDemo$/.test(file) ? { geoJson: worldGeoJson } : {},
  );
}

/** The element for one fixture tree, for `mountReact` or a test `render()`. */
export const fixtureElement = (
  tree: FixtureNode,
): Promise<ReactNode> | ReactNode =>
  tree.type === "$demo" ? demoElement(tree) : toElement(tree);

export const mountReact: Mount = async (root, tree) => {
  const element = await fixtureElement(tree);
  return new Promise<void>((resolve, reject) => {
    const reactRoot = createRoot(root, {
      onUncaughtError: (error) => reject(error),
      onCaughtError: (error) => reject(error),
    });
    reactRoot.render(element);
    requestAnimationFrame(() => resolve());
  });
};
