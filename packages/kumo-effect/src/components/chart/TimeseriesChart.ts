// TimeseriesChart renders the same markup as Kumo's (Base UI's tooltip
// trigger `<div>` around the chart or the skeleton), and one stream mount on
// the chart `<div>` runs ECharts (`runEChart`) plus what React keeps in refs
// and state: the hover tooltip, legend selection, marker hover and the brush
// cursor. The tooltip is drawn by the mount into `document.body` with the
// same classes as Base UI's Tooltip popup, positioned at the cursor (side
// "right", align "start", 12px offset, flip and shift with 8px padding), so
// it never round-trips through the view. Only `onTimeRangeChange` becomes a
// message.
import type { BarSeriesOption, LineSeriesOption } from "echarts/charts";
import type { SeriesOption, SetOptionOpts } from "echarts";
import type * as echarts from "echarts/core";
import { Effect, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { textVariants } from "../text/text.ts";
import { ChartPalette } from "./Color.ts";
import {
  type ChartEvent,
  type EChartArgs,
  type KumoChartOption,
  runEChart,
} from "./EChart.ts";
import {
  buildTimeseriesMarkerAnnotations,
  clusterTimeseriesMarkers,
  getApproximateMarkerClusterInterval,
  getTimeseriesMarkerFromEvent,
  type TimeseriesMarker,
} from "./timeseries-markers.ts";
import {
  buildTimeseriesThresholdAnnotations,
  getThresholdValueExtent,
  type TimeseriesThreshold,
} from "./timeseries-thresholds.ts";

export type { TimeseriesMarker } from "./timeseries-markers.ts";
export type { TimeseriesThreshold } from "./timeseries-thresholds.ts";

/** A single data series rendered on a `TimeseriesChart` */
export interface TimeseriesData {
  /** Display name shown in tooltips and legends */
  name: string;
  /** Array of `[timestamp_ms, value]` tuples ordered by time */
  data: [number, number][];
  /** Hex color string used for this series' line, bars, and legend dot */
  color: string;
}

/** Props for `TimeseriesChart`. Mirrors `@cloudflare/kumo`'s `TimeseriesChartProps`. */
export interface TimeseriesChartProps<M> {
  /** The ECharts core instance imported by the consumer. */
  readonly echarts: typeof echarts;
  /** Visual style of each series. Defaults to `"line"`. */
  readonly type?: "line" | "bar" | undefined;
  readonly data: TimeseriesData[];
  /** Vertical reference markers rendered on the time axis. */
  readonly markers?: TimeseriesMarker[] | undefined;
  /** Horizontal threshold lines rendered on the value axis. */
  readonly thresholds?: TimeseriesThreshold[] | undefined;
  readonly xAxisName?: string | undefined;
  readonly xAxisTickCount?: number | undefined;
  /** Whether overlapping x-axis labels are automatically hidden. Defaults to `true`. */
  readonly xAxisHideLabelOverlap?: boolean | undefined;
  readonly xAxisTickFormat?: ((value: number) => string) | undefined;
  readonly yAxisTickFormat?: ((value: number) => string) | undefined;
  /** @deprecated Use `tooltipValueFormat` instead. */
  readonly yAxisTickLabelFormat?: ((value: number) => string) | undefined;
  readonly yAxisName?: string | undefined;
  readonly yAxisTickCount?: number | undefined;
  readonly yAxisMinInterval?: number | undefined;
  readonly tooltipValueFormat?: ((value: number) => string) | undefined;
  readonly tooltipTimestampFormat?: ((timestamp: number) => string) | undefined;
  readonly tooltipFooter?: string | undefined;
  /** @default "all" */
  readonly tooltipMode?: "all" | "single" | undefined;
  /** @default 10 */
  readonly tooltipMaxItems?: number | undefined;
  /** @default "clipping-ancestors" */
  readonly tooltipBoundary?:
    | "clipping-ancestors"
    | Element
    | Element[]
    | undefined;
  /** @default "both" */
  readonly tooltipFollowCursor?: "both" | "x" | undefined;
  readonly incomplete?:
    | { before?: number | undefined; after?: number | undefined }
    | undefined;
  /** @default false */
  readonly enableLegendSelection?: boolean | undefined;
  /** Height of the chart in pixels. Defaults to `350`. */
  readonly height?: number | undefined;
  /** Message sent when the user selects a time range via brush selection. */
  readonly onTimeRangeChange?: ((from: number, to: number) => M) | undefined;
  readonly isDarkMode?: boolean | undefined;
  readonly gradient?: boolean | undefined;
  readonly loading?: boolean | undefined;
  readonly ariaDescription?: string | undefined;
  readonly optionUpdateBehavior?: SetOptionOpts | undefined;
  /** Called with the ECharts instance after init (and `null` on dispose), like React's `ref`. */
  readonly onInstance?: ((chart: echarts.ECharts | null) => void) | undefined;
}

interface TooltipRow {
  name: string;
  value: number;
  color: string;
}

type TooltipState =
  | { type: "series"; ts: number; rows: TooltipRow[]; hiddenCount: number }
  | {
      type: "marker";
      ts: number;
      color: string;
      markers: TimeseriesMarker[];
      rows: TooltipRow[];
      hiddenCount: number;
    };

const DEFAULT_X_AXIS_TICK_COUNT = 5;

const buildOptions = (
  props: TimeseriesChartProps<unknown>,
): KumoChartOption => {
  const {
    echarts,
    type = "line",
    data,
    markers,
    thresholds,
    xAxisName,
    xAxisTickCount,
    xAxisHideLabelOverlap = true,
    xAxisTickFormat,
    yAxisTickFormat,
    yAxisName,
    yAxisTickCount,
    yAxisMinInterval,
    incomplete,
    enableLegendSelection = false,
    isDarkMode,
    gradient,
    ariaDescription,
  } = props;
  const incompleteBefore = incomplete?.before;
  const incompleteAfter = incomplete?.after;
  const markerColor = ChartPalette.text("primary", isDarkMode);
  const axisTextColor = ChartPalette.text("primary", isDarkMode);
  const gridLineColor = colorWithOpacity(axisTextColor, 0.2);
  const markerLabelBackgroundColor = isDarkMode
    ? "rgba(0, 0, 0, 0.5)"
    : "rgba(255, 255, 255, 0.5)";

  const transformSeries: Array<LineSeriesOption | BarSeriesOption> = [];

  const seriesType =
    type === "bar"
      ? ({ type: "bar", stack: "total" } as const)
      : ({ type: "line", showSymbol: false } as const);

  const thresholdAnnotations = buildTimeseriesThresholdAnnotations(thresholds);
  const thresholdExtent = getThresholdValueExtent(thresholds);

  const markerClusters = markers?.length
    ? clusterTimeseriesMarkers(
        markers,
        getApproximateMarkerClusterInterval(
          getTimestamps(data, markers),
          xAxisTickCount ?? DEFAULT_X_AXIS_TICK_COUNT,
        ),
      )
    : [];
  const markerAnnotations = buildTimeseriesMarkerAnnotations(markerClusters, {
    color: markerColor,
    labelBackgroundColor: markerLabelBackgroundColor,
  });

  for (const s of data) {
    const incompleteBeforePoints =
      incompleteBefore && type === "line"
        ? s.data.filter((point) => point[0] <= incompleteBefore)
        : [];

    const incompleteAfterPoints =
      incompleteAfter && type === "line"
        ? s.data.filter((point) => point[0] >= incompleteAfter)
        : [];

    const completePoints =
      incompleteBeforePoints.length > 0 || incompleteAfterPoints.length > 0
        ? s.data.slice(
            Math.max(0, incompleteBeforePoints.length - 1),
            Math.max(0, s.data.length - incompleteAfterPoints.length + 1),
          )
        : s.data;

    const areaStyle =
      gradient && type === "line"
        ? {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: colorWithOpacity(s.color, 0.4) },
              { offset: 1, color: colorWithOpacity(s.color, 0) },
            ]),
          }
        : undefined;

    transformSeries.push({
      data: completePoints,
      color: s.color,
      name: s.name,
      emphasis: { focus: "series" },
      ...(areaStyle ? { areaStyle } : {}),
      ...seriesType,
    });

    const incompleteSeriesConfig = {
      color: s.color,
      name: s.name,
      type: "line" as const,
      lineStyle: { type: "dashed" as const },
      showSymbol: false,
      emphasis: { focus: "series" as const },
    };

    if (incompleteBeforePoints.length > 0) {
      transformSeries.push({
        ...incompleteSeriesConfig,
        data: incompleteBeforePoints,
      });
    }

    if (incompleteAfterPoints.length > 0) {
      transformSeries.push({
        ...incompleteSeriesConfig,
        data: incompleteAfterPoints,
      });
    }
  }

  if (markerAnnotations) {
    transformSeries.push({
      data: [],
      name: "Markers",
      type: type === "bar" ? "bar" : "line",
      animation: false,
      markLine: markerAnnotations.markLine,
    } as LineSeriesOption);
  }

  if (thresholdAnnotations) {
    transformSeries.push({
      data: [],
      name: "Thresholds",
      type: type === "bar" ? "bar" : "line",
      animation: false,
      markLine: thresholdAnnotations.markLine,
    } as LineSeriesOption);
  }

  return {
    aria: {
      enabled: true,
      ...(ariaDescription && { label: { description: ariaDescription } }),
    },
    brush: {
      xAxisIndex: "all" as const,
      brushType: "lineX" as const,
      brushMode: "single" as const,
      outOfBrush: {
        colorAlpha: 0.3,
      },
      brushStyle: {
        borderWidth: 1,
        color: "rgba(120,140,180,0.3)",
        borderColor: "rgba(120,140,180,0.8)",
      },
    },
    tooltip: {
      trigger: "axis" as const,
      showContent: false,
      axisPointer: { type: "shadow" as const },
    },
    backgroundColor: "transparent",
    toolbox: { show: false },
    ...(enableLegendSelection ? { legend: { show: false } } : {}),
    xAxis: {
      name: xAxisName,
      nameLocation: "middle" as const,
      nameGap: 30,
      nameTextStyle: { color: axisTextColor },
      type: "time" as const,
      splitLine: {
        show: false,
      },
      axisLine: { show: false },
      splitNumber: xAxisTickCount ?? DEFAULT_X_AXIS_TICK_COUNT,
      axisLabel: {
        color: axisTextColor,
        hideOverlap: xAxisHideLabelOverlap,
        ...(xAxisTickFormat && {
          formatter: (value: number) => xAxisTickFormat(value),
        }),
      },
    },
    yAxis: {
      name: yAxisName,
      nameLocation: "middle" as const,
      nameGap: 40,
      nameTextStyle: { color: axisTextColor },
      type: "value" as const,
      axisTick: { show: true },
      axisLabel: {
        margin: 15,
        color: axisTextColor,
        ...(yAxisTickFormat && {
          formatter: (value: number) => yAxisTickFormat(value),
        }),
      },
      splitLine: {
        show: true,
        lineStyle: {
          type: "dashed" as const,
          width: 1,
          color: gridLineColor,
        },
      },
      splitNumber: yAxisTickCount,
      ...(yAxisMinInterval !== undefined && {
        minInterval: yAxisMinInterval,
      }),
      ...(thresholdExtent && {
        min: (value: { min: number }) =>
          Math.min(value.min, thresholdExtent.min),
        max: (value: { max: number }) =>
          Math.max(value.max, thresholdExtent.max),
      }),
    },
    grid: {
      left: yAxisName ? 30 : 24,
      right: 24,
      top: 24,
      bottom: xAxisName ? 30 : 24,
    },
    series: transformSeries as SeriesOption[],
  } as KumoChartOption;
};

