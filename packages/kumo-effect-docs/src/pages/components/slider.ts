// Port of kumo-docs-astro/src/pages/components/slider.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  SliderBasicDemo,
  SliderControlledDemo,
  SliderDisabledDemo,
  SliderFormatDemo,
  SliderRangeDemo,
  SliderSizesDemo,
  SliderStepDemo,
} from "../../demos/SliderDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

export default definePage({
  slug: "slider",
  title: "Slider",
  description:
    "An input for picking a number, or a range between two numbers, by dragging a thumb along a track.",
  sourceFile: "components/slider",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("SliderRangeDemo"),
          children: [SliderRangeDemo(h, "hero")],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Slider } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Slider } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Slider } from "@cloudflare/kumo";

export default function Example() {
  return <Slider label="Volume" defaultValue={40} />;
}`,
          ),
        ),
        h.p.children(
          h.code("Slider"),
          " is built on ",
          h.a
            .attr("href", "https://base-ui.com/react/components/slider")
            .children("Base UI’s Slider"),
          ...inline(
            h,
            ". Props such as `value`, `defaultValue`, `min`, `max`, `step`, `format`, and `onValueChange` are passed through to it.",
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic Slider"),
        d.p(
          "A single thumb, with the value in a badge below it and the minimum and maximum at either end.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SliderBasicDemo"),
          children: [SliderBasicDemo(h)],
        }),

        d.h3("Range"),
        d.p(
          "Pass an array to `value` or `defaultValue` to render one thumb per value. Use `getAriaLabel` to give each thumb its own accessible name.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SliderRangeDemo"),
          key: "SliderRangeDemo-2",
          children: [SliderRangeDemo(h)],
        }),

        d.h3("Custom Range and Step"),
        d.p("Set `min`, `max`, and `step` to constrain the values."),
        ComponentExample(h, {
          code: effectDemoCode("SliderStepDemo"),
          children: [SliderStepDemo(h)],
        }),

        d.h3("Formatted Values"),
        d.p(
          "`format` takes `Intl.NumberFormat` options and applies to the badges, the range labels, and the value announced to assistive technology.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SliderFormatDemo"),
          children: [SliderFormatDemo(h)],
        }),

        d.h3("Sizes"),
        d.p('Use `size="sm"` for dense layouts.'),
        ComponentExample(h, {
          code: effectDemoCode("SliderSizesDemo"),
          children: [SliderSizesDemo(h)],
        }),

        d.h3("Controlled"),
        d.p("Pass `value` and `onValueChange` to control the slider."),
        ComponentExample(h, {
          code: effectDemoCode("SliderControlledDemo"),
          children: [SliderControlledDemo(h)],
        }),

        d.h3("Disabled"),
        ComponentExample(h, {
          code: effectDemoCode("SliderDisabledDemo"),
          children: [SliderDisabledDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Accessibility"),
        h.ul.children(
          h.li.children(
            "Each thumb is a native range input, so arrow keys, ",
            h.kbd("Page Up"),
            "/",
            h.kbd("Page Down"),
            ", and ",
            h.kbd("Home"),
            "/",
            h.kbd("End"),
            " work by default.",
          ),
          h.li.children(
            ...inline(
              h,
              "`label` names the slider and its thumb. Without a visible label, pass `getAriaLabel`.",
            ),
          ),
          h.li(
            "The value badges and range labels are hidden from assistive technology, because each thumb already announces its formatted value.",
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Slider", effect: effectProps("Slider") }),
      ]),
    ];
  },
});
