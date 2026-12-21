// Port of kumo-docs-astro/src/pages/components/grid.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  GridAsymmetricDemo,
  GridDemo,
  GridGapDemo,
  GridMobileDividerDemo,
  GridVariantsDemo,
} from "../../demos/GridDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

const variants: ReadonlyArray<readonly [string, string]> = [
  ["`2up`", "1 column mobile, 2 columns medium+"],
  ["`side-by-side`", "Always 2 columns"],
  ["`2-1`", "66%/33% split on medium+"],
  ["`1-2`", "33%/66% split on medium+"],
  ["`1-3up`", "1 column mobile, 3 columns large+"],
  ["`3up`", "1 mobile, 2 medium, 3 large"],
  ["`4up`", "Progressive: 1 → 2 → 3 → 4 columns"],
  ["`6up`", "2 mobile, up to 6 on XL"],
  ["`1-2-4up`", "1 mobile, 2 medium, 4 large"],
];

export default definePage({
  slug: "grid",
  title: "Grid",
  description:
    "A responsive grid layout component for organizing content into columns.",
  sourceFile: "components/grid",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("GridDemo"),
          children: [GridDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Grid, GridItem } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Grid Variants"),
        ...d.jsxP(
          "The Grid component supports multiple column layouts that adapt responsively\nacross breakpoints.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("GridVariantsDemo"),
          children: [GridVariantsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Asymmetric Layouts"),
        d.p("Use asymmetric variants for sidebar/main content layouts."),
        ComponentExample(h, {
          code: effectDemoCode("GridAsymmetricDemo"),
          children: [GridAsymmetricDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Gap Sizes"),
        d.p("Control the spacing between grid items with the gap prop."),
        ComponentExample(h, {
          code: effectDemoCode("GridGapDemo"),
          children: [GridGapDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Mobile Dividers"),
        ...d.jsxP(
          "Add dividers between items on mobile with the mobileDivider prop (only works\nwith the 4up variant).",
        ),
        ComponentExample(h, {
          code: effectDemoCode("GridMobileDividerDemo"),
          children: [GridMobileDividerDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("All Variants"),
        d.p("Reference for all available grid variants:"),
        h.div
          .class("overflow-x-auto")
          .children(
            h.table
              .class("w-full text-left text-sm")
              .children(
                h.thead.children(
                  h.tr
                    .class("border-b border-kumo-hairline")
                    .children(
                      h.th.class("py-3 pr-4 font-medium").children("Variant"),
                      h.th
                        .class("py-3 pr-4 font-medium")
                        .children("Description"),
                    ),
                ),
                h.tbody.children(
                  ...variants.map(([variant, description]) =>
                    h.tr
                      .class("border-b border-kumo-hairline")
                      .children(
                        h.td.class("py-3 pr-4").children(...inline(h, variant)),
                        h.td.class("py-3 pr-4").children(description),
                      ),
                  ),
                ),
              ),
          ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Grid"),
        PropsTable(h, { component: "Grid", effect: effectProps("Grid") }),
        d.h3("GridItem"),
        ...d.effectJsxP(
          "GridItem is a wrapper view for grid children, `GridItem(h, { children })`. It\ntakes `className`, `id`, `style`, `aria-*` and `data-*` attributes, and any\nother attribute in `attrs`.",
        ),
      ]),
    ];
  },
});
