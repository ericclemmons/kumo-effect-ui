// Port of kumo-docs-astro/src/pages/charts/custom.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import {
  CustomTooltipChartDemo,
  PieChartDemo,
} from "../../demos/Chart/ChartDemo.ts";
import { effectDemoCode } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "custom",
  title: "Custom Chart",
  description: "Example charts using the Chart component.",
  sourceFile: "components/chart",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        d.h2("Custom Chart"),
        ComponentExample(h, {
          code: effectDemoCode("PieChartDemo"),
          children: [PieChartDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Custom Tooltip with HTML"),
        d.p(
          "For tooltips that require custom HTML formatting, use the `dangerousHtmlFormatter` property instead of the standard `formatter`. This makes the security implications more explicit.",
        ),
        d.p(
          "When using `dangerousHtmlFormatter`, it is **strongly recommended** to sanitize any user-provided content using `echarts.format.encodeHTML` to prevent XSS vulnerabilities.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CustomTooltipChartDemo"),
          children: [CustomTooltipChartDemo(h)],
        }),
      ]),
    ];
  },
});
