// Port of kumo-docs-astro/src/pages/components/switch.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  SwitchBasicDemo,
  SwitchCustomIdDemo,
  SwitchDisabledDemo,
  SwitchGroupDemo,
  SwitchLegendCustomDemo,
  SwitchLegendSrOnlyDemo,
  SwitchNeutralDemo,
  SwitchNeutralStatesDemo,
  SwitchOffDemo,
  SwitchOnDemo,
  SwitchSizesDemo,
  SwitchVariantsDemo,
} from "../../demos/SwitchDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "switch",
  title: "Switch",
  description: "A two-state button that can be either on or off.",
  sourceFile: "components/switch",
  baseUIComponent: "switch",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("SwitchBasicDemo"),
          children: [SwitchBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Switch } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Switch } from "@kumo-effect/kumo";`,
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
              `import { Switch } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
  Changed: { checked: Schema.Boolean },
});

export const Example = Html.component({
  name: "Example",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ checked: false }),
  update: ($, message) =>
    Message.match(message, {
      Changed: ({ checked }) => $.evolve({ checked }),
    }),
  view: (h, { checked }) =>
    Switch(h, {
      checked,
      onCheckedChange: (checked) => Message.Changed({ checked }),
    }),
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Off State"),
        ComponentExample(h, {
          code: effectDemoCode("SwitchOffDemo"),
          children: [SwitchOffDemo(h)],
        }),

        d.h3("On State"),
        ComponentExample(h, {
          code: effectDemoCode("SwitchOnDemo"),
          children: [SwitchOnDemo(h)],
        }),

        d.h3("Disabled"),
        ComponentExample(h, {
          code: effectDemoCode("SwitchDisabledDemo"),
          children: [SwitchDisabledDemo(h)],
        }),

        d.h3("Variants"),
        ...d.jsxP(
          "The Switch supports two variants: `default` (blue when on) and `neutral`\n(monochrome). Both use a squircle shape.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SwitchVariantsDemo"),
          children: [SwitchVariantsDemo(h)],
        }),

        d.h3("Neutral Variant"),
        ...d.jsxP(
          "The neutral variant uses monochrome colors and a squircle shape, ideal for\nsubtle, less prominent toggles.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SwitchNeutralDemo"),
          children: [SwitchNeutralDemo(h)],
        }),

        d.h3("Neutral States"),
        ComponentExample(h, {
          code: effectDemoCode("SwitchNeutralStatesDemo"),
          children: [SwitchNeutralStatesDemo(h)],
        }),

        d.h3("Sizes"),
        d.p("Three sizes available: `sm`, `base` (default), and `lg`."),
        ComponentExample(h, {
          code: effectDemoCode("SwitchSizesDemo"),
          children: [SwitchSizesDemo(h)],
        }),

        d.h3("Custom ID"),
        ...d.effectJsxP(
          "When a custom `id` is provided, clicking the label still toggles the switch.\nThe label’s `for` attribute points at the `id` you pass.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SwitchCustomIdDemo"),
          children: [SwitchCustomIdDemo(h)],
        }),

        d.h3("Switch Group"),
        ...d.jsxP(
          "Group related switches with `Switch.Group`. Provides a shared legend,\ndescription, and error message for the group.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SwitchGroupDemo"),
          children: [SwitchGroupDemo(h)],
        }),

        d.h3("Visually Hidden Legend"),
        ...d.jsxP(
          'Use `Switch.Legend` with `className="sr-only"` to keep the legend accessible\nto screen readers while hiding it visually. This is useful when the group is\nalready labeled by a parent `Field` or heading, and showing the legend would\ncreate a redundant label.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("SwitchLegendSrOnlyDemo"),
          children: [SwitchLegendSrOnlyDemo(h)],
        }),

        d.h3("Custom Legend Styling"),
        ...d.jsxP(
          "`Switch.Legend` accepts `className` for full control over legend presentation.\nUse it instead of the `legend` string prop when you need custom typography,\ncolors, or layout.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SwitchLegendCustomDemo"),
          children: [SwitchLegendCustomDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Switch"),
        d.p("Individual switch toggle with built-in label."),
        PropsTable(h, { component: "Switch", effect: effectProps("Switch") }),

        d.h3("Switch.Group"),
        ...d.jsxP(
          "Container for multiple switches with legend, description, and error support.",
        ),
        PropsTable(h, {
          component: "Switch.Group",
          effect: effectProps("Switch.Group"),
        }),

        d.h3("Switch.Legend"),
        ...d.jsxP(
          'Composable legend sub-component for Switch.Group. Accepts `className` for full\nstyling control (e.g. `className="sr-only"` to visually hide). Use instead of\nthe `legend` string prop when you need custom legend styling.',
        ),
        PropsTable(h, {
          component: "Switch.Legend",
          effect: effectProps("Switch.Legend"),
        }),

        d.h3("Switch.Item"),
        d.p("Individual switch within Switch.Group."),
        PropsTable(h, {
          component: "Switch.Item",
          effect: effectProps("Switch.Item"),
        }),
      ]),
    ];
  },
});
