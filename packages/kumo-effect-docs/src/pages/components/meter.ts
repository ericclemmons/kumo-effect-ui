// Port of kumo-docs-astro/src/pages/components/meter.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  MeterBasicDemo,
  MeterCustomValueDemo,
  MeterFullDemo,
  MeterHiddenValueDemo,
  MeterLowDemo,
} from "../../demos/MeterDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "meter",
  title: "Meter",
  description:
    "A progress/percentage meter component for displaying numeric values within a known range.",
  sourceFile: "components/meter",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("MeterBasicDemo"),
          children: [MeterBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Meter } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Meter } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Meter } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Meter(h, { label: "Storage used", value: 65 });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic Meter"),
        h.p.children(
          "The default meter displays a label and percentage value.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("MeterBasicDemo"),
          key: "MeterBasicDemo-2",
          children: [MeterBasicDemo(h)],
        }),
        d.h3("Custom Value Display"),
        h.p.children(
          "Use ",
          h.code("customValue"),
          " to show a custom string instead of the percentage.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("MeterCustomValueDemo"),
          children: [MeterCustomValueDemo(h)],
        }),
        d.h3("Hidden Value"),
        effectOnly(
          h.p.children(
            "Set ",
            h.code("showValue: false"),
            " to hide the value display.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("MeterHiddenValueDemo"),
          children: [MeterHiddenValueDemo(h)],
        }),
        d.h3("Full Meter"),
        h.p.children("A meter at 100% capacity."),
        ComponentExample(h, {
          code: effectDemoCode("MeterFullDemo"),
          children: [MeterFullDemo(h)],
        }),
        d.h3("Low Value"),
        h.p.children("A meter with a low value."),
        ComponentExample(h, {
          code: effectDemoCode("MeterLowDemo"),
          children: [MeterLowDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Meter", effect: effectProps("Meter") }),
      ]),
    ];
  },
});