// The view rebuilds options on every render; React rebuilds them only when a
// dependency changes. Reusing the last object for equal inputs keeps
// `setOption` (and the brush reset after a `notMerge` update) as rare.
const optionKeys = [
  "echarts",
  "type",
  "data",
  "markers",
  "thresholds",
  "xAxisName",
  "xAxisTickCount",
  "xAxisHideLabelOverlap",
  "xAxisTickFormat",
  "yAxisTickFormat",
  "yAxisName",
  "yAxisTickCount",
  "yAxisMinInterval",
  "gradient",
  "enableLegendSelection",
  "isDarkMode",
  "ariaDescription",
] as const;
const optionsCache = new WeakMap<
  object,
  { inputs: ReadonlyArray<unknown>; options: KumoChartOption }
>();
const memoOptions = (props: TimeseriesChartProps<unknown>): KumoChartOption => {
  const inputs = [
    ...optionKeys.map((key) => props[key]),
    props.incomplete?.before,
    props.incomplete?.after,
  ];
  const cached = optionsCache.get(props.data);
  if (cached && cached.inputs.every((value, i) => Object.is(value, inputs[i])))
    return cached.options;
  const options = buildOptions(props);
  optionsCache.set(props.data, { inputs, options });
  return options;
};

interface TimeseriesArgs extends EChartArgs {
  readonly data: TimeseriesData[];
  readonly markerColor: string;
  readonly tooltipMode: "all" | "single";
  readonly tooltipMaxItems: number;
  readonly tooltipFollowCursor: "both" | "x";
  readonly tooltipBoundary: unknown;
  readonly tooltipFooter: string | undefined;
  readonly formatValue: ((value: number) => string) | undefined;
  readonly formatTimestamp: (timestamp: number) => string;
  readonly hasTimeRangeCallback: boolean;
  readonly enableLegendSelection: boolean;
}

