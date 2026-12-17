import * as echarts from "echarts";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Badge } from "../components/badge/badge.ts";
import { Banner } from "../components/banner/banner.ts";
import {
  Button,
  LinkButton,
  RefreshButton,
} from "../components/button/button.ts";
import { ButtonGroup } from "../components/button-group/button-group.ts";
import { Chart } from "../components/chart/EChart.ts";
import { GlobeMap } from "../components/chart/GlobeMap.ts";
import { ChartLegend } from "../components/chart/Legend.ts";
import { BubbleMap, ChoroplethMap } from "../components/chart/Maps.ts";
import { SankeyChart } from "../components/chart/SankeyChart.ts";
import { TimeseriesChart } from "../components/chart/TimeseriesChart.ts";
import { ClipboardText } from "../components/clipboard-text/clipboard-text.ts";
import {
  CloudflareLogo,
  PoweredByCloudflare,
} from "../components/cloudflare-logo/cloudflare-logo.ts";
import { Code, CodeBlock } from "../components/code/code.ts";
import { Collapsible } from "../components/collapsible/collapsible.ts";
import { Empty } from "../components/empty/empty.ts";
import { Flow } from "../components/flow/flow.ts";
import { Grid, GridItem } from "../components/grid/grid.ts";
import { InlineCopyText } from "../components/inline-copy-text/inline-copy-text.ts";
import { LayerCard } from "../components/layer-card/layer-card.ts";
import { Link } from "../components/link/link.ts";
import { Loader } from "../components/loader/loader.ts";
import { Meter } from "../components/meter/meter.ts";
import { SkeletonLine } from "../components/skeleton-line/skeleton-line.ts";
import { Surface } from "../components/surface/surface.ts";
import { Table } from "../components/table/table.ts";
import { Text } from "../components/text/text.ts";
import { Toolbar } from "../components/toolbar/toolbar.ts";
import { Icon, type IconData, type IconOptions } from "../icons/icon.ts";
import * as Icons from "../icons/phosphor/index.ts";
import type { Fixture, FixtureNode } from "./types.ts";

export type { Fixture, FixtureNode, FixtureStep } from "./types.ts";

type Renderer = <M>(h: Html.H<M>, props: Record<string, unknown>) => unknown;

/**
 * Every component the port renders, by its `@cloudflare/kumo` export name.
 * Add a component here when it is ported; the oracle fails a fixture whose
 * component is missing.
 */
