// Port of kumo-docs-astro/src/pages/charts/colors.mdx.
import {
  CategoricalBarChartDemo,
  CategoricalColorsDemo,
  CategoricalCvdDemo,
  CategoricalDonutChartDemo,
  CategoricalLineChartDemo,
  ChartColorSystemsDemo,
  SemanticColorsDemo,
  SequentialColorsDemo,
  SequentialHeatmapDemo,
} from "../../demos/Chart/ColorDemo.ts";
import { definePage, inline } from "../../lib/page.ts";

const infoClass =
  "text-kumo-info bg-kumo-info-tint/50 rounded-lg py-1 px-4 ring ring-kumo-info";

export default definePage({
  slug: "colors",
  title: "Chart Colors",
  description:
    "Semantic and categorical color tokens for Cloudflare dashboard charts.",
  sourceFile: "components/chart/Color.ts",
  content: (d) => {
    const { h } = d;
    // A `<div>` wrapping `<p>` and Markdown paragraphs: MDX nests them in the
    // `<p>`, which the browser splits into an empty `<p>`, the paragraphs and
    // another empty `<p>`.
    const jsxDiv = (className: string, ...paragraphs: Array<string>) =>
      h.div.class(className).children(h.p, ...paragraphs.map(d.p), h.p);
    return [
      d.p(
        "Chart colors in Kumo are split into three systems — **semantic** tokens for data with inherent\npolarity, a **categorical** palette for nominal series and a **sequential** scale for density encoding. Using the right system for the data type is the most important color decision in a chart.",
      ),

      d.h2("Color systems"),
      jsxDiv(
        "mb-6",
        "Charts in the dashboard serve different jobs, so color is not “one-size-fits-all.”\nTo avoid misreading data, we use different color systems based on the data task.",
      ),
      ChartColorSystemsDemo(h),

      d.h2("Semantic tokens"),
      jsxDiv(
        "mb-6",
        "Semantic chart colors should be used when the data has inherent polarity, i.e. status, severity and health data. Semantic colors communicate to the user that this data needs their attention and an action might be required.",
        "Semantic chart colors are derived from our existing badge/status semantic tokens so meaning stays consistent across components and contexts. We intentionally adjust hue/chroma for charts to be less visually aggressive than badges to reduce visual fatigue and false urgency.",
      ),
      h.div
        .class("mb-6 flex flex-col gap-6")
        .children(SemanticColorsDemo(h), CategoricalBarChartDemo(h)),

      d.h2("Categorical palette"),
      jsxDiv(
        "mb-6",
        "Use the categorical palette when the data has no inherent polarity. The palette is ordered for maximum perceptual distance between adjacent slots to ensure it’s CVD friendly and the data is easily distinguishable.",
      ),
      h.div.class("mb-6").children(CategoricalColorsDemo(h)),
      h.div
        .class(`${infoClass} mb-12`)
        .children(
          d.p(
            "We reduced categorical tokens from 16 (8 hues × 2 lightness variants) to 5 because most charts intentionally surface only top categories at once (commonly 5). When a chart needs more than 5 series it should cycle those tokens with modulo (color = tokens[i % 5]) for consistent, predictable styling.",
          ),
        ),
      jsxDiv(
        "my-4",
        "Categorical colors are tested using a CVD simulator to ensure they remain distinguishable for users with color vision deficiency. Here’s an example of what the categorical colors might look like to someone with deuteranopia.",
      ),
      h.div
        .class("mb-6 flex flex-col gap-8")
        .children(
          CategoricalCvdDemo(h),
          CategoricalDonutChartDemo(h),
          CategoricalLineChartDemo(h),
          h.div
            .class(`${infoClass} mb-6`)
            .children(
              h.p.children(
                h.span
                  .class("font-semibold")
                  .children(
                    "Color alone should not be used to convey information.",
                  ),
                ...inline(
                  h,
                  " When implementing line charts, ensure that you’re using patterns (e.g. dashes/dots) on top of the color palette to differentiate between data points. Since dots and dashes appear lighter, we avoid pairing them with light colors since those lines can fade out.",
                ),
              ),
            ),
        ),

      d.h2("Sequential scale"),
      jsxDiv(
        "mb-6",
        "A 5-step single-hue scale for encoding **density** — use when a single metric varies in\nmagnitude across a set of values and color intensity should reinforce that magnitude.\nCommon uses: choropleth maps (traffic volume by country), heatmaps, and histogram fills.\nThe sequential scale is not appropriate for categorical series differentiation — use the\ncategorical palette for that.",
        "Darker steps encode higher values in light mode; lighter steps encode higher values in\ndark mode so the most prominent color always corresponds to the highest magnitude.",
      ),
      h.div
        .class("mb-6 flex flex-col gap-6")
        .children(SequentialColorsDemo(h), SequentialHeatmapDemo(h)),
    ];
  },
});
