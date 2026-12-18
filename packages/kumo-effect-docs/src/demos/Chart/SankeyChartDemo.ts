// Port of kumo-docs-astro/src/components/demos/Chart/SankeyChartDemo.tsx.
import {
  ChartPalette,
  SankeyChart,
  type SankeyChartProps,
  type SankeyNodeData,
  type SankeyTooltipParams,
} from "@kumo-effect/kumo";
import * as echarts from "echarts/core";
import { SankeyChart as EchartsSankeyChart } from "echarts/charts";
import { TooltipComponent as EchartsTooltipComponent } from "echarts/components";
import { CanvasRenderer as EchartsCanvasRenderer } from "echarts/renderers";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import {
  IslandFields,
  IslandMessages,
  initialIsDark,
  island,
  islandDemo,
} from "./island.ts";

// The modules this demo's React original registers. Registered when a
// chart renders, not at import, so a page registers only its own demos'
// modules, as Astro bundles them per page.
const registered = () => {
  echarts.use([
    EchartsSankeyChart,
    EchartsTooltipComponent,
    EchartsCanvasRenderer,
  ]);
  return echarts;
};

/**
 * `SankeyChart`, or before hydration the container React's SSR sends (the
 * same element without its ECharts mount).
 */
const SankeySlot = <M>(
  h: Html.H<M>,
  hydrated: boolean,
  props: SankeyChartProps<M>,
) =>
  hydrated
    ? SankeyChart(h, props)
    : h.div
        .class("w-full")
        .style({ height: `${props.height ?? 400}px` } as Html.Style);

/** Escape HTML special characters to prevent XSS in custom tooltips */
const escapeHtml = (str: string): string =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const basicNodes = [
  { name: "Users", value: 103600, color: ChartPalette.categorical(0) },
  { name: "Networks", value: 84100, color: ChartPalette.categorical(1) },
  { name: "Devices", value: 50800, color: ChartPalette.categorical(2) },
  { name: "Other", value: 2000, color: ChartPalette.categorical(3) },
  { name: "Apps", value: 122600, color: ChartPalette.categorical(4) },
  { name: "Tunnels", value: 87800, color: ChartPalette.categorical(5) },
  { name: "BYOIP", value: 29500, color: ChartPalette.categorical(6) },
  { name: "Other Target", value: 600, color: ChartPalette.categorical(7) },
];

const basicLinks = [
  { source: 0, target: 4, value: 80000 },
  { source: 0, target: 5, value: 20000 },
  { source: 0, target: 6, value: 3600 },
  { source: 1, target: 4, value: 30000 },
  { source: 1, target: 5, value: 50000 },
  { source: 1, target: 6, value: 4100 },
  { source: 2, target: 4, value: 10000 },
  { source: 2, target: 5, value: 15000 },
  { source: 2, target: 6, value: 20000 },
  { source: 2, target: 7, value: 5800 },
  { source: 3, target: 5, value: 1400 },
  { source: 3, target: 7, value: 600 },
];

export const SankeyChartBasicDemo = islandDemo(
  "SankeyChartBasicDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: basicNodes,
      links: basicLinks,
      height: 350,
      isDarkMode,
    }),
);

const previewNodes = [
  { name: "A", color: ChartPalette.categorical(0) },
  { name: "B", color: ChartPalette.categorical(1) },
  { name: "C", color: ChartPalette.categorical(2) },
  { name: "X", color: ChartPalette.categorical(3) },
  { name: "Y", color: ChartPalette.categorical(4) },
];

const previewLinks = [
  { source: 0, target: 3, value: 30 },
  { source: 0, target: 4, value: 20 },
  { source: 1, target: 3, value: 25 },
  { source: 1, target: 4, value: 15 },
  { source: 2, target: 4, value: 35 },
];

/** Compact preview for the charts index card */
export const SankeyChartPreviewDemo = islandDemo(
  "SankeyChartPreviewDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: previewNodes,
      links: previewLinks,
      height: 200,
      showTooltip: false,
      isDarkMode,
    }),
);

const multiLevelNodes = [
  { name: "Input 1", color: ChartPalette.categorical(0) },
  { name: "Input 2", color: ChartPalette.categorical(1) },
  { name: "Process A", color: ChartPalette.categorical(2) },
  { name: "Process B", color: ChartPalette.categorical(3) },
  { name: "Output X", color: ChartPalette.categorical(4) },
  { name: "Output Y", color: ChartPalette.categorical(5) },
];

