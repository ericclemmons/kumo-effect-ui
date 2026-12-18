// Port of kumo-docs-astro/src/components/demos/Chart/ChartDemo.tsx.
import {
  ChartLegend,
  ChartPalette,
  LayerCard,
  Select,
  Switch,
  TimeseriesChart,
  type KumoChartOption,
} from "@kumo-effect/kumo";
import * as echarts from "echarts/core";
import {
  BarChart as EchartsBarChart,
  LineChart as EchartsLineChart,
  PieChart as EchartsPieChart,
} from "echarts/charts";
import {
  AxisPointerComponent as EchartsAxisPointerComponent,
  BrushComponent as EchartsBrushComponent,
  GridComponent as EchartsGridComponent,
  LegendComponent as EchartsLegendComponent,
  MarkLineComponent as EchartsMarkLineComponent,
  ToolboxComponent as EchartsToolboxComponent,
  TooltipComponent as EchartsTooltipComponent,
  AriaComponent as EchartsAriaComponent,
} from "echarts/components";
import {
  LabelLayout as EchartsLabelLayout,
  UniversalTransition as EchartsUniversalTransition,
} from "echarts/features";
import { CanvasRenderer as EchartsCanvasRenderer } from "echarts/renderers";
import { Schema, Stream } from "effect";
import { Component, Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import {
  ChartSlot,
  IslandFields,
  IslandMessages,
  changedDarkMode,
  markupIsDark,
  TimeseriesSlot,
  island,
  initialIsDark,
  islandDemo,
  onScreen,
  perMode,
} from "./island.ts";

// The modules this demo's React original registers. Registered when a
// chart renders, not at import, so a page registers only its own demos'
// modules, as Astro bundles them per page.
const registered = () => {
  echarts.use([
    EchartsBarChart,
    EchartsLineChart,
    EchartsPieChart,
    EchartsAxisPointerComponent,
    EchartsBrushComponent,
    EchartsGridComponent,
    EchartsLegendComponent,
    EchartsMarkLineComponent,
    EchartsToolboxComponent,
    EchartsTooltipComponent,
    EchartsAriaComponent,
    EchartsLabelLayout,
    EchartsUniversalTransition,
    EchartsCanvasRenderer,
  ]);
  return echarts;
};

const twoSeries = (points: number) =>
  perMode((isDarkMode) => [
    {
      name: "Requests",
      data: buildSeriesData(0, points, 60_000, 1),
      color: ChartPalette.semantic("Neutral", isDarkMode),
    },
    {
      name: "Errors",
      data: buildSeriesData(1, points, 60_000, 0.3),
      color: ChartPalette.semantic("Attention", isDarkMode),
    },
  ]);

const pieOptions: KumoChartOption = {
  animation: true,
  animationDuration: 2000,
  tooltip: {
    show: true,
  },
  series: [
    {
      type: "pie",
      data: [
        { value: 101, name: "Series A" },
        { value: 202, name: "Series B" },
        { value: 303, name: "Series C" },
        { value: 404, name: "Series D" },
        { value: 505, name: "Series E" },
      ],
    },
  ],
};

export const PieChartDemo = islandDemo(
  "PieChartDemo",
  (h, { hydrated, isDarkMode }) =>
    ChartSlot(h, hydrated, {
      echarts: registered(),
      options: pieOptions,
      height: 400,
      isDarkMode,
    }),
);

const basicLineData = twoSeries(50);

/**
 * Basic line chart example showing simple time-based data visualization.
 */
export const BasicLineChartDemo = islandDemo(
  "BasicLineChartDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data: basicLineData(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "Count",
    }),
);

const integerYAxisData = perMode((isDarkMode) => {
  const end = Date.now();
  const values = [0, 1, 3, 2, 5, 4, 7, 3, 6, 2, 4, 1];
  return [
    {
      name: "Requests",
      data: values.map((value, index): [number, number] => [
        end - (values.length - index - 1) * 60_000,
        value,
      ]),
      color: ChartPalette.semantic("Neutral", isDarkMode),
    },
  ];
});

/**
 * Discrete request-count chart with whole-number y-axis ticks.
 */
