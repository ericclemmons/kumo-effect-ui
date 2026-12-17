import * as echarts from "echarts";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import {
  Button,
  LinkButton,
  RefreshButton,
} from "../components/button/button.ts";
import { Chart } from "../components/chart/EChart.ts";
import { GlobeMap } from "../components/chart/GlobeMap.ts";
import { ChartLegend } from "../components/chart/Legend.ts";
import { BubbleMap, ChoroplethMap } from "../components/chart/Maps.ts";
import { SankeyChart } from "../components/chart/SankeyChart.ts";
import { TimeseriesChart } from "../components/chart/TimeseriesChart.ts";
import { Grid, GridItem } from "../components/grid/grid.ts";
import { Loader } from "../components/loader/loader.ts";
import { Table } from "../components/table/table.ts";
import { Icon, type IconData } from "../icons/icon.ts";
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
  BubbleMap: (h, props) => BubbleMap(h, props as never),
  Button: (h, props) => Button(h, props as never),
  Chart: (h, props) => Chart(h, props as never),
  "ChartLegend.LargeItem": (h, props) =>
    ChartLegend.LargeItem(h, props as never),
  "ChartLegend.SmallItem": (h, props) =>
    ChartLegend.SmallItem(h, props as never),
  ChoroplethMap: (h, props) => ChoroplethMap(h, props as never),
  GlobeMap: (h, props) => GlobeMap(h, props as never),
  Grid: (h, props) => Grid(h, props as never),
  GridItem: (h, props) => GridItem(h, props as never),
  LinkButton: (h, props) => LinkButton(h, props as never),
  RefreshButton: (h, props) => RefreshButton(h, props as never),
  SankeyChart: (h, props) => SankeyChart(h, props as never),
  Table: (h, props) => Table(h, props as never),
  "Table.Body": (h, props) => Table.Body(h, props as never),
  "Table.Cell": (h, props) => Table.Cell(h, props as never),
  "Table.Footer": (h, props) => Table.Footer(h, props as never),
  "Table.Head": (h, props) => Table.Head(h, props as never),
  "Table.Header": (h, props) => Table.Header(h, props as never),
  "Table.ResizeHandle": (h, props) => Table.ResizeHandle(h, props as never),
  "Table.Row": (h, props) => Table.Row(h, props as never),
  TimeseriesChart: (h, props) => TimeseriesChart(h, props as never),
  Loader: (h, props) => Loader(h, props as never),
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

const toProp = <M>(h: Html.H<M>, value: unknown): unknown => {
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
