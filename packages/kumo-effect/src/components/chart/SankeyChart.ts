// Port of Kumo's `SankeyChart.tsx`. The option builder is copied verbatim, so
// ECharts gets the same options; `onNodeClick`/`onLinkClick` return a message
// instead of calling back.
import type * as echarts from "echarts/core";
import type { Html } from "effect/ui/html";
import { ChartPalette } from "./Color.ts";
import {
  Chart,
  type ChartEvents,
  type EChartsMouseEventParams,
  type KumoChartOption,
} from "./EChart.ts";
import { defaultValueFormat, escapeHtml } from "./tooltip-utils.ts";

export interface SankeyNodeData {
  id?: string | undefined;
  name: string;
  color?: string | undefined;
  /** Optional value/count to display above the node label */
  value?: number | undefined;
  /** Additional data to show in tooltip (e.g., { Apps: 166, Sessions: 122600 }) */
  tooltipData?: Record<string, number | string> | undefined;
  isDrillable?: boolean | undefined;
  childCount?: number | undefined;
}

export interface SankeyLinkData {
  id?: string | undefined;
  source: number;
  target: number;
  value: number;
  isDrillable?: boolean | undefined;
}

export type DrillTarget =
  | { type: "node"; nodeId: string }
  | { type: "link"; sourceId: string; targetId: string };

export interface DrillSelection {
  id: string;
  type: "node" | "link";
  label: string;
  depth: number;
}

export interface DrillDownContext {
  selections: DrillSelection[];
  isMultiSelect: boolean;
}

export interface SankeyData {
  nodes: SankeyNodeData[];
  links: SankeyLinkData[];
}

/** Parameters passed to the tooltip formatter */
export interface SankeyTooltipParams {
  type: "node" | "link";
  name: string;
  node?: SankeyNodeData | undefined;
  link?: { source: string; target: string; value: number } | undefined;
  color?: string | undefined;
}

export interface SankeyChartProps<M> {
  /**
   * The ECharts core instance imported by the consumer.
   * Passed in rather than imported directly so the consumer controls which
   * ECharts modules are bundled (tree-shaking).
   */
  readonly echarts: typeof echarts;
  /** Array of nodes in the Sankey diagram */
  readonly nodes: SankeyNodeData[];
  /** Array of links connecting nodes by index */
  readonly links: SankeyLinkData[];
  /** Height of the chart in pixels */
  readonly height?: number | undefined;
  /** Show node values above labels (default: true if any node has a value) */
  readonly showNodeValues?: boolean | undefined;
  /** Layout for node labels when showNodeValues is true.
   * - 'stacked': value on top, name below (default)
   * - 'inline': "value name" on a single line (better for small nodes)
   */
  readonly nodeLabelLayout?: "stacked" | "inline" | undefined;
  /** Format function for node values (default: toLocaleString) */
  readonly formatValue?: ((value: number) => string) | undefined;
  /** Custom tooltip formatter. Return HTML string or empty string to hide tooltip. */
  readonly tooltipFormatter?:
    | ((params: SankeyTooltipParams) => string)
    | undefined;
  readonly nodeWidth?: number | undefined;
  readonly nodePadding?: number | undefined;
  readonly showTooltip?: boolean | undefined;
  readonly defaultNodeColor?: string | undefined;
  /** Left padding of the Sankey layout within the chart container. Accepts a number (px) or percentage string. ECharts default: '5%'. */
  readonly left?: number | string | undefined;
  /** Right padding of the Sankey layout within the chart container. Accepts a number (px) or percentage string. ECharts default: '5%'. */
  readonly right?: number | string | undefined;
  /** Link fill style: 'gradient' blends source to target colors, 'gray' uses flat gray */
  readonly linkColor?: "gradient" | "gray" | undefined;
  readonly linkOpacity?: number | undefined;
  readonly className?: string | undefined;
  readonly isDarkMode?: boolean | undefined;
  /** Message to send when a node is clicked. */
  readonly onNodeClick?: ((node: SankeyNodeData) => M | undefined) | undefined;
  /** Message to send when a link is clicked. */
  readonly onLinkClick?: ((link: SankeyLinkData) => M | undefined) | undefined;
}

/** Type guard for ECharts tooltip params */
interface TooltipParams {
  dataType?: string;
  name?: string;
  data?: { source?: string; target?: string; value?: number };
  value?: number | number[];
  color?: string;
}