export const IntegerYAxisChartDemo = islandDemo(
  "IntegerYAxisChartDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data: integerYAxisData(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "Requests",
      yAxisMinInterval: 1,
    }),
);

const referenceMarkersData = twoSeries(50);
const referenceMarkers = perMode((isDarkMode) => {
  const [first] = referenceMarkersData(isDarkMode);
  const at = (i: number) => first!.data[i]![0];
  return [
    {
      timestamp: at(15),
      label: "change a1b2c3d4",
      description: "Configuration change applied",
    },
    {
      timestamp: at(16),
      label: "change b2c3d4e5",
      description: "Routing rule updated",
    },
    {
      timestamp: at(17),
      label: "change c3d4e5f6",
      description: "Limit adjusted",
    },
    {
      timestamp: at(34),
      label: "change e5f6g7h8",
      description: "New version released",
      lineStyle: "dotted" as const,
    },
  ];
});

export const ReferenceMarkersChartDemo = islandDemo(
  "ReferenceMarkersChartDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data: referenceMarkersData(isDarkMode),
      markers: referenceMarkers(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "Count",
    }),
);

const thresholdsData = perMode((isDarkMode) => [
  {
    name: "Memory used",
    data: buildSeriesData(0, 50, 60_000, 1),
    color: ChartPalette.semantic("Neutral", isDarkMode),
  },
]);
const thresholds = perMode((isDarkMode) => [
  {
    value: 55,
    label: "Memory limit",
    color: ChartPalette.semantic("Attention", isDarkMode),
  },
]);

export const ThresholdsChartDemo = islandDemo(
  "ThresholdsChartDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data: thresholdsData(isDarkMode),
      thresholds: thresholds(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "Memory (MB)",
    }),
);

const customAxisData = perMode((isDarkMode) => [
  {
    name: "Requests",
    data: buildSeriesData(0, 50, 60_000, 1000),
    color: ChartPalette.semantic("Neutral", isDarkMode),
  },
]);
const utcTime = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
const compactValue = (value: number) => {
  if (value >= 1000) return `${value / 1000}k`;
  return value.toString();
};
const requestsValue = (value: number) =>
  `${(value / 1000).toFixed(1)}k requests`;
const utcTimestamp = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, {
    timeZone: "UTC",
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(timestamp);

/** Timeseries chart with custom UTC timestamps and compact value formats. */
export const CustomAxisLabelFormatDemo = islandDemo(
  "CustomAxisLabelFormatDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data: customAxisData(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "Requests",
      xAxisTickFormat: utcTime,
      yAxisTickFormat: compactValue,
      tooltipValueFormat: requestsValue,
      tooltipTimestampFormat: utcTimestamp,
    }),
);

const previewData = twoSeries(30);

export const TimeseriesChartPreviewDemo = islandDemo(
  "TimeseriesChartPreviewDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      yAxisTickCount: 2,
      echarts: registered(),
      isDarkMode,
      data: previewData(isDarkMode),
      height: 160,
    }),
);

const gradientData = twoSeries(50);

/**
 * Timeseries chart with gradient fill beneath each line series.
 */
export const GradientLineChartDemo = islandDemo(
  "GradientLineChartDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data: gradientData(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "Count",
      gradient: true,
    }),
);

const categoricalData = (name: string) =>
  perMode((isDarkMode) => [
    {
      name,
      data: buildSeriesData(0, 50, 60_000, 1),
      color: ChartPalette.categorical(0, isDarkMode),
    },
  ]);

const incompleteData = categoricalData("Bandwidth");

/**
 * Timeseries chart with incomplete data regions highlighted.
 */
export const IncompleteDataChartDemo = islandDemo(
  "IncompleteDataChartDemo",
  (h, { hydrated, isDarkMode }) => {
    const data = incompleteData(isDarkMode);
    const [first] = data;
    const incompleteTimestamp = first!.data[first!.data.length - 5]![0];
    return TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data,
      xAxisName: "Time (UTC)",
      yAxisName: "Mbps",
      incomplete: { after: incompleteTimestamp },
    });
  },
);

const timeRangeData = categoricalData("CPU Usage");

