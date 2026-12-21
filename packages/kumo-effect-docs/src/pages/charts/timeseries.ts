// Port of kumo-docs-astro/src/pages/charts/timeseries.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import {
  BarChartDemo,
  BasicLineChartDemo,
  ChartExampleDemo,
  CustomAxisLabelFormatDemo,
  GradientLineChartDemo,
  IncompleteDataChartDemo,
  IntegerYAxisChartDemo,
  LegendHighlightDemo,
  LegendOnClickDemo,
  LoadingBarChartDemo,
  LoadingChartDemo,
  ReferenceMarkersChartDemo,
  ThresholdsChartDemo,
  TimeRangeSelectionChartDemo,
  TooltipBoundaryDemo,
  TooltipFollowCursorDemo,
} from "../../demos/Chart/ChartDemo.ts";
import { effectDemoCode } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "timeseries",
  title: "Timeseries Chart",
  description: "A specialized chart for displaying time-based data.",
  sourceFile: "components/chart",
  content: (d) => {
    const { h } = d;
    return [
      ...d.jsxP(
        "The timeseries chart is a specialized chart for displaying time-based data.\nEach data point is a tuple of `[timestamp_in_ms, value]`.",
      ),
      ComponentSection(h, [
        d.h2("Basic Line Chart"),
        d.p("A simple line chart displaying multiple data series over time."),
        ComponentExample(h, {
          code: effectDemoCode("BasicLineChartDemo"),
          children: [BasicLineChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Discrete Count Data"),
        ...d.effectJsxP(
          "Set `yAxisMinInterval: 1` for discrete values such as request\ncounts. This prevents fractional y-axis tick marks while leaving the default\naxis behavior unchanged for rates and other continuous values.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("IntegerYAxisChartDemo"),
          children: [IntegerYAxisChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Reference Markers"),
        ...d.jsxP(
          "Use the `markers` prop to render vertical reference lines at specific\ntimestamps, such as deployments, releases, or configuration changes. Markers\ncan include short labels, descriptions for tooltips, colors, and line styles.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ReferenceMarkersChartDemo"),
          children: [ReferenceMarkersChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Thresholds"),
        ...d.jsxP(
          "Use the `thresholds` prop to render horizontal reference lines on the\nvalue axis, such as memory limits or quota boundaries. Thresholds include a\nvalue and color, with an optional label.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ThresholdsChartDemo"),
          children: [ThresholdsChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Custom Timestamp and Value Formats"),
        ...d.jsxP(
          "Use `xAxisTickFormat` to customize x-axis labels and\n`tooltipTimestampFormat` to customize timestamps in standard and\nmarker tooltips. Both receive the raw timestamp in milliseconds, so the same\nuser-selected time zone can be applied consistently. Tooltip timestamps use\nthe browser’s locale and time zone when no formatter is provided.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CustomAxisLabelFormatDemo"),
          children: [CustomAxisLabelFormatDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Gradient Fill"),
        ...d.jsxP(
          "Set `gradient` to `true` to render a vertical gradient\nfill beneath each line series. The fill fades from the series color at the top\nto transparent at the bottom, giving the chart a polished area-chart look\nwithout losing the clarity of individual lines.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("GradientLineChartDemo"),
          children: [GradientLineChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Incomplete Data"),
        ...d.jsxP(
          "Use the `incomplete` prop to indicate regions where data may be\nincomplete or still being collected.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("IncompleteDataChartDemo"),
          children: [IncompleteDataChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Time Range Selection"),
        ...d.effectJsxP(
          "Enable time range selection by providing `onTimeRangeChange`, which\nreturns a message with the selected `from` and `to`. Users can click and drag\non the chart to select a time range.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TimeRangeSelectionChartDemo"),
          children: [TimeRangeSelectionChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Tooltip footer"),
        ...d.jsxP(
          "Use the `tooltipFooter` prop to add brief supporting text below\nthe values in standard series tooltips. It works with every timeseries chart\nconfiguration, including line, bar, gradient, threshold, and custom-axis\ncharts.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ChartExampleDemo"),
          children: [ChartExampleDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Tooltip Cursor Tracking"),
        ...d.jsxP(
          "Use the `tooltipFollowCursor` prop to control which axis the tooltip\ntracks the cursor on. The default is `“both”`, which follows the\ncursor freely. Set it to `“x”` for a Recharts-style axis-locked\ntooltip that only moves horizontally.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TooltipFollowCursorDemo"),
          children: [TooltipFollowCursorDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Tooltip Boundary"),
        ...d.jsxP(
          "Use the `tooltipBoundary` prop to constrain the tooltip to a\nspecific container element. By default the tooltip avoids overflowing any\nclipping ancestor (scroll containers, viewports). Pass a DOM element to\nrestrict it further — useful when the chart lives inside a card or panel\nand the tooltip shouldn’t escape it.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TooltipBoundaryDemo"),
          children: [TooltipBoundaryDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Bar Chart"),
        ...d.effectJsxP(
          "Set `type: “bar”` to render series as stacked bars instead of lines.\nAll other props — axes, tooltips, colors — work identically.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("BarChartDemo"),
          children: [BarChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Legend Highlight"),
        ...d.effectJsxP(
          "Hovering a legend item highlights the corresponding series on the chart and\nfades the others. Use `onPointerEnter` and \n`onPointerLeave` on `ChartLegend` items together with \n`dispatchAction` on the ECharts instance that `onInstance` passes you.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LegendHighlightDemo"),
          children: [LegendHighlightDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Legend Click"),
        ...d.jsxP(
          "Clicking a `ChartLegend` item isolates that series, showing only\nit and hiding the rest. Clicking the already-isolated series restores them\nall.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LegendOnClickDemo"),
          children: [LegendOnClickDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Loading State"),
        ...d.jsxP(
          "Set `loading` to `true` to show a skeleton that matches\nthe chart’s `type` while data loads.",
        ),
        d.h3("Line"),
        ComponentExample(h, {
          code: effectDemoCode("LoadingChartDemo"),
          children: [LoadingChartDemo(h)],
        }),
        d.h3("Bar"),
        ComponentExample(h, {
          code: effectDemoCode("LoadingBarChartDemo"),
          children: [LoadingBarChartDemo(h)],
        }),
      ]),
    ];
  },
});
