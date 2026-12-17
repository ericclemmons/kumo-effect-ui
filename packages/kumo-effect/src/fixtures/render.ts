import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Breadcrumbs } from "../components/breadcrumbs/breadcrumbs.ts";
import {
  Button,
  LinkButton,
  RefreshButton,
} from "../components/button/button.ts";
import { Loader } from "../components/loader/loader.ts";
import { Tabs } from "../components/tabs/tabs.ts";
import { Icon, type IconData } from "../icons/icon.ts";
import * as Icons from "../icons/phosphor/index.ts";
import { CommandPaletteDemo } from "./navigation-demos.ts";
import type { Fixture, FixtureNode } from "./types.ts";

export type { Fixture, FixtureNode, FixtureStep } from "./types.ts";

type Renderer = <M>(h: Html.H<M>, props: Record<string, unknown>) => unknown;

/**
 * Every component the port renders, by its `@cloudflare/kumo` export name.
 * Add a component here when it is ported; the oracle fails a fixture whose
 * component is missing.
 */
const renderers: Record<string, Renderer> = {
  Breadcrumbs: (h, props) => Breadcrumbs(h, props as never),
  "Breadcrumbs.Clipboard": (h, props) =>
    Breadcrumbs.Clipboard(h, props as never),
  "Breadcrumbs.Current": (h, props) => Breadcrumbs.Current(h, props as never),
  "Breadcrumbs.Link": (h, props) => Breadcrumbs.Link(h, props as never),
  "Breadcrumbs.Separator": (h) => Breadcrumbs.Separator(h),
  Button: (h, props) => Button(h, props as never),
  CommandPaletteDemo: (h, props) => CommandPaletteDemo(h, props as never),
  LinkButton: (h, props) => LinkButton(h, props as never),
  RefreshButton: (h, props) => RefreshButton(h, props as never),
  Loader: (h, props) => Loader(h, props as never),
  Tabs: (h, props) => Tabs(h, props as never),
};

export const isRendered = (component: string): boolean =>
  component in renderers;

const iconData = (name: string): IconData | undefined => {
  const icons = Icons as Record<string, IconData>;
  return icons[name.endsWith("Icon") ? name : `${name}Icon`];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toProp = <M>(h: Html.H<M>, value: unknown): unknown => {
  // `{ node }`: a rendered node, such as an icon element.
  if (isRecord(value) && "node" in value)
    return renderNode(h, value.node as FixtureNode);
  if (
    isRecord(value) &&
    typeof value.icon === "string" &&
    Object.keys(value).length === 1
  ) {
    return iconData(value.icon);
  }
  if (isRecord(value) && typeof value.component === "string")
    return renderNode(h, value as FixtureNode);
  return value;
};

const renderNode = <M>(
  h: Html.H<M>,
  node: FixtureNode | ReadonlyArray<FixtureNode> | undefined,
): any => {
  if (node === undefined) return undefined;
  if (Array.isArray(node)) return node.map((child) => renderNode(h, child));
  if (typeof node === "string" || typeof node === "number") return String(node);
  if ("icon" in node) {
    const data = iconData(node.icon);
    return data ? Icon(h, data) : null;
  }
  const {
    component,
    props = {},
    children,
  } = node as Exclude<FixtureNode, string | number | { icon: string }>;
  const renderer = renderers[component];
  if (!renderer) throw new Error(`kumo-effect: ${component} isn't ported yet`);
  const resolved: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props))
    resolved[key] = toProp(h, value);
  if (children !== undefined) resolved.children = renderNode(h, children);
  return renderer(h, resolved);
};

/** Renders one oracle fixture. Throws when its component isn't ported. */
export const renderFixture = <M>(
  h: Html.H<M>,
  fixture: Fixture,
): View.Input<M, never> =>
  renderNode(h, {
    component: fixture.component,
    ...(fixture.props ? { props: fixture.props } : {}),
    ...(fixture.children !== undefined ? { children: fixture.children } : {}),
  });