/**
 * Timeseries chart with time range selection enabled.
 */
export const TimeRangeSelectionChartDemo = islandDemo(
  "TimeRangeSelectionChartDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      data: timeRangeData(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "%",
      onTimeRangeChange: (from, to) => {
        alert(
          `Selected range:\nFrom: ${new Date(from).toLocaleString()}\nTo: ${new Date(to).toLocaleString()}`,
        );
        return Component.noop as never;
      },
    }),
);

const piePreviewOptions: KumoChartOption = {
  toolbox: {
    show: false,
  },
  series: [
    {
      type: "pie",
      data: [
        { value: 101, name: "Series A" },
        { value: 202, name: "Series B" },
        { value: 303, name: "Series C" },
      ],
    },
  ],
};

export const PieChartPreviewDemo = islandDemo(
  "PieChartPreviewDemo",
  (h, { hydrated, isDarkMode }) =>
    ChartSlot(h, hydrated, {
      echarts: registered(),
      options: piePreviewOptions,
      height: 160,
      isDarkMode,
    }),
);

const legendStates = <M>(
  h: Html.H<M>,
  isDarkMode: boolean,
  item: typeof ChartLegend.LargeItem,
  row: string,
) => {
  const items = (inactive: boolean) => [
    item(h, {
      name: "Requests",
      color: ChartPalette.semantic("Neutral", isDarkMode),
      value: "1,234",
      unit: "req/s",
      inactive,
    }),
    item(h, {
      name: "Storage",
      color: ChartPalette.semantic("Attention", isDarkMode),
      value: "56",
      unit: "GB",
      inactive,
    }),
    item(h, {
      name: "Warnings",
      color: ChartPalette.semantic("Warning", isDarkMode),
      value: "128",
      inactive,
    }),
  ];
  return h.div
    .class("space-y-4")
    .children(
      h.h3.class("text-sm font-medium").children("Active State"),
      h.div.class(row).children(...items(false)),
      h.h3.class("mt-12 text-sm font-medium").children("Inactive State"),
      h.div.class(row).children(...items(true)),
      h.h3.class("mt-12 text-sm font-medium").children("Loading state"),
      h.div.class(row).children(item(h, { loading: true })),
    );
};

/**
 * Legend items with default variant showing semantic colors.
 */
export const LegendDefaultDemo = islandDemo("LegendDefaultDemo", (h, state) =>
  legendStates(
    h,
    markupIsDark(state),
    ChartLegend.LargeItem,
    "flex flex-wrap gap-4 divide-x divide-kumo-hairline",
  ),
);

/**
 * Legend items with compact variant using categorical colors.
 */
export const LegendCompactDemo = islandDemo("LegendCompactDemo", (h, state) =>
  legendStates(
    h,
    markupIsDark(state),
    ChartLegend.SmallItem,
    "flex flex-wrap gap-4",
  ),
);

const barData = perMode((isDarkMode) => [
  {
    name: "Requests where age > 10",
    data: buildSeriesData(0, 20, 3_600_000, 1),
    color: ChartPalette.semantic("Neutral", isDarkMode),
  },
  {
    name: "Errors",
    data: buildSeriesData(1, 20, 3_600_000, 0.3),
    color: ChartPalette.semantic("Attention", isDarkMode),
  },
]);

/**
 * Timeseries chart rendered as a stacked bar chart.
 */
export const BarChartDemo = islandDemo(
  "BarChartDemo",
  (h, { hydrated, isDarkMode }) =>
    TimeseriesSlot(h, hydrated, {
      echarts: registered(),
      isDarkMode,
      type: "bar",
      data: barData(isDarkMode),
      xAxisName: "Time (UTC)",
      yAxisName: "Count",
      tooltipValueFormat: (r) => r.toFixed(2),
    }),
);

const noData: Array<never> = [];

/**
 * Line timeseries chart in loading state, showing the calm area-shaped skeleton.
 */
export const LoadingChartDemo = islandDemo(
  "LoadingChartDemo",
  (h, { isDarkMode }) =>
    h.div.class("flex w-full flex-1 flex-col").children(
      TimeseriesChart(h, {
        echarts: registered(),
        isDarkMode,
        xAxisName: "Time (UTC)",
        yAxisName: "Count",
        data: noData,
        loading: true,
      }),
    ),
  // `client:only="react"`: rendered at once.
  { eager: true },
);