function isTooltipParams(params: unknown): params is TooltipParams {
  return typeof params === "object" && params !== null;
}

/**
 * Escape ECharts rich text metacharacters to prevent formatting issues.
 * Rich text syntax uses {styleName|text}, so | and } must be escaped.
 */
const escapeRichText = (str: string): string =>
  str.replace(/[{}|]/g, (char) => `\\${char}`);

/**
 * Sanitize a CSS color value to prevent injection attacks.
 * Only allows valid hex colors, rgb/rgba, hsl/hsla, and named colors.
 */
const sanitizeColor = (color: string): string => {
  const fallback = "#666";
  if (!color || typeof color !== "string") return fallback;

  // Hex colors: #RGB, #RRGGBB, #RRGGBBAA
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) {
    return color;
  }

  // rgb/rgba: rgb(0,0,0) or rgba(0,0,0,0.5)
  if (
    /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[\d.]+\s*)?\)$/i.test(
      color,
    )
  ) {
    return color;
  }

  // hsl/hsla: hsl(0,0%,0%) or hsla(0,0%,0%,0.5)
  if (
    /^hsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*(?:,\s*[\d.]+\s*)?\)$/i.test(
      color,
    )
  ) {
    return color;
  }

  // Named colors (basic set) - only alphanumeric, no special chars
  if (/^[a-z]{3,20}$/i.test(color)) {
    return color;
  }

  return fallback;
};