const TOOLTIP_EVENTS = [
  "updateaxispointer",
  "mouseover",
  "mouseout",
  "globalout",
  "legendselectchanged",
  "legendselected",
  "legendunselected",
];

/** Runs ECharts plus the TimeseriesChart tooltip, legend and brush behavior. */
export const RunTimeseriesChart = Mount.makeStream(
  "RunTimeseriesChart",
  {
    args: {
      echarts: Schema.Any,
      options: Schema.Any,
      optionUpdateBehavior: Schema.Any,
      isDarkMode: Schema.Boolean,
      events: Schema.Array(Schema.String),
      onInstance: Schema.Any,
      data: Schema.Any,
      markerColor: Schema.String,
      tooltipMode: Schema.Literals(["all", "single"]),
      tooltipMaxItems: Schema.Number,
      tooltipFollowCursor: Schema.Literals(["both", "x"]),
      tooltipBoundary: Schema.Any,
      tooltipFooter: Schema.UndefinedOr(Schema.String),
      formatValue: Schema.Any,
      formatTimestamp: Schema.Any,
      hasTimeRangeCallback: Schema.Boolean,
      enableLegendSelection: Schema.Boolean,
    },
  },
  (node: HTMLElement, initial, changes) => {
    let args = initial as TimeseriesArgs;
    const trigger = node.parentElement ?? node;
    let chart: echarts.ECharts | null = null;
    let legendSelected: Record<string, boolean> | null = null;
    let markerHover = false;
    let activeMarkerKey: string | null = null;
    let state: TooltipState | null = null;
    let popup: HTMLElement | null = null;
    const mouse = { x: 0, y: 0, clientX: 0, clientY: 0 };

    const takeBrushCursor = (on: boolean) =>
      chart?.dispatchAction({
        type: "takeGlobalCursor",
        key: "brush",
        brushOption: on
          ? { brushType: "lineX" as const, brushMode: "single" as const }
          : { brushType: false },
      });

    const position = () => {
      if (!popup || !popup.parentElement) return;
      const positioner = popup.parentElement;
      const rect = trigger.getBoundingClientRect();
      const anchorX = mouse.clientX;
      const anchorY =
        args.tooltipFollowCursor === "x" ? rect.top : mouse.clientY;
      const boundary = boundaryRect(args.tooltipBoundary);
      const padding = 8;
      const offset = 12;
      const { width, height } = positioner.getBoundingClientRect();
      let side: "right" | "left" = "right";
      let left = anchorX + offset;
      if (
        left + width > boundary.right - padding &&
        anchorX - offset - width >= boundary.left + padding
      ) {
        side = "left";
        left = anchorX - offset - width;
      }
      let top = anchorY;
      top = Math.min(top, boundary.bottom - padding - height);
      top = Math.max(top, boundary.top + padding);
      positioner.style.transform = `translate(${Math.round(left + window.scrollX)}px, ${Math.round(top + window.scrollY)}px)`;
      positioner.setAttribute("data-side", side);
      popup.setAttribute("data-side", side);
    };

    const render = () => {
      if (!state) {
        popup?.parentElement?.remove();
        popup = null;
        return;
      }
      if (!popup) {
        const positioner = document.createElement("div");
        positioner.setAttribute("role", "presentation");
        positioner.setAttribute("data-open", "");
        positioner.setAttribute("data-align", "start");
        positioner.style.cssText = "position: absolute; left: 0px; top: 0px;";
        popup = document.createElement("div");
        popup.setAttribute("data-open", "");
        popup.setAttribute("data-align", "start");
        popup.className =
          "max-w-xs min-w-[150px] rounded-lg bg-kumo-base p-2 shadow-md outline-1 outline-kumo-line";
        positioner.append(popup);
        document.body.append(positioner);
      }
      // Base UI makes a cursor-tracking popup inert, so the pointer passes
      // through it to the chart.
      popup.parentElement!.style.pointerEvents =
        args.tooltipFollowCursor === "both" ? "none" : "";
      popup.setAttribute("data-mode", args.isDarkMode ? "dark" : "light");
      popup.replaceChildren(...tooltipContent(state, args));
      position();
    };

    const setState = (next: TooltipState | null) => {
      if (next && isSameTooltipState(state, next)) return;
      state = next;
      render();
    };

    const closeTooltip = () => {
      activeMarkerKey = null;
      markerHover = false;
      setState(null);
    };

    const onMove = (event: MouseEvent) => {
      const rect = node.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
    };
    const onWindowMove = (event: MouseEvent) => {
      mouse.clientX = event.clientX;
      mouse.clientY = event.clientY;
      if (!state) return;
      const rect = node.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      ) {
        closeTooltip();
        return;
      }
      position();
    };

    const onEvent = (event: string, params: any) => {
      switch (event) {
        case "updateaxispointer": {
          if (markerHover) return;
          const ts: number | undefined = params?.axesInfo?.[0]?.value;
          if (ts == null) return;
          const allRows = getAllTooltipRowsAtTimestamp(
            args.data,
            ts,
            legendSelected,
          );
          let rows: TooltipRow[];
          let hiddenCount = 0;
          if (args.tooltipMode === "single") {
            const cursorValue = chart
              ? (
                  chart.convertFromPixel("grid", [0, mouse.y]) as
                    | [number, number]
                    | undefined
                )?.[1]
              : null;
            if (cursorValue != null && allRows.length > 0) {
              const nearest = allRows.reduce((best, row) =>
                Math.abs(row.value - cursorValue) <
                Math.abs(best.value - cursorValue)
                  ? row
                  : best,
              );
              rows = [nearest];
            } else {
              rows = allRows.slice(0, 1);
            }
          } else {
            ({ rows, hiddenCount } = limitTooltipRows(
              allRows,
              args.tooltipMaxItems,
            ));
          }
          setState({ type: "series", ts, rows, hiddenCount });
          return;
        }
        case "mouseover": {
          const marker = getTimeseriesMarkerFromEvent(params);
          if (!marker) return;
          const markerKey = `${marker.timestamp}-${marker.label ?? ""}`;
          if (activeMarkerKey === markerKey) return;
          activeMarkerKey = markerKey;
          markerHover = true;
          chart?.dispatchAction({ type: "hideTip" });
          chart?.dispatchAction({
            type: "updateAxisPointer",
            currTrigger: "leave",
          });
          const { rows, hiddenCount } = limitTooltipRows(
            getAllTooltipRowsAtTimestamp(
              args.data,
              marker.timestamp,
              legendSelected,
            ),
            args.tooltipMaxItems,
          );
          setState({
            type: "marker",
            ts: marker.timestamp,
            color: marker.color ?? args.markerColor,
            markers: marker.markers,
            rows,
            hiddenCount,
          });
          return;
        }
        case "mouseout":
          if (getTimeseriesMarkerFromEvent(params)) closeTooltip();
          return;
        case "globalout":
          closeTooltip();
          return;
        case "legendselectchanged":
        case "legendselected":
        case "legendunselected":
          legendSelected = params.selected;
          return;
        case "brushend":
          chart?.dispatchAction({ type: "brush", areas: [] });
          return;
      }
    };

    node.addEventListener("mousemove", onMove);
    // Capture, so the cursor is current before ECharts handles the move.
    window.addEventListener("mousemove", onWindowMove, true);

    const cleanup = () => {
      node.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousemove", onWindowMove, true);
      popup?.parentElement?.remove();
      popup = null;
    };

    return runEChart<TimeseriesArgs>(
      node,
      args,
      changes as Stream.Stream<TimeseriesArgs>,
      {
        onInit: (instance, next: TimeseriesArgs) => {
          chart = instance;
          legendSelected = null;
          if (next.hasTimeRangeCallback) takeBrushCursor(true);
        },
        onOptions: (_instance, next: TimeseriesArgs) => {
          if (next.hasTimeRangeCallback && next.optionUpdateBehavior?.notMerge)
            takeBrushCursor(true);
        },
        onEvent,
        onArgs: (next: TimeseriesArgs) => {
          const previous = args;
          args = next;
          if (previous.enableLegendSelection !== next.enableLegendSelection)
            legendSelected = null;
          if (previous.hasTimeRangeCallback !== next.hasTimeRangeCallback)
            takeBrushCursor(next.hasTimeRangeCallback);
          if (state) render();
        },
      },
    ).pipe((stream) => withFinalizer(stream, cleanup));
  },
);