/**
 * Bar timeseries chart in loading state, showing the bar-shaped skeleton that
 * matches the chart's `type="bar"` output.
 */
export const LoadingBarChartDemo = islandDemo(
  "LoadingBarChartDemo",
  (h, { isDarkMode }) =>
    h.div.class("flex w-full flex-1 flex-col").children(
      TimeseriesChart(h, {
        echarts: registered(),
        isDarkMode,
        type: "bar",
        xAxisName: "Time (UTC)",
        yAxisName: "Count",
        data: noData,
        loading: true,
      }),
    ),
  // `client:only="react"`: rendered at once.
  { eager: true },
);

const LoadingToggleMessage = UiSchema.TaggedEnum({
  ...IslandMessages,
  ChangedLoading: { loading: Schema.Boolean },
});

const loadingToggleData = twoSeries(50);

const LoadingToggle = Html.component({
  name: "LoadingToggleChartDemo",
  model: Schema.Struct({ ...IslandFields, loading: Schema.Boolean }),
  message: LoadingToggleMessage,
}).make({
  init: () => ({ hydrated: true, isDarkMode: initialIsDark(), loading: true }),
  update: {
    Hydrated: ($) => $.evolve({ hydrated: true }),
    ChangedDarkMode: ($, { isDarkMode }) => $.evolve({ isDarkMode }),
    ChangedLoading: ($, { loading }) => $.evolve({ loading }),
  },
  subscriptions: ({ model }) =>
    island(model, LoadingToggleMessage).subscriptions,
  view: (h, model) => {
    const { isDarkMode, loading } = model;
    const data = loadingToggleData(isDarkMode);
    return island(model, LoadingToggleMessage).root(
      h.div.class("flex w-full flex-1 flex-col gap-3").children(
        h.div.class("flex items-center justify-between").children(
          h.div.class("flex flex-wrap gap-4").children(
            ...data.map((series) =>
              ChartLegend.SmallItem(h, {
                loading,
                name: series.name,
                color: series.color,
                value: Math.round(
                  series.data.at(-1)?.[1] ?? 0,
                ).toLocaleString(),
              }),
            ),
          ),
          Switch(h, {
            label: "Loading",
            checked: loading,
            onCheckedChange: (checked) =>
              LoadingToggleMessage.ChangedLoading({ loading: checked }),
          }),
        ),
        TimeseriesChart(h, {
          echarts: registered(),
          isDarkMode,
          xAxisName: "Time (UTC)",
          yAxisName: "Count",
          data: loading ? noData : data,
          loading,
        }),
      ),
    );
  },
});

/**
 * Timeseries chart with a switch that toggles its loading state.
 */
export const LoadingToggleChartDemo = <M>(h: Html.H<M>) => LoadingToggle(h, {});

const percentileData = perMode((isDarkMode) => [
  {
    name: "P99",
    data: buildSeriesData(3, 30, 60_000, 1),
    color: ChartPalette.semantic("Attention", isDarkMode),
  },
  {
    name: "P95",
    data: buildSeriesData(2, 30, 60_000, 0.6),
    color: ChartPalette.semantic("Warning", isDarkMode),
  },
  {
    name: "P75",
    data: buildSeriesData(1, 30, 60_000, 0.4),
    color: ChartPalette.semantic("Neutral", isDarkMode),
  },
  {
    name: "P50",
    data: buildSeriesData(0, 30, 60_000, 0.2),
    color: ChartPalette.semantic("Neutral", isDarkMode),
  },
]);