const renderers: Record<string, Renderer> = {
  Badge: (h, props) => Badge(h, props as never),
  Banner: (h, props) => Banner(h, props as never),
  "Banner.Action": (h, props) => Banner.Action(h, props as never),
  BubbleMap: (h, props) => BubbleMap(h, props as never),
  Button: (h, props) => Button(h, props as never),
  ButtonGroup: (h, props) => ButtonGroup(h, props as never),
  Chart: (h, props) => Chart(h, props as never),
  "ChartLegend.LargeItem": (h, props) =>
    ChartLegend.LargeItem(h, props as never),
  "ChartLegend.SmallItem": (h, props) =>
    ChartLegend.SmallItem(h, props as never),
  ChoroplethMap: (h, props) => ChoroplethMap(h, props as never),
  ClipboardText: (h, props) => ClipboardText(h, props as never),
  CloudflareLogo: (h, props) => CloudflareLogo(h, props as never),
  Code: (h, props) => Code(h, props as never),
  "Code.Block": (h, props) => Code.Block(h, props as never),
  CodeBlock: (h, props) => CodeBlock(h, props as never),
  "Collapsible.DefaultPanel": (h, props) =>
    Collapsible.DefaultPanel(h, props as never),
  "Collapsible.DefaultTrigger": (h, props) =>
    Collapsible.DefaultTrigger(h, props as never),
  "Collapsible.Panel": (h, props) => Collapsible.Panel(h, props as never),
  "Collapsible.Root": (h, props) => Collapsible.Root(h, props as never),
  "Collapsible.Trigger": (h, props) => Collapsible.Trigger(h, props as never),
  Empty: (h, props) => Empty(h, props as never),
  Flow: (h, props) => Flow(h, props as never),
  "Flow.Anchor": (h, props) => Flow.Anchor(h, props as never),
  "Flow.List": (h, props) => Flow.List(h, props as never),
  "Flow.Node": (h, props) => Flow.Node(h, props as never),
  "Flow.Parallel": (h, props) => Flow.Parallel(h, props as never),
  GlobeMap: (h, props) => GlobeMap(h, props as never),
  Grid: (h, props) => Grid(h, props as never),
  GridItem: (h, props) => GridItem(h, props as never),
  InlineCopyText: (h, props) => InlineCopyText(h, props as never),
  LayerCard: (h, props) => LayerCard(h, props as never),
  "LayerCard.Primary": (h, props) => LayerCard.Primary(h, props as never),
  "LayerCard.Secondary": (h, props) => LayerCard.Secondary(h, props as never),
  Link: (h, props) => Link(h, props as never),
  "Link.ExternalIcon": (h, props) => Link.ExternalIcon(h, props as never),
  LinkButton: (h, props) => LinkButton(h, props as never),
  Loader: (h, props) => Loader(h, props as never),
  Meter: (h, props) => Meter(h, props as never),
  PoweredByCloudflare: (h, props) => PoweredByCloudflare(h, props as never),
  RefreshButton: (h, props) => RefreshButton(h, props as never),
  SankeyChart: (h, props) => SankeyChart(h, props as never),
  SkeletonLine: (h, props) => SkeletonLine(h, props as never),
  Surface: (h, props) => Surface(h, props as never),
  Table: (h, props) => Table(h, props as never),
  "Table.Body": (h, props) => Table.Body(h, props as never),
  "Table.Cell": (h, props) => Table.Cell(h, props as never),
  "Table.Footer": (h, props) => Table.Footer(h, props as never),
  "Table.Head": (h, props) => Table.Head(h, props as never),
  "Table.Header": (h, props) => Table.Header(h, props as never),
  "Table.ResizeHandle": (h, props) => Table.ResizeHandle(h, props as never),
  "Table.Row": (h, props) => Table.Row(h, props as never),
  Text: (h, props) => Text(h, props as never),
  TimeseriesChart: (h, props) => TimeseriesChart(h, props as never),
  Toolbar: (h, props) => Toolbar(h, props as never),
  "Toolbar.Button": (h, props) => Toolbar.Button(h, props as never),
  "Toolbar.Link": (h, props) => Toolbar.Link(h, props as never),
};

export const isRendered = (component: string): boolean =>
  component in renderers;

const iconData = (name: string): IconData | undefined => {
  const icons = Icons as Record<string, IconData>;
  return icons[name.endsWith("Icon") ? name : `${name}Icon`];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// `{ module: "echarts" }` stands for the consumer's ECharts import.
const modules: Record<string, unknown> = { echarts };

const iconNode = <M>(
  h: Html.H<M>,
  name: string,
  props: Record<string, unknown> = {},
) => {
  const data = iconData(name);
  if (!data) return null;
  const { className, ...rest } = props;
  return Icon(h, data, {
    ...(rest as IconOptions),
    ...(className !== undefined ? { className: className as string } : {}),
  });
};

const toProp = <M>(h: Html.H<M>, value: unknown): unknown => {
  if (Array.isArray(value)) return value.map((item) => toProp(h, item));
  if (
    isRecord(value) &&
    typeof value.module === "string" &&
    Object.keys(value).length === 1
  ) {
    return modules[value.module];
  }
  if (
    isRecord(value) &&
    typeof value.icon === "string" &&
    Object.keys(value).length === 1
  ) {
    return iconData(value.icon);
  }
  if (isRecord(value) && typeof value.icon === "string") {
    return iconNode(
      h,
      value.icon,
      value.props as Record<string, unknown> | undefined,
    );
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
  if ("icon" in node)
    return iconNode(
      h,
      node.icon,
      node.props as Record<string, unknown> | undefined,
    );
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