const withFinalizer = <A>(stream: Stream.Stream<A>, finalizer: () => void) =>
  stream.pipe(Stream.ensuring(Effect.sync(finalizer)));

const boundaryRect = (boundary: unknown) => {
  const elements =
    boundary instanceof Element
      ? [boundary]
      : Array.isArray(boundary)
        ? boundary
        : [];
  const rects = elements.map((element: Element) =>
    element.getBoundingClientRect(),
  );
  if (rects.length === 0)
    return {
      left: 0,
      top: 0,
      right: window.innerWidth,
      bottom: window.innerHeight,
    };
  return {
    left: Math.max(...rects.map((r) => r.left)),
    top: Math.max(...rects.map((r) => r.top)),
    right: Math.min(...rects.map((r) => r.right)),
    bottom: Math.min(...rects.map((r) => r.bottom)),
  };
};

/**
 * TimeseriesChart — a time-series line or bar chart, built on ECharts with a
 * time-typed x-axis, dashed lines for incomplete periods, brush-based time
 * range selection and a hover tooltip.
 *
 * ```ts
 * TimeseriesChart(h, {
 *   echarts,
 *   data: [{ name: "Requests", data: [[Date.now(), 42]], color: "#086FFF" }],
 *   onTimeRangeChange: (from, to) => Msg.SelectedRange({ from, to }),
 * })
 * ```
 */