export const ChartExampleDemo = islandDemo("ChartExampleDemo", (h, state) => {
  const { hydrated, isDarkMode } = state;
  const markupDark = markupIsDark(state);
  return LayerCard(h, {
    children: [
      LayerCard.Secondary(h, { children: "Read latency" }),
      LayerCard.Primary(h, {
        children: [
          h.div
            .class("mb-2 flex gap-4 divide-x divide-kumo-hairline px-2")
            .children(
              ChartLegend.LargeItem(h, {
                name: "P99",
                color: ChartPalette.semantic("Attention", markupDark),
                value: "124",
                unit: "ms",
              }),
              ChartLegend.LargeItem(h, {
                name: "P95",
                color: ChartPalette.semantic("Warning", markupDark),
                value: "76",
                unit: "ms",
              }),
              ChartLegend.LargeItem(h, {
                name: "P75",
                color: ChartPalette.semantic("Neutral", markupDark),
                value: "32",
                unit: "ms",
              }),
              ChartLegend.LargeItem(h, {
                name: "P50",
                color: ChartPalette.semantic("Neutral", markupDark),
                value: "10",
                unit: "ms",
              }),
            ),
          TimeseriesSlot(h, hydrated, {
            xAxisName: "Time (UTC)",
            echarts: registered(),
            isDarkMode,
            data: percentileData(isDarkMode),
            height: 300,
            tooltipFooter: "Percentiles use a five-minute rolling window.",
          }),
        ],
      }),
    ],
  });
});

const legendSeries = perMode((isDarkMode) => [
  {
    name: "P99",
    color: ChartPalette.semantic("Attention", isDarkMode),
    value: "124",
    unit: "ms",
  },
  {
    name: "P95",
    color: ChartPalette.semantic("Warning", isDarkMode),
    value: "76",
    unit: "ms",
  },
  {
    name: "P75",
    color: ChartPalette.semantic("Neutral", isDarkMode),
    value: "32",
    unit: "ms",
  },
  {
    name: "P50",
    color: ChartPalette.semantic("Neutral", isDarkMode),
    value: "10",
    unit: "ms",
  },
]);

const legendSeriesData = () =>
  perMode((isDarkMode) =>
    legendSeries(isDarkMode).map((s, i) => ({
      name: s.name,
      data: buildSeriesData(3 - i, 30, 60_000, 1 - i * 0.2),
      color: s.color,
    })),
  );

const LegendHighlightMessage = UiSchema.TaggedEnum({
  ...IslandMessages,
  HoveredSeries: { name: Schema.NullOr(Schema.String) },
});

// React keeps the instance in `chartRef`; one demo per page.
let highlightChart: echarts.ECharts | null = null;
const highlightData = legendSeriesData();

const LegendHighlight = Html.component({
  name: "LegendHighlightDemo",
  model: Schema.Struct({
    ...IslandFields,
    hoveredSeries: Schema.NullOr(Schema.String),
  }),
  message: LegendHighlightMessage,
}).make({
  init: () => ({
    hydrated: false,
    isDarkMode: initialIsDark(),
    markupDark: initialIsDark(),
    hoveredSeries: null,
  }),
  update: {
    Hydrated: ($) => $.evolve({ hydrated: true }),
    ChangedDarkMode: ($, args) => changedDarkMode($.model, args),
    HoveredSeries: ($, { name }) => $.evolve({ hoveredSeries: name }),
  },
  subscriptions: ({ model }) =>
    island(model, LegendHighlightMessage).subscriptions,
  view: (h, model) => {
    const { hydrated, isDarkMode, hoveredSeries } = model;
    return island(model, LegendHighlightMessage).root(
      LayerCard(h, {
        children: [
          LayerCard.Secondary(h, { children: "Read latency" }),
          LayerCard.Primary(h, {
            children: [
              h.div.class("mb-2 flex divide-x divide-kumo-line px-2").children(
                ...legendSeries(markupIsDark(model)).map((s) =>
                  ChartLegend.LargeItem(h, {
                    name: s.name,
                    color: s.color,
                    value: s.value,
                    unit: s.unit,
                    inactive:
                      hoveredSeries !== null && hoveredSeries !== s.name,
                    onPointerEnter: () => {
                      highlightChart?.dispatchAction({
                        type: "highlight",
                        seriesName: s.name,
                      });
                      return LegendHighlightMessage.HoveredSeries({
                        name: s.name,
                      });
                    },
                    onPointerLeave: () => {
                      highlightChart?.dispatchAction({
                        type: "downplay",
                        seriesName: s.name,
                      });
                      return LegendHighlightMessage.HoveredSeries({
                        name: null,
                      });
                    },
                    className: "not-first:pl-4",
                  }),
                ),
              ),
              TimeseriesSlot(h, hydrated, {
                onInstance: (chart) => {
                  highlightChart = chart;
                },
                xAxisName: "Time (UTC)",
                echarts: registered(),
                isDarkMode,
                data: highlightData(isDarkMode),
                height: 300,
              }),
            ],
          }),
        ],
      }),
    );
  },
});