export const SankeyChart = <M>(h: Html.H<M>, props: SankeyChartProps<M>) => {
  const {
    echarts,
    nodes,
    links,
    height = 400,
    nodeWidth = 8,
    nodePadding = 10,
    showTooltip: enableTooltip = true,
    showNodeValues,
    nodeLabelLayout = "stacked",
    formatValue = defaultValueFormat,
    tooltipFormatter,
    defaultNodeColor,
    left,
    right,
    linkColor = "gradient",
    linkOpacity = 0.5,
    className,
    isDarkMode,
    onNodeClick,
    onLinkClick,
  } = props;
  const hasNodeValues = nodes.some((n) => n.value !== undefined);
  const shouldShowValues = showNodeValues ?? hasNodeValues;
  const isInlineLayout = nodeLabelLayout === "inline";
  const options: KumoChartOption = (() => {
    const labelColor = ChartPalette.text("primary", isDarkMode);
    const secondaryColor = ChartPalette.text("secondary", isDarkMode);

    // Compute colors for each node (explicit color > default > categorical)
    const nodeColors = nodes.map(
      (node, index) =>
        node.color ??
        defaultNodeColor ??
        ChartPalette.categorical(index, isDarkMode),
    );

    // Build a map of node name to original node data + computed color for tooltip access
    const nodeDataMap = new Map(
      nodes.map((n, i) => [n.name, { ...n, computedColor: nodeColors[i] }]),
    );

    const echartsNodes = nodes.map((node, index) => ({
      name: node.name,
      value: node.value,
      itemStyle: {
        color: nodeColors[index],
      },
    }));

    const echartsLinks = links.map((link) => ({
      source: nodes[link.source]?.name ?? "",
      target: nodes[link.target]?.name ?? "",
      value: link.value,
    }));

    return {
      backgroundColor: "transparent",
      animation: true,
      animationDuration: 500,
      animationDurationUpdate: 300,
      animationEasingUpdate: "cubicInOut",
      tooltip: enableTooltip
        ? {
            trigger: "item",
            triggerOn: "mousemove",
            dangerousHtmlFormatter: (params: unknown) => {
              if (!isTooltipParams(params)) return "";

              if (params.dataType === "node" && params.name) {
                const nodeData = nodeDataMap.get(params.name);
                const color = sanitizeColor(
                  nodeData?.computedColor ?? params.color ?? "#666",
                );

                // Use custom formatter if provided
                if (tooltipFormatter) {
                  return tooltipFormatter({
                    type: "node",
                    name: params.name,
                    node: nodeData,
                    color,
                  });
                }

                // Default node tooltip
                const safeName = escapeHtml(params.name);
                return `<div style="display:flex;align-items:center;gap:6px;"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color}"></span><strong>${safeName}</strong></div>`;
              }

              if (params.dataType === "edge" && params.data) {
                const { source, target, value } = params.data;

                // Use custom formatter if provided
                if (tooltipFormatter) {
                  return tooltipFormatter({
                    type: "link",
                    name: `${source} → ${target}`,
                    link: {
                      source: source ?? "",
                      target: target ?? "",
                      value: value ?? 0,
                    },
                  });
                }

                // Get colors for source and target nodes
                const sourceNode = nodeDataMap.get(source ?? "");
                const targetNode = nodeDataMap.get(target ?? "");
                const sourceColor = sanitizeColor(
                  sourceNode?.computedColor ?? "#666",
                );
                const targetColor = sanitizeColor(
                  targetNode?.computedColor ?? "#666",
                );

                // Default link tooltip with colored dots
                const safeSource = escapeHtml(source ?? "");
                const safeTarget = escapeHtml(target ?? "");
                return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${sourceColor}"></span>
                  <strong>${safeSource}</strong>
                  <span style="color:${secondaryColor}">→</span>
                  <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${targetColor}"></span>
                  <strong>${safeTarget}</strong>
                </div>
                <strong>${value !== undefined ? escapeHtml(formatValue(value)) : ""}</strong>`;
              }

              return "";
            },
          }
        : undefined,
      series: [
        {
          type: "sankey",
          ...(left !== undefined && { left }),
          ...(right !== undefined && { right }),
          data: echartsNodes,
          links: echartsLinks,
          draggable: false,
          emphasis: {
            focus: "adjacency",
          },
          nodeWidth,
          nodeGap: nodePadding,
          lineStyle: {
            color: linkColor === "gradient" ? "source" : "#d1d5db",
            opacity: linkColor === "gradient" ? linkOpacity : 0.4,
            curveness: 0.5,
          },
          label: {
            show: true,
            color: labelColor,
            fontSize: 12,
            formatter: shouldShowValues
              ? (params: { name?: string }) => {
                  const name = params.name ?? "";
                  const nodeData = nodeDataMap.get(name);
                  const safeName = escapeRichText(name);
                  if (nodeData?.value !== undefined) {
                    const formattedValue = escapeRichText(
                      formatValue(nodeData.value),
                    );
                    // Inline: "name value" on single line; Stacked: value above name
                    return isInlineLayout
                      ? `{name|${safeName}} {value|${formattedValue}}`
                      : `{value|${formattedValue}}\n{name|${safeName}}`;
                  }
                  return safeName;
                }
              : undefined,
            rich: shouldShowValues
              ? {
                  value: {
                    fontSize: 11,
                    color: labelColor,
                    lineHeight: isInlineLayout ? undefined : 16,
                  },
                  name: {
                    fontSize: 12,
                    color: labelColor,
                    fontWeight: 700,
                  },
                }
              : undefined,
          },
        },
      ],
    } as KumoChartOption;
  })();

  const handleClick = (params: EChartsMouseEventParams): M | undefined => {
    if (params.dataType === "node" && onNodeClick && params.name) {
      const nodeIndex = nodes.findIndex((n) => n.name === params.name);
      const originalNode = nodeIndex >= 0 ? nodes[nodeIndex] : null;

      const nodeData: SankeyNodeData = {
        ...originalNode,
        name: params.name,
      };
      return onNodeClick(nodeData);
    } else if (params.dataType === "edge" && onLinkClick && params.data) {
      const data = params.data;
      const source =
        typeof data === "object" && data !== null && "source" in data
          ? String(data.source)
          : "";
      const target =
        typeof data === "object" && data !== null && "target" in data
          ? String(data.target)
          : "";
      const sourceIndex = nodes.findIndex((n) => n.name === source);
      const targetIndex = nodes.findIndex((n) => n.name === target);

      if (sourceIndex === -1 || targetIndex === -1) return undefined;

      const rawValue = params.value;
      const value =
        typeof rawValue === "number"
          ? rawValue
          : Array.isArray(rawValue) && typeof rawValue[0] === "number"
            ? rawValue[0]
            : 0;

      // Find original link to preserve id and isDrillable properties
      const originalLink = links.find(
        (l) => l.source === sourceIndex && l.target === targetIndex,
      );
      return onLinkClick({
        ...originalLink,
        source: sourceIndex,
        target: targetIndex,
        value,
      });
    }
    return undefined;
  };

  const onEvents: Partial<ChartEvents<M>> = { click: handleClick };

  return Chart(h, {
    echarts,
    options,
    className,
    isDarkMode,
    height,
    onEvents,
  });
};
