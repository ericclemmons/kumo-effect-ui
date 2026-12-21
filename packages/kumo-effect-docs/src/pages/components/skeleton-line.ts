// Port of kumo-docs-astro/src/pages/components/skeleton-line.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  SkeletonLineBlockHeightDemo,
  SkeletonLineCardDemo,
  SkeletonLineDemo,
  SkeletonLineHeightDemo,
  SkeletonLineSketchCardDemo,
  SkeletonLineSketchDemo,
  SkeletonLineWidthDemo,
} from "../../demos/SkeletonLineDemo.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "skeleton-line",
  title: "Skeleton Line",
  description: "A skeleton loading placeholder for text content.",
  sourceFile: "primitives/skeleton-line",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("SkeletonLineDemo"),
          children: [SkeletonLineDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { SkeletonLine } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Custom Widths"),
        h.p.attrs({ class: "mb-4" }),
        h.p.children(
          "Control the randomized width range for more natural-looking skeletons.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("SkeletonLineWidthDemo"),
          children: [SkeletonLineWidthDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Custom Height"),
        h.p.attrs({ class: "mb-4" }),
        h.p.children(
          "Override the default height using Tailwind utility classes via",
          " ",
          "\n",
          h.code.children("className"),
          ". The default height is ",
          h.code.children("0.5rem"),
          ".",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("SkeletonLineHeightDemo"),
          children: [SkeletonLineHeightDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Block Height"),
        h.p.attrs({ class: "mb-4" }),
        h.p.children(
          "Use ",
          h.code.children("blockHeight"),
          " to set the height of a container that\nvertically centers the skeleton line. Useful when replacing text of a known\nline height. Accepts a number (treated as ",
          h.code.children("px"),
          ") or any CSS string\nvalue.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("SkeletonLineBlockHeightDemo"),
          children: [SkeletonLineBlockHeightDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Sketch Variant"),
        h.p.attrs({ class: "mb-4" }),
        h.p.children(
          "Set ",
          h.code.children("variant=“sketch”"),
          " for a wireframe-style placeholder: a\nrounded fill with the same sliding shimmer, a 1px outline, and lighter\nconstruction strokes that overshoot each corner by 4px. Leave 4px of room\naround the line so a parent with ",
          h.code.children("overflow: hidden"),
          " doesn’t clip\nthe strokes. The shimmer stops when reduced motion is preferred.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("SkeletonLineSketchDemo"),
          children: [SkeletonLineSketchDemo(h)],
        }),
        h.p.attrs({ class: "mt-6 mb-4" }),
        h.p.children(
          "Give it a height and fixed width through ",
          h.code.children("className"),
          " to stand in\nfor buttons, icons and badges alongside text lines.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("SkeletonLineSketchCardDemo"),
          children: [SkeletonLineSketchCardDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Card Loading State"),
        h.p.attrs({ class: "mb-4" }),
        h.p.children(
          "Use skeleton lines to create loading states for cards and content areas.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("SkeletonLineCardDemo"),
          children: [SkeletonLineCardDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        effectOnly(
          PropsTable(h, {
            documentedProps: {
              variant: { type: '"default" | "sketch"', default: '"default"' },
              minWidth: { type: "number", default: "30" },
              maxWidth: { type: "number", default: "100" },
              minDuration: { type: "number", default: "1.3" },
              maxDuration: { type: "number", default: "1.7" },
              minDelay: { type: "number", default: "0" },
              maxDelay: { type: "number", default: "0.5" },
              blockHeight: { type: "string | number" },
              className: { type: "string" },
            },
          }),
        ),
      ]),
    ];
  },
});