/**
 * Timeseries chart with legend items that highlight the corresponding series on hover.
 * Hovering a legend item dispatches a highlight action to the chart and fades the other legend items.
 */
export const LegendHighlightDemo = <M>(h: Html.H<M>) => LegendHighlight(h, {});

const LegendOnClickMessage = UiSchema.TaggedEnum({
  ...IslandMessages,
  ClickedSeries: { name: Schema.String },
});

let onClickChart: echarts.ECharts | null = null;
const onClickData = legendSeriesData();

const LegendOnClick = Html.component({
  name: "LegendOnClickDemo",
  model: Schema.Struct({
    ...IslandFields,
    hiddenSeries: Schema.Record(Schema.String, Schema.Boolean),
  }),
  message: LegendOnClickMessage,
}).make({
  init: () => ({
    hydrated: false,
    isDarkMode: initialIsDark(),
    markupDark: initialIsDark(),
    hiddenSeries: {},
  }),
  update: {
    Hydrated: ($) => $.evolve({ hydrated: true }),
    // A theme switch re-inits the ECharts instance, resetting legend
    // selection to all-visible. Reset our state to match.
    ChangedDarkMode: ($, args) => ({
      ...changedDarkMode($.model, args),
      hiddenSeries: {},
    }),
    ClickedSeries: ($, { name }) =>
      $.evolve({ hiddenSeries: () => hiddenAfterClick($.model, name) }),
  },
  subscriptions: ({ model }) =>
    island(model, LegendOnClickMessage).subscriptions,
  view: (h, model) => {
    const { hydrated, isDarkMode, hiddenSeries } = model;
    return island(model, LegendOnClickMessage).root(
      LayerCard(h, {
        children: [
          LayerCard.Secondary(h, { children: "Read latency" }),
          LayerCard.Primary(h, {
            children: [
              h.div.class("mb-2 flex divide-x divide-kumo-line px-2").children(
                ...legendSeries(markupIsDark(model)).map((s) =>
                  ChartLegend.LargeItem(h, {
                    name: s.name,
                    color: s.color,
                    value: s.value,
                    unit: s.unit,
                    inactive: hiddenSeries[s.name] ?? false,
                    onClick: () => {
                      // Click isolates a series: show only the clicked one and
                      // hide the rest via the (hidden) ECharts legend. Clicking
                      // the already-isolated series restores all.
                      if (!onClickChart) return undefined;
                      const next = nextHidden(isDarkMode, hiddenSeries, s.name);
                      for (const [name, hide] of Object.entries(next))
                        onClickChart.dispatchAction({
                          type: hide ? "legendUnSelect" : "legendSelect",
                          name,
                        });
                      return LegendOnClickMessage.ClickedSeries({
                        name: s.name,
                      });
                    },
                    className: "not-first:pl-4",
                  }),
                ),
              ),
              TimeseriesSlot(h, hydrated, {
                onInstance: (chart) => {
                  onClickChart = chart;
                },
                xAxisName: "Time (UTC)",
                echarts: registered(),
                isDarkMode,
                data: onClickData(isDarkMode),
                height: 300,
                enableLegendSelection: true,
              }),
            ],
          }),
        ],
      }),
    );
  },
});

const nextHidden = (
  isDarkMode: boolean,
  prev: Readonly<Record<string, boolean>>,
  name: string,
) => {
  const series = legendSeries(isDarkMode);
  // Already isolated to this series? (only it visible, everything else hidden)
  const isIsolated = series.every((s) =>
    s.name === name ? !prev[s.name] : prev[s.name],
  );
  const next: Record<string, boolean> = {};
  for (const s of series) next[s.name] = isIsolated ? false : s.name !== name;
  return next;
};