export const TimeseriesChart = <M>(
  h: Html.H<M>,
  props: TimeseriesChartProps<M>,
) => {
  const {
    echarts,
    type = "line",
    height = 350,
    isDarkMode,
    loading,
    onTimeRangeChange,
    optionUpdateBehavior,
    tooltipMode = "all",
    tooltipMaxItems = 10,
    tooltipFollowCursor = "both",
  } = props;

  const trigger = h.div
    .class("relative w-full")
    .style({ height: `${height}px` })
    .attrs({
      id: h.id("timeseries-chart-trigger"),
      "data-base-ui-tooltip-trigger": "",
      "aria-busy": loading ? "true" : undefined,
    });

  if (loading)
    return trigger.children(
      ChartSkeletonLoader(h, { height, isDarkMode, type }),
    );

  const options = memoOptions(props as TimeseriesChartProps<unknown>);
  const args: TimeseriesArgs = {
    echarts,
    options,
    optionUpdateBehavior,
    isDarkMode: Boolean(isDarkMode),
    events: onTimeRangeChange
      ? [...TOOLTIP_EVENTS, "brushend"]
      : TOOLTIP_EVENTS,
    onInstance: props.onInstance,
    data: props.data,
    markerColor: ChartPalette.text("primary", isDarkMode),
    tooltipMode,
    tooltipMaxItems,
    tooltipFollowCursor,
    tooltipBoundary: props.tooltipBoundary,
    tooltipFooter: props.tooltipFooter,
    formatValue: props.tooltipValueFormat ?? props.yAxisTickLabelFormat,
    formatTimestamp: props.tooltipTimestampFormat ?? formatDefaultTimestamp,
    hasTimeRangeCallback: Boolean(onTimeRangeChange),
    enableLegendSelection: Boolean(props.enableLegendSelection),
  };

  const ariaEnabled = true;
  return trigger.children(
    h.div
      .class("w-full")
      .style({ height: `${height}px` })
      .attrs({
        tabindex: ariaEnabled ? "0" : undefined,
        role: ariaEnabled ? "img" : undefined,
      })
      .onMount(
        RunTimeseriesChart(args as never).pipe(
          Mount.map(({ event, params }: ChartEvent) => {
            if (event !== "brushend" || !onTimeRangeChange)
              return Component.noop;
            const range = (
              params as { areas: Array<{ coordRange: [number, number] }> }
            ).areas[0]!.coordRange;
            return onTimeRangeChange(range[0], range[1]);
          }),
        ),
      ),
  );
};

