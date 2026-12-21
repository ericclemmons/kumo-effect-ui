// Port of kumo-docs-astro/src/pages/components/radio.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  RadioAppearanceComparisonDemo,
  RadioBasicDemo,
  RadioCardControlStartDemo,
  RadioCardDemo,
  RadioCardHorizontalDemo,
  RadioControlPositionDemo,
  RadioDefaultDemo,
  RadioDescriptionDemo,
  RadioDisabledDemo,
  RadioErrorDemo,
  RadioHorizontalDemo,
  RadioLegendCustomDemo,
  RadioLegendSrOnlyDemo,
  RadioRichLabelDemo,
  RadioSegmentedDemo,
  RadioSegmentedDisabledDemo,
  RadioSegmentedLegendDemo,
  RadioSegmentedLongLabelsDemo,
  RadioTypedValueDemo,
} from "../../demos/RadioDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "radio",
  title: "Radio",
  description:
    "A control that allows the user to select one option from a set. Always used within a Radio.Group.",
  sourceFile: "components/radio",
  baseUIComponent: "radio-group",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("RadioBasicDemo"),
          children: [RadioBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Radio } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Radio } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Radio } from "@cloudflare/kumo";

export default function Example() {
  return (
    <Radio.Group legend="Choose an option" defaultValue="a">
      <Radio.Item label="Option A" value="a" />
      <Radio.Item label="Option B" value="b" />
    </Radio.Group>
  );
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),

        d.h3("Default (Vertical)"),
        ...d.jsxP(
          "Radio groups display vertically by default. Each radio has a label displayed\nto its right.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioDefaultDemo"),
          children: [RadioDefaultDemo(h)],
        }),

        d.h3("Horizontal"),
        ...d.jsxP(
          'Use `orientation="horizontal"` for inline layouts. Items wrap when there isn’t\nenough space.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioHorizontalDemo"),
          children: [RadioHorizontalDemo(h)],
        }),

        d.h3("Segmented"),
        ...d.jsxP(
          'Use `appearance="segmented"` for inline, compact options. Items do not wrap,\nso architect accordingly.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioSegmentedDemo"),
          vrSection: "radio-segmented",
          vrTitle: "Radio segmented",
          children: [RadioSegmentedDemo(h)],
        }),
        d.h4("Should this be segmented?"),
        d.p(
          "Use the segmented appearance only when the group is small, labels are short,\nand the control fits on one line. Use the default appearance for longer labels,\ndescriptive choices, large option sets, or narrow layouts.",
        ),
        h.p.children(
          "Use the ",
          h.a.attr("href", "/components/tabs").children("Tabs"),
          " component when selection changes which content\npanel is displayed.",
        ),

        d.h3("Default and segmented"),
        ...d.jsxP(
          "The appearance changes presentation only. Both examples represent the same\nmutually exclusive values.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioAppearanceComparisonDemo"),
          vrSection: "radio-appearance-comparison",
          vrTitle: "Radio default and segmented",
          children: [RadioAppearanceComparisonDemo(h)],
        }),

        d.h3("Disabled segmented controls"),
        ...d.jsxP(
          "Segmented groups support disabling the whole group or an individual option.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioSegmentedDisabledDemo"),
          vrSection: "radio-segmented-disabled",
          vrTitle: "Radio segmented disabled",
          children: [RadioSegmentedDisabledDemo(h)],
        }),

        d.h3("Segmented with a custom legend"),
        ...d.jsxP(
          "`Radio.Legend` remains outside the segmented surface and provides the group’s\naccessible name.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioSegmentedLegendDemo"),
          vrSection: "radio-segmented-legend",
          vrTitle: "Radio segmented custom legend",
          children: [RadioSegmentedLegendDemo(h)],
        }),

        d.h3("Long labels and narrow layouts"),
        ...d.jsxP(
          "Segmented controls keep their intrinsic width and do not wrap, shrink, or\ntruncate their items. Choose the default appearance when translated labels or\na narrow container prevent the group from fitting on one line.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioSegmentedLongLabelsDemo"),
          vrSection: "radio-segmented-long-labels",
          vrTitle: "Radio segmented long labels",
          children: [RadioSegmentedLongLabelsDemo(h)],
        }),

        d.h3("With Description"),
        d.p(
          "Add helper text below the radio items using the `description` prop.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioDescriptionDemo"),
          children: [RadioDescriptionDemo(h)],
        }),

        d.h3("Control Position"),
        d.p(
          'Use `controlPosition="end"` to place labels before radio buttons.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioControlPositionDemo"),
          children: [RadioControlPositionDemo(h)],
        }),

        d.h3("Radio Card"),
        ...d.jsxP(
          'Use `appearance="card"` on the group to display each option as a selectable\nrow of a single card, separated by dividers. Combine with the `description`\nprop on each item for richer content.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioCardDemo"),
          children: [RadioCardDemo(h)],
        }),

        d.h3("Radio Card (Control on the Left)"),
        ...d.jsxP(
          'Use `controlPosition="start"` on a card radio group to place the radio control\non the left of the label and description.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioCardControlStartDemo"),
          children: [RadioCardControlStartDemo(h)],
        }),

        d.h3("Rich Label Content"),
        ...d.jsxP(
          "The `label` prop on `Radio.Item` accepts React nodes, so you can embed icons,\nbadges, or other markup alongside the text.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioRichLabelDemo"),
          children: [RadioRichLabelDemo(h)],
        }),

        d.h3("Radio Card (Horizontal)"),
        ...d.jsxP(
          'Combine `appearance="card"` with `orientation="horizontal"` to lay the options\nout in two columns within the same card.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioCardHorizontalDemo"),
          children: [RadioCardHorizontalDemo(h)],
        }),

        d.h3("With Error"),
        d.p(
          "Show validation errors at the group level using the `error` prop.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioErrorDemo"),
          children: [RadioErrorDemo(h)],
        }),

        d.h3("Disabled"),
        d.p("Disable the entire group or individual items."),
        ComponentExample(h, {
          code: effectDemoCode("RadioDisabledDemo"),
          children: [RadioDisabledDemo(h)],
        }),

        d.h3("Visually Hidden Legend"),
        ...d.jsxP(
          'Use `Radio.Legend` with `className="sr-only"` to keep the legend accessible to\nscreen readers while hiding it visually. This is useful when the radio group\nis already labeled by a parent `Field` or heading, and showing the legend\nwould create a redundant label.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioLegendSrOnlyDemo"),
          children: [RadioLegendSrOnlyDemo(h)],
        }),

        d.h3("Custom Legend Styling"),
        ...d.jsxP(
          "`Radio.Legend` accepts `className` for full control over legend presentation.\nUse it instead of the `legend` string prop when you need custom typography,\ncolors, or layout.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("RadioLegendCustomDemo"),
          children: [RadioLegendCustomDemo(h)],
        }),

        d.h3("Typed Values"),
        ...d.jsxP(
          "`Radio.Group` and `Radio.Item` support generic types. Pass a type parameter\n(e.g. `<number>` or an enum) to constrain the type of `value` on both sub-components,\nand `defaultValue` and `onValueChange` on `Radio.Group`. Defaults to `string`\nwhen omitted.",
        ),
        ComponentExample(h, {
          vrSection: "radio-typed-value",
          vrTitle: "Radio Typed Value",
          code: highlight(
            "tsx",
            `enum ThemeType {
  dark = "dark",
  light = "light",
  system = "system",
}

export function RadioTypedValueDemo() {
  const [pageSize, setPageSize] = useState<number>(10);
  const [theme, setTheme] = useState<ThemeType>(ThemeType.system);
  return (
    <div className="grid grid-cols-2 gap-6">
      <Radio.Group<number>
        legend="Items per page"
        value={pageSize}
        onValueChange={setPageSize}
      >
        <Radio.Item<number> label="10" value={10} />
        <Radio.Item<number> label="25" value={25} />
        <Radio.Item<number> label="50" value={50} />
      </Radio.Group>
      <Radio.Group<ThemeType>
        legend="Theme"
        value={theme}
        onValueChange={setTheme}
      >
        <Radio.Item<ThemeType> label="Light" value={ThemeType.light} />
        <Radio.Item<ThemeType> label="Dark" value={ThemeType.dark} />
        <Radio.Item<ThemeType> label="System" value={ThemeType.system} />
      </Radio.Group>
    </div>
  );
}`,
          ),
          children: [RadioTypedValueDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Radio.Group"),
        d.p(
          "Container for radio buttons with legend, description, and error support.",
        ),
        PropsTable(h, {
          component: "Radio.Group",
          effect: effectProps("Radio.Group"),
        }),

        d.h3("Radio.Legend"),
        ...d.jsxP(
          'Composable legend sub-component for Radio.Group. Accepts `className` for full\nstyling control (e.g. `className="sr-only"` to visually hide). Use instead of\nthe `legend` string prop when you need custom legend styling.',
        ),
        PropsTable(h, {
          component: "Radio.Legend",
          effect: effectProps("Radio.Legend"),
        }),

        d.h3("Radio.Item"),
        d.p("Individual radio button within Radio.Group."),
        PropsTable(h, {
          component: "Radio.Item",
          effect: effectProps("Radio.Item"),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Accessibility"),
        h.div
          .class("space-y-4 text-sm")
          .children(
            h.div.children(
              d.h3("Semantic HTML"),
              ...d.jsxP(
                "Radio.Group uses semantic `<fieldset>` and `<legend>` elements for proper grouping and screen reader announcement.",
              ),
            ),
            h.div.children(
              d.h3("Keyboard Navigation"),
              h.p,
              h.p.children(
                h.kbd
                  .class("rounded bg-kumo-control px-1.5 py-0.5")
                  .children("Arrow Up/Down"),
                " or ",
                h.kbd
                  .class("rounded bg-kumo-control px-1.5 py-0.5")
                  .children("Arrow Left/Right"),
                " moves between options. ",
                h.kbd
                  .class("rounded bg-kumo-control px-1.5 py-0.5")
                  .children("Space"),
                " selects the focused option. ",
                h.kbd
                  .class("rounded bg-kumo-control px-1.5 py-0.5")
                  .children("Tab"),
                " moves focus to and from the radio group.",
              ),
              h.p,
            ),
            h.div.children(
              d.h3("Screen Readers"),
              ...d.jsxP(
                "Each radio is announced with its label and selection state. The group legend provides context for all options.",
              ),
            ),
          ),
      ]),
    ];
  },
});