const hiddenAfterClick = (
  model: {
    readonly isDarkMode: boolean;
    readonly hiddenSeries: Readonly<Record<string, boolean>>;
  },
  name: string,
) => nextHidden(model.isDarkMode, model.hiddenSeries, name);

/**
 * Timeseries chart where the legend isolates a series on click. Clicking a
 * `ChartLegend` item shows only that series and hides the rest; clicking the
 * already-isolated series restores all. Visibility is driven through a hidden
 * ECharts legend via the `legendSelect` / `legendUnSelect` actions.
 */
export const LegendOnClickDemo = <M>(h: Html.H<M>) => LegendOnClick(h, {});

const customTooltipOptions: KumoChartOption = {
  tooltip: {
    trigger: "item",
    dangerousHtmlFormatter: (params: any) => {
      // IMPORTANT: Always escape ALL dynamic values using encodeHTML
      // from echarts/format before including in HTML.
      const safeName = echarts.format.encodeHTML(params.name);
      const safeValue = echarts.format.encodeHTML(String(params.value));
      const safePercent = echarts.format.encodeHTML(
        String(Math.round(params.percent)),
      );

      return `
            <div style="padding: 8px;">
              <div style="font-weight: 600; margin-bottom: 4px;">${safeName}</div>
              <div>Value: <strong>${safeValue}</strong></div>
              <div style="font-size: 12px; opacity: 0.7; margin-top: 4px;">
                ${safePercent}% of total
              </div>
            </div>
          `;
    },
  },
  series: [
    {
      type: "pie",
      data: [
        { value: 101, name: "Series A" },
        { value: 202, name: "Series B" },
        // Malicious series name to demonstrate XSS protection via encodeHTML.
        { value: 150, name: "<img src=x onerror=alert('XSS')>" },
        { value: 303, name: "Series C" },
        { value: 404, name: "Series D" },
      ],
    },
  ],
};

/**
 * Custom chart with HTML tooltip using dangerousHtmlFormatter.
 * USE WITH CAUTION: Only use dangerousHtmlFormatter for trusted HTML content.
 */
export const CustomTooltipChartDemo = islandDemo(
  "CustomTooltipChartDemo",
  (h, { hydrated, isDarkMode }) =>
    ChartSlot(h, hydrated, {
      echarts: registered(),
      options: customTooltipOptions,
      height: 400,
      isDarkMode,
    }),
);

const followCursorData = perMode((isDarkMode) => [
  {
    name: "P99",
    data: buildSeriesData(0, 50, 60_000, 1),
    color: ChartPalette.semantic("Attention", isDarkMode),
  },
  {
    name: "P50",
    data: buildSeriesData(1, 50, 60_000, 0.4),
    color: ChartPalette.semantic("Neutral", isDarkMode),
  },
]);

const FOLLOW_CURSOR_OPTIONS = [
  { label: "Both axes", value: "both" },
  { label: "X-axis only", value: "x" },
] as const;

const FollowCursor = Schema.Literals(["both", "x"]);

const TooltipFollowCursorMessage = UiSchema.TaggedEnum({
  ...IslandMessages,
  SelectedFollowCursor: { value: FollowCursor },
});