// ─── Tooltip content (timeseries-tooltip.tsx) ─────────────────────────────────

const el = (
  tag: string,
  className?: string,
  ...children: Array<Node | string>
) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

const dot = (color: string) => {
  const node = el("span", "h-3 w-3 shrink-0 rounded-full");
  node.style.backgroundColor = color;
  return node;
};

const seriesRows = (
  rows: TooltipRow[],
  hiddenCount: number,
  formatValue: ((v: number) => string) | undefined,
) => {
  const nodes: Node[] = rows.map((row) => {
    const name = el(
      "span",
      "truncate text-xs font-medium text-kumo-default",
      row.name,
    );
    name.title = row.name;
    return el(
      "div",
      "flex items-center justify-between gap-4 py-0.5",
      el("div", "flex min-w-0 items-center gap-2", dot(row.color), name),
      el(
        "span",
        "shrink-0 text-xs font-semibold text-kumo-default",
        formatValue ? formatValue(row.value) : formatDefaultValue(row.value),
      ),
    );
  });
  if (hiddenCount > 0)
    nodes.push(
      el("div", "mt-1 text-xs text-kumo-subtle", `+${hiddenCount} more`),
    );
  return nodes;
};

const tooltipContent = (state: TooltipState, args: TimeseriesArgs): Node[] => {
  const { formatValue, formatTimestamp, tooltipFooter } = args;
  const nodes: Node[] = [];
  if (state.type === "marker") {
    if (state.markers.length === 1) {
      nodes.push(
        el(
          "div",
          "mb-1 text-xs font-semibold text-kumo-default",
          formatTimestamp(state.markers[0]!.timestamp),
        ),
      );
    }
    nodes.push(
      el(
        "div",
        "space-y-1",
        ...state.markers.map((marker) => {
          const row = el(
            "div",
            "flex items-center gap-2 text-xs text-kumo-default",
            dot(marker.color ?? state.color),
            el("span", "font-medium", marker.label ?? "Reference marker"),
          );
          if (state.markers.length > 1)
            row.append(
              el("span", "text-kumo-subtle", formatTimestamp(marker.timestamp)),
            );
          const item = el("div", undefined, row);
          if (marker.description)
            item.append(
              el(
                "div",
                "mt-0.5 ml-5 text-xs text-kumo-default",
                marker.description,
              ),
            );
          return item;
        }),
      ),
    );
    if (state.rows.length > 0) {
      nodes.push(
        el(
          "div",
          "mt-2 border-t border-kumo-line pt-2",
          ...seriesRows(state.rows, state.hiddenCount, formatValue),
        ),
      );
    }
  } else {
    nodes.push(
      el(
        "div",
        "mb-1 text-xs font-semibold text-kumo-default",
        formatTimestamp(state.ts),
      ),
    );
    nodes.push(...seriesRows(state.rows, state.hiddenCount, formatValue));
  }
  // The `<p>` that `<Text variant="secondary" size="xs">` renders; the tooltip
  // is drawn outside the view, so it takes Text's classes.
  if (tooltipFooter)
    nodes.push(
      el(
        "div",
        "mt-1",
        el(
          "p",
          cn(
            "text-kumo-default",
            textVariants({ variant: "secondary", size: "xs" }),
          ),
          tooltipFooter,
        ),
      ),
    );
  return nodes;
};

const defaultNumberFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 3,
});

function formatDefaultValue(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return defaultNumberFormat.format(value);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Binary search for the value in `data` whose timestamp is closest to `ts`. */
function findNearest(data: [number, number][], ts: number): number | null {
  if (data.length === 0) return null;
  let lo = 0,
    hi = data.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (data[mid]![0] < ts) lo = mid + 1;
    else hi = mid;
  }
  if (lo > 0 && Math.abs(data[lo - 1]![0] - ts) < Math.abs(data[lo]![0] - ts))
    lo--;
  return data[lo]![1];
}

function* getTimestamps(
  data: TimeseriesData[],
  markers: TimeseriesMarker[],
): Generator<number> {
  for (const series of data) {
    for (const [timestamp] of series.data) yield timestamp;
  }
  for (const marker of markers) yield marker.timestamp;
}

function getAllTooltipRowsAtTimestamp(
  data: TimeseriesData[],
  ts: number,
  legendSelected: Record<string, boolean> | null,
): TooltipRow[] {
  const seenNames = new Set<string>();
  const rows: TooltipRow[] = [];

  for (const s of data) {
    if (seenNames.has(s.name)) continue;
    if (legendSelected && legendSelected[s.name] === false) continue;
    seenNames.add(s.name);
    const value = findNearest(s.data, ts);
    if (value != null) rows.push({ name: s.name, value, color: s.color });
  }

  return rows.sort((a, b) => b.value - a.value);
}

function limitTooltipRows(
  rows: TooltipRow[],
  max: number,
): { rows: TooltipRow[]; hiddenCount: number } {
  return {
    rows: rows.slice(0, max),
    hiddenCount: Math.max(0, rows.length - max),
  };
}

function isSameTooltipRows(a: TooltipRow[], b: TooltipRow[]): boolean {
  return a.every((row, i) => {
    const next = b[i]!;
    return (
      row.name === next.name &&
      row.value === next.value &&
      row.color === next.color
    );
  });
}

