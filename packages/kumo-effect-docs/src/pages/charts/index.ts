// Port of kumo-docs-astro/src/pages/charts/index.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { ChartCard } from "../../demos/Chart/ChartCard.ts";
import {
  ChartExampleDemo,
  LegendCompactDemo,
  LegendDefaultDemo,
  PieChartPreviewDemo,
  TimeseriesChartPreviewDemo,
} from "../../demos/Chart/ChartDemo.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "index",
  title: "Charts",
  description: "Charts built on ECharts.",
  sourceFile: "components/chart",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        h.p.class("mb-4"),
        d.p(
          "Chart components are built on ECharts. Install it as a dependency:",
        ),
        h.p,
        d.code(highlight("bash", `npm install echarts`)),
        h.p.class("my-4"),
        d.p(
          "For optimal bundle size, import only the ECharts components you need. The\nexamples below show the minimum required imports for our use cases.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart } from "echarts/charts";
import {
  AriaComponent,
  AxisPointerComponent,
  BrushComponent,
  GridComponent,
  MarkLineComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  AxisPointerComponent,
  BrushComponent,
  GridComponent,
  MarkLineComponent,
  TooltipComponent,
  CanvasRenderer,
  AriaComponent,
]);

// Pass this \`echarts\` to each chart: Chart(h, { echarts, options }).`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Available Charts"),
        h.div.class("grid grid-cols-1 gap-4 sm:grid-cols-2").children(
          ChartCard(h, {
            title: "Timeseries Chart",
            description: "A specialized chart for displaying time-based data.",
            href: "/charts/timeseries",
            children: [TimeseriesChartPreviewDemo(h)],
          }),
          ChartCard(h, {
            title: "Custom Chart",
            description: "Examples like pie charts.",
            href: "/charts/custom",
            children: [PieChartPreviewDemo(h)],
          }),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Color System"),
        ChartCard(h, {
          title: "Color Palette",
          description: "Information about our color system.",
          href: "/charts/colors",
        }),
      ]),

      ComponentSection(h, [
        d.h2("Legend"),
        h.p.class("mb-6"),
        d.p(
          "Use `LegendItem` to display chart series information with color\nindicators.",
        ),
        h.p,
        d.h3("LargeItem"),
        ComponentExample(h, {
          code: effectDemoCode("LegendDefaultDemo"),
          children: [LegendDefaultDemo(h)],
        }),
        d.h3("SmallItem"),
        ComponentExample(h, {
          code: effectDemoCode("LegendCompactDemo"),
          children: [LegendCompactDemo(h)],
        }),
      ]),

      ChartExampleDemo(h),
    ];
  },
});