const multiLevelLinks = [
  { source: 0, target: 2, value: 40 },
  { source: 0, target: 3, value: 20 },
  { source: 1, target: 2, value: 30 },
  { source: 1, target: 3, value: 35 },
  { source: 2, target: 4, value: 50 },
  { source: 2, target: 5, value: 20 },
  { source: 3, target: 4, value: 25 },
  { source: 3, target: 5, value: 30 },
];

export const SankeyChartMultiLevelDemo = islandDemo(
  "SankeyChartMultiLevelDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: multiLevelNodes,
      links: multiLevelLinks,
      height: 350,
      nodeWidth: 20,
      nodePadding: 15,
      isDarkMode,
    }),
);

const customColorNodes = [
  { name: "Revenue", color: ChartPalette.categorical(0) },
  { name: "Costs", color: ChartPalette.semantic("Attention") },
  { name: "Profit", color: ChartPalette.categorical(2) },
  { name: "Taxes", color: ChartPalette.semantic("Warning") },
  { name: "Net Income", color: ChartPalette.categorical(4) },
];

const customColorLinks = [
  { source: 0, target: 2, value: 70 },
  { source: 1, target: 2, value: -30 },
  { source: 2, target: 3, value: 15 },
  { source: 2, target: 4, value: 55 },
];

export const SankeyChartCustomColorsDemo = islandDemo(
  "SankeyChartCustomColorsDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: customColorNodes,
      links: customColorLinks,
      height: 250,
      linkOpacity: 0.6,
      isDarkMode,
    }),
);

const tooltipNodes: SankeyNodeData[] = [
  {
    name: "Apps",
    value: 122600,
    color: ChartPalette.categorical(0),
    tooltipData: { Apps: 166, Sessions: 122600 },
  },
  {
    name: "Tunnels",
    value: 31800,
    color: ChartPalette.categorical(1),
    tooltipData: { Tunnels: 42, Sessions: 31800 },
  },
  {
    name: "Users",
    value: 103600,
    color: ChartPalette.categorical(2),
    tooltipData: { Users: 1250, Sessions: 103600 },
  },
  {
    name: "Devices",
    value: 50800,
    color: ChartPalette.categorical(3),
    tooltipData: { Devices: 890, Sessions: 50800 },
  },
];

const tooltipLinks = [
  { source: 2, target: 0, value: 80000 },
  { source: 2, target: 1, value: 23600 },
  { source: 3, target: 0, value: 42600 },
  { source: 3, target: 1, value: 8200 },
];

/** Demo with detailed tooltip data */
export const SankeyChartTooltipDemo = islandDemo(
  "SankeyChartTooltipDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: tooltipNodes,
      links: tooltipLinks,
      height: 300,
      isDarkMode,
    }),
);

const customTooltip = (params: SankeyTooltipParams) => {
  if (params.type === "node" && params.node) {
    const { tooltipData } = params.node;
    const safeName = escapeHtml(params.name);
    let html = `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
        <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${params.color}"></span>
        <strong>${safeName}</strong>
      </div>`;

    if (tooltipData) {
      for (const [key, val] of Object.entries(tooltipData)) {
        const safeKey = escapeHtml(key);
        const formatted =
          typeof val === "number"
            ? val.toLocaleString()
            : escapeHtml(String(val));
        html += `<div style="display:flex;justify-content:space-between;gap:16px;">
            <span>${safeKey}</span><strong>${formatted}</strong>
          </div>`;
      }
    }
    return html;
  }

  if (params.type === "link" && params.link) {
    const safeSource = escapeHtml(params.link.source);
    const safeTarget = escapeHtml(params.link.target);
    return `${safeSource} → ${safeTarget}: <strong>${params.link.value.toLocaleString()}</strong>`;
  }

  return "";
};

/** Demo with custom rich tooltip formatter */
export const SankeyChartRichTooltipDemo = islandDemo(
  "SankeyChartRichTooltipDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: tooltipNodes,
      links: tooltipLinks,
      height: 300,
      tooltipFormatter: customTooltip,
      isDarkMode,
    }),
);

/** Demo showing full-width layout using left={0} and right={0} to eliminate default padding */
export const SankeyChartFullWidthDemo = islandDemo(
  "SankeyChartFullWidthDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: basicNodes,
      links: basicLinks,
      height: 350,
      left: 0,
      right: 0,
      isDarkMode,
    }),
);