const TooltipFollowCursor = Html.component({
  name: "TooltipFollowCursorDemo",
  model: Schema.Struct({ ...IslandFields, selected: FollowCursor }),
  message: TooltipFollowCursorMessage,
}).make({
  init: () => ({
    hydrated: false,
    isDarkMode: initialIsDark(),
    selected: "both" as const,
  }),
  update: {
    Hydrated: ($) => $.evolve({ hydrated: true }),
    ChangedDarkMode: ($, { isDarkMode }) => $.evolve({ isDarkMode }),
    SelectedFollowCursor: ($, { value }) => $.evolve({ selected: value }),
  },
  subscriptions: ({ model }) =>
    island(model, TooltipFollowCursorMessage).subscriptions,
  view: (h, model) => {
    const { hydrated, isDarkMode, selected } = model;
    // React's useMemo runs before Select renders: draw the series' random
    // noise first, in the same order.
    const data = followCursorData(isDarkMode);
    return island(model, TooltipFollowCursorMessage).root(
      h.div.class("flex w-full flex-col gap-4").children(
        Select(h, {
          key: "follow-cursor",
          label: "Tooltip follow cursor",
          value: selected,
          onValueChange: (v: "both" | "x" | null) =>
            v
              ? TooltipFollowCursorMessage.SelectedFollowCursor({ value: v })
              : undefined,
          renderValue: (v: "both" | "x") =>
            FOLLOW_CURSOR_OPTIONS.find((opt) => opt.value === v)?.label ?? "",
          children: (select) =>
            FOLLOW_CURSOR_OPTIONS.map((opt) =>
              Select.Option(h, select, {
                value: opt.value,
                children: opt.label,
              }),
            ),
        }),
        TimeseriesSlot(h, hydrated, {
          echarts: registered(),
          isDarkMode,
          data,
          xAxisName: "Time (UTC)",
          yAxisName: "Latency (ms)",
          tooltipFollowCursor: selected,
        }),
      ),
    );
  },
});

/**
 * Interactive demo showing the `tooltipFollowCursor` prop. Use the dropdown to
 * switch between cursor-tracking modes and see how the tooltip behaves.
 */
export const TooltipFollowCursorDemo = <M>(h: Html.H<M>) =>
  TooltipFollowCursor(h, {});

/** Reports the element it's mounted on, like a React callback ref. */
const ElementRef = Mount.makeStream("ElementRef", {}, (node: HTMLElement) =>
  Stream.make(node),
);

const TooltipBoundaryMessage = UiSchema.TaggedEnum({
  ...IslandMessages,
  MountedBoundary: { boundary: Schema.Any },
});

const boundaryData = twoSeries(50);

const TooltipBoundary = Html.component({
  name: "TooltipBoundaryDemo",
  model: Schema.Struct({ ...IslandFields, boundary: Schema.Any }),
  message: TooltipBoundaryMessage,
}).make({
  init: () => ({
    hydrated: false,
    isDarkMode: initialIsDark(),
    boundary: null,
  }),
  update: {
    Hydrated: ($) => $.evolve({ hydrated: true }),
    ChangedDarkMode: ($, { isDarkMode }) => $.evolve({ isDarkMode }),
    MountedBoundary: ($, { boundary }) => $.evolve({ boundary }),
  },
  subscriptions: ({ model }) =>
    island(model, TooltipBoundaryMessage).subscriptions,
  view: (h, { hydrated, isDarkMode, boundary }) => {
    const root = h.div
      .class("w-full overflow-auto rounded-lg border border-kumo-line")
      .style({ height: "300px" });
    return (
      hydrated
        ? root.onMount(
            ElementRef().pipe(
              Mount.map((node) =>
                TooltipBoundaryMessage.MountedBoundary({ boundary: node }),
              ),
            ),
          )
        : root.onMount(onScreen(TooltipBoundaryMessage.Hydrated()))
    ).children(
      TimeseriesSlot(h, hydrated, {
        echarts: registered(),
        isDarkMode,
        data: boundaryData(isDarkMode),
        xAxisName: "Time (UTC)",
        yAxisName: "Count",
        height: 280,
        tooltipBoundary: (boundary as Element | null) ?? undefined,
      }),
    );
  },
});

/**
 * Demo showing the `tooltipBoundary` prop. The chart is inside a small
 * scrollable container — the tooltip is constrained to stay within it
 * instead of overflowing into the surrounding page.
 */
export const TooltipBoundaryDemo = <M>(h: Html.H<M>) => TooltipBoundary(h, {});

function buildSeriesData(
  seed = 0,
  points = 50,
  stepMs = 60_000,
  timeScale = 1,
): [number, number][] {
  const end = Date.now();
  const start = end - (points - 1) * stepMs;

  return Array.from({ length: points }, (_, i) => {
    const ts = start + i * stepMs;
    const trend = i * 0.15;
    const noise = (Math.random() - 0.5) * 8;
    const value = Math.round((30 + seed * 15 + trend + noise) * 100) / 100;
    return [ts, value * timeScale];
  });
}