function isSameTooltipState(a: TooltipState | null, b: TooltipState): boolean {
  if (!a || a.type !== b.type) return false;
  if (a.type === "marker" && b.type === "marker") {
    return (
      a.ts === b.ts &&
      a.color === b.color &&
      a.hiddenCount === b.hiddenCount &&
      a.rows.length === b.rows.length &&
      isSameTooltipRows(a.rows, b.rows) &&
      a.markers.length === b.markers.length &&
      a.markers.every((marker, i) => {
        const next = b.markers[i]!;
        return (
          marker.timestamp === next.timestamp &&
          marker.label === next.label &&
          marker.description === next.description &&
          marker.color === next.color &&
          marker.lineStyle === next.lineStyle
        );
      })
    );
  }
  if (
    a.ts !== b.ts ||
    a.hiddenCount !== b.hiddenCount ||
    a.rows.length !== b.rows.length
  )
    return false;
  return isSameTooltipRows(a.rows, b.rows);
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

const CHART_LOADER_WIDTH = 400;
const CHART_LOADER_SAMPLES = 80;
const CHART_LOADER_BARS = 24;
const CHART_LOADER_BAR_GAP_RATIO = 0.35;

function chartLoaderWave(theta: number): number {
  return (
    0.45 * Math.sin(3 * theta) +
    0.3 * Math.sin(5 * theta + 0.9) +
    0.25 * Math.sin(7 * theta + 2.1)
  );
}

const ChartSkeletonLoader = <M>(
  h: Html.H<M>,
  {
    height,
    isDarkMode,
    type = "line",
  }: {
    height: number;
    isDarkMode?: boolean | undefined;
    type?: "line" | "bar" | undefined;
  },
) => {
  const id = `kumo-chart-loader-${h.id("chart-loader").replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const fillId = `${id}-fill`;
  const shineId = `${id}-shine`;
  const clipId = `${id}-clip`;
  const color = ChartPalette.semantic("Skeleton", isDarkMode);

  const strokeOpacity = isDarkMode ? 0.36 : 0.6;
  const fillOpacity = isDarkMode ? 0.07 : 0.1;
  const shineOpacity = isDarkMode ? 0.16 : 0.24;

  const barFillOpacity = isDarkMode ? 0.12 : 0.16;

  const slot = CHART_LOADER_WIDTH / CHART_LOADER_BARS;
  const barW = slot * (1 - CHART_LOADER_BAR_GAP_RATIO);
  const minBarH = height * 0.15;
  const maxBarH = height * 0.85;
  const bars = Array.from({ length: CHART_LOADER_BARS }, (_, i) => {
    const theta = ((i + 0.5) / CHART_LOADER_BARS) * 2 * Math.PI;
    const norm = (chartLoaderWave(theta) + 1) / 2;
    const barH = minBarH + norm * (maxBarH - minBarH);
    const x = i * slot + (slot - barW) / 2;
    return { x, y: height - barH, w: barW, h: barH };
  });

  const mid = height / 2;
  const amp = Math.min(height * 0.18, 40);
  const lineD = Array.from({ length: CHART_LOADER_SAMPLES + 1 }, (_, i) => {
    const x = (i / CHART_LOADER_SAMPLES) * CHART_LOADER_WIDTH;
    const theta = (x / CHART_LOADER_WIDTH) * 2 * Math.PI;
    const y = mid - chartLoaderWave(theta) * amp;
    return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
  const areaD = `${lineD} L${CHART_LOADER_WIDTH},${height} L0,${height} Z`;

  const isBar = type === "bar";
  const stop = (offset: string, opacity: string | number) =>
    h.stop.attrs({
      offset,
      "stop-color": color,
      "stop-opacity": String(opacity),
    });
  const rect = (b: (typeof bars)[number]) =>
    h.rect.attrs({
      x: String(b.x),
      y: String(b.y),
      width: String(b.w),
      height: String(b.h),
    });

  return h.div
    .attrs({ role: "status", "aria-label": "Loading chart" })
    .class("absolute inset-0 overflow-hidden")
    .style({ height: `${height}px` })
    .children(
      h.svg
        .attrs({
          "aria-hidden": "true",
          width: "100%",
          height: String(height),
          viewBox: `0 0 ${CHART_LOADER_WIDTH} ${height}`,
          preserveAspectRatio: "none",
          class: "block w-full",
        })
        .children(
          h.defs.children(
            h.linearGradient
              .attrs({ id: fillId, x1: "0", y1: "0", x2: "0", y2: "1" })
              .children(stop("0%", fillOpacity), stop("100%", "0")),
            h.linearGradient
              .attrs({ id: shineId, x1: "0", y1: "0", x2: "1", y2: "0" })
              .children(
                stop("0%", "0"),
                stop("50%", shineOpacity),
                stop("100%", "0"),
              ),
            h.clipPath
              .attrs({ id: clipId })
              .children(
                ...(isBar ? bars.map(rect) : [h.path.attrs({ d: areaD })]),
              ),
          ),
          ...(isBar
            ? bars.map((b) =>
                rect(b).attrs({
                  fill: color,
                  "fill-opacity": String(barFillOpacity),
                  stroke: "none",
                }),
              )
            : [
                h.path.attrs({
                  d: areaD,
                  fill: `url(#${fillId})`,
                  stroke: "none",
                }),
                h.path.attrs({
                  d: lineD,
                  fill: "none",
                  stroke: color,
                  "stroke-opacity": String(strokeOpacity),
                  "stroke-width": "1",
                  "vector-effect": "non-scaling-stroke",
                }),
              ]),
          h.g.attrs({ "clip-path": `url(#${clipId})` }).children(
            h.rect.attrs({
              class: "kumo-chart-shimmer",
              x: "0",
              y: "0",
              width: String(CHART_LOADER_WIDTH),
              height: String(height),
              fill: `url(#${shineId})`,
            }),
          ),
        ),
    );
};

function colorWithOpacity(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));

  const rgbMatch = color.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i,
  );
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${a})`;
  }

  let hex = color.replace(/^#/, "");
  if (hex.length === 3) {
    hex = hex[0]! + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (hex.length === 8) {
    hex = hex.slice(0, 6);
  }

  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

const tooltipDateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function formatDefaultTimestamp(timestamp: number): string {
  return tooltipDateFormat.format(timestamp);
}