export const SankeyChartInteractiveDemo = islandDemo(
  "SankeyChartInteractiveDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: basicNodes,
      links: basicLinks,
      height: 350,
      onNodeClick: (node) => {
        console.log("Node clicked:", node.name);
        return undefined;
      },
      onLinkClick: (link) => {
        console.log("Link clicked:", link);
        return undefined;
      },
      isDarkMode,
    }),
);

// Full dataset
const allNodes = [
  { name: "Users", value: 103600, color: ChartPalette.categorical(0) },
  { name: "Networks", value: 84100, color: ChartPalette.categorical(1) },
  { name: "Devices", value: 50800, color: ChartPalette.categorical(2) },
  { name: "Apps", value: 122600, color: ChartPalette.categorical(3) },
  { name: "Tunnels", value: 87800, color: ChartPalette.categorical(4) },
  { name: "BYOIP", value: 29500, color: ChartPalette.categorical(5) },
];

const allLinks = [
  { source: 0, target: 3, value: 80000 },
  { source: 0, target: 4, value: 20000 },
  { source: 0, target: 5, value: 3600 },
  { source: 1, target: 3, value: 30000 },
  { source: 1, target: 4, value: 50000 },
  { source: 1, target: 5, value: 4100 },
  { source: 2, target: 3, value: 12600 },
  { source: 2, target: 4, value: 17800 },
  { source: 2, target: 5, value: 20400 },
];

// Source and target node names
const sourceNames = ["Users", "Networks", "Devices"];
const targetNames = ["Apps", "Tunnels", "BYOIP"];

// Filtered nodes and links, with node values recalculated from the filtered
// links. Cached per selection, like React's `useMemo`, so ECharts only gets
// new options when the selection changes.
const filteredCache = new Map<
  string,
  { filteredNodes: typeof allNodes; filteredLinks: typeof allLinks }
>();
const filterData = (
  selectedSource: string | null,
  selectedTarget: string | null,
) => {
  const key = `${selectedSource}→${selectedTarget}`;
  const cached = filteredCache.get(key);
  if (cached) return cached;
  const result = computeFiltered(selectedSource, selectedTarget);
  filteredCache.set(key, result);
  return result;
};

const computeFiltered = (
  selectedSource: string | null,
  selectedTarget: string | null,
) => {
  if (!selectedSource && !selectedTarget) {
    return { filteredNodes: allNodes, filteredLinks: allLinks };
  }

  // First, determine which links to include
  let relevantLinks = allLinks;
  if (selectedSource && selectedTarget) {
    const sourceIdx = allNodes.findIndex((n) => n.name === selectedSource);
    const targetIdx = allNodes.findIndex((n) => n.name === selectedTarget);
    relevantLinks = allLinks.filter(
      (l) => l.source === sourceIdx && l.target === targetIdx,
    );
  } else if (selectedSource) {
    const sourceIdx = allNodes.findIndex((n) => n.name === selectedSource);
    relevantLinks = allLinks.filter((l) => l.source === sourceIdx);
  } else if (selectedTarget) {
    const targetIdx = allNodes.findIndex((n) => n.name === selectedTarget);
    relevantLinks = allLinks.filter((l) => l.target === targetIdx);
  }

  // Determine which nodes are involved in the relevant links
  const involvedNodeIndices = new Set<number>();
  for (const link of relevantLinks) {
    involvedNodeIndices.add(link.source);
    involvedNodeIndices.add(link.target);
  }

  // Build filtered nodes with recalculated values based on link flow
  const nodeValueMap = new Map<string, number>();
  for (const link of relevantLinks) {
    const sourceName = allNodes[link.source]?.name;
    const targetName = allNodes[link.target]?.name;
    if (sourceName) {
      nodeValueMap.set(
        sourceName,
        (nodeValueMap.get(sourceName) ?? 0) + link.value,
      );
    }
    if (targetName) {
      nodeValueMap.set(
        targetName,
        (nodeValueMap.get(targetName) ?? 0) + link.value,
      );
    }
  }

  const nodes = allNodes
    .filter((_, idx) => involvedNodeIndices.has(idx))
    .map((node) => ({
      ...node,
      value: nodeValueMap.get(node.name) ?? node.value,
    }));

  // Remap link indices to the new filtered node array
  const nodeIndexMap = new Map(nodes.map((n, idx) => [n.name, idx]));
  const links = relevantLinks.map((link) => ({
    ...link,
    source: nodeIndexMap.get(allNodes[link.source]?.name ?? "") ?? 0,
    target: nodeIndexMap.get(allNodes[link.target]?.name ?? "") ?? 0,
  }));

  return { filteredNodes: nodes, filteredLinks: links };
};

const DrillDownMessage = UiSchema.TaggedEnum({
  ...IslandMessages,
  ClickedNode: { name: Schema.String },
  ClickedReset: {},
});

const DrillDown = Html.component({
  name: "SankeyChartDrillDownDemo",
  model: Schema.Struct({
    ...IslandFields,
    selectedSource: Schema.NullOr(Schema.String),
    selectedTarget: Schema.NullOr(Schema.String),
  }),
  message: DrillDownMessage,
}).make({
  // `client:load`: hydrated from the start.
  init: () => ({
    hydrated: true,
    isDarkMode: initialIsDark(),
    selectedSource: null,
    selectedTarget: null,
  }),
  update: {
    Hydrated: ($) => $.evolve({ hydrated: true }),
    ChangedDarkMode: ($, { isDarkMode }) => $.evolve({ isDarkMode }),
    ClickedNode: ($, { name }) => {
      if (sourceNames.includes(name)) {
        // Toggle source selection
        return $.evolve({
          selectedSource: (prev) => (prev === name ? null : name),
        });
      }
      if (targetNames.includes(name)) {
        // Toggle target selection
        return $.evolve({
          selectedTarget: (prev) => (prev === name ? null : name),
        });
      }
      return $.model;
    },
    ClickedReset: ($) =>
      $.evolve({ selectedSource: null, selectedTarget: null }),
  },
  subscriptions: ({ model }) => island(model, DrillDownMessage).subscriptions,
  view: (h, model) => {
    const { hydrated, isDarkMode, selectedSource, selectedTarget } = model;
    const { filteredNodes, filteredLinks } = filterData(
      selectedSource,
      selectedTarget,
    );
    const hasSelection = selectedSource || selectedTarget;
    return island(model, DrillDownMessage).root(
      h.div.class("flex w-full flex-col gap-2").children(
        h.div
          .class("flex items-center gap-2 text-sm text-kumo-subtle")
          .children(
            h.span.children(
              hasSelection
                ? `Showing: ${[selectedSource, selectedTarget].filter(Boolean).join(" → ")}`
                : "Click a node to filter",
            ),
            hasSelection &&
              h.button
                .on("click", DrillDownMessage.ClickedReset())
                .class("text-kumo-brand hover:underline")
                .children("Reset"),
          ),
        SankeySlot(h, hydrated, {
          echarts: registered(),
          nodes: filteredNodes,
          links: filteredLinks,
          height: 300,
          onNodeClick: (node) =>
            DrillDownMessage.ClickedNode({ name: node.name }),
          isDarkMode,
        }),
      ),
    );
  },
});

/** Demo showing drill-down behavior by filtering data on node click */
export const SankeyChartDrillDownDemo = <M>(h: Html.H<M>) => DrillDown(h, {});

// Data with many small nodes where stacked labels would overlap
const inlineNodes = [
  { name: "Workloads", value: 109870 },
  { name: "Users", value: 45 },
  { name: "API Management", value: 42 },
  { name: "Device Enrollment", value: 38 },
  { name: "Service Token", value: 109870 },
  { name: "Self-hosted", value: 109826 },
  { name: "Tunnels", value: 87 },
  { name: "Mesh", value: 87 },
];

const inlineLinks = [
  { source: 0, target: 4, value: 80000 },
  { source: 0, target: 5, value: 29870 },
  { source: 1, target: 5, value: 45 },
  { source: 2, target: 6, value: 42 },
  { source: 3, target: 7, value: 38 },
];

/** Demo showing inline label layout for small nodes */
export const SankeyChartInlineLabelDemo = islandDemo(
  "SankeyChartInlineLabelDemo",
  (h, { hydrated, isDarkMode }) =>
    SankeySlot(h, hydrated, {
      echarts: registered(),
      nodes: inlineNodes,
      links: inlineLinks,
      height: 300,
      nodeLabelLayout: "inline",
      isDarkMode,
    }),
);
