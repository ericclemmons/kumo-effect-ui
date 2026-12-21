// Port of kumo-docs-astro/src/pages/components/combobox.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ComboboxCreateItemsDemo,
  ComboboxCustomTriggerDemo,
  ComboboxDemo,
  ComboboxDisabledDemo,
  ComboboxDisabledItemsDemo,
  ComboboxErrorDemo,
  ComboboxGroupedDemo,
  ComboboxMultipleDemo,
  ComboboxSearchableInsideDemo,
  ComboboxSearchableSelectDemo,
  ComboboxSizesDemo,
  ComboboxSizesSearchableInsideDemo,
  ComboboxWithFieldDemo,
} from "../../demos/ComboboxDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

export default definePage({
  slug: "combobox",
  title: "Combobox",
  description:
    "A searchable select component that allows users to filter and select from a list of options.",
  sourceFile: "components/combobox",
  baseUIComponent: "combobox",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("ComboboxDemo"),
          children: [ComboboxDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Combobox } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Combobox } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Combobox } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const fruits = ["Apple", "Banana", "Cherry", "Date", "Elderberry"];

const Message = UiSchema.TaggedEnum({
  Changed: { value: Schema.NullOr(Schema.String) },
});

export const Example = Html.component({
  name: "Example",
  props: Schema.Struct({}),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ value: null }),
  update: ($, message) =>
    Message.match(message, {
      Changed: ({ value }) => $.set({ value }),
    }),
  view: (h, { value }) =>
    Combobox(h, {
      items: fruits,
      value,
      onValueChange: (value) => Message.Changed({ value }),
      children: (combobox) => [
        Combobox.TriggerInput(h, combobox, { placeholder: "Select a fruit" }),
        Combobox.Content(h, combobox, {
          children: [
            Combobox.Empty(h, combobox),
            Combobox.List(h, combobox, {
              children: (item: string) =>
                Combobox.Item(h, combobox, { value: item, children: item }),
            }),
          ],
        }),
      ],
    }),
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Sizes"),
        ...d.jsxP(
          "The Combobox supports four size variants that match the Input component: `xs`,\n`sm`, `base` (default), and `lg`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxSizesDemo"),
          children: [ComboboxSizesDemo(h)],
        }),
        ...d.jsxP(
          "Size also applies to `TriggerValue` (searchable inside variant):",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxSizesSearchableInsideDemo"),
          children: [ComboboxSizesSearchableInsideDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Searchable Item (Inside)"),
        ...d.jsxP(
          "A searchable select component inside popup that allows users to filter and\nselect.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxSearchableInsideDemo"),
          children: [ComboboxSearchableInsideDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Searchable Select with Placeholder"),
        ...d.jsxP(
          "Use `TriggerValue` with a `placeholder` prop to create a searchable Select-style field.\nThe placeholder is displayed until a value is selected.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxSearchableSelectDemo"),
          children: [ComboboxSearchableSelectDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Object Item Collections"),
        ...d.effectJsxP(
          "Pass objects with a `value` and a `label` as `items`. `Combobox.createItems()` isn't ported.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxCreateItemsDemo"),
          children: [ComboboxCreateItemsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Custom Trigger"),
        ...d.effectJsxP(
          "Pass a view such as `Button(h, { … })` as `Combobox.Trigger`'s `render` to replace\nthe default input-like trigger. Put `Combobox.Value` in its children to display the\nselected value; its `children` function draws the selected item. Useful for account\nswitchers, sidebar navigation, or anywhere the default chrome doesn’t fit.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxCustomTriggerDemo"),
          children: [ComboboxCustomTriggerDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Grouped"),
        d.p(
          "Group items into categories using the Group and GroupLabel components.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxGroupedDemo"),
          children: [ComboboxGroupedDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Multiple"),
        d.p("Allow users to select multiple options from the list."),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxMultipleDemo"),
          children: [ComboboxMultipleDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("With Field"),
        d.p("Add label and description using the built-in Field wrapper."),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxWithFieldDemo"),
          children: [ComboboxWithFieldDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Disabled"),
        d.p(
          "Pass the `disabled` prop to prevent interaction. Works with both `TriggerInput` and `TriggerValue`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxDisabledDemo"),
          children: [ComboboxDisabledDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Disabled Items"),
        d.p(
          "Pass the `disabled` prop to an individual `Combobox.Item` to make it non-selectable. Disabled rows are rendered with a muted style and skipped during keyboard navigation selection.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxDisabledItemsDemo"),
          children: [ComboboxDisabledItemsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Error State"),
        d.p("Display validation errors with the error prop."),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxErrorDemo"),
          children: [ComboboxErrorDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Filtering"),
        ...d.jsxP(
          "Filtering is case- and accent-insensitive by default, powered by\n`Intl.Collator` under the hood. For string items, no custom `filter` is\nneeded.",
        ),
        ...d.effectJsxP(
          "Object items match on their `label` (or `value` when there's no label). Keep any other fields: `Combobox.List` hands your function the original item.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `type Language = { value: string; label: string; emoji: string };

Combobox(h, {
  items: languages,
  children: (combobox) => [
    Combobox.TriggerInput(h, combobox, { placeholder: "Select a language" }),
    Combobox.Content(h, combobox, {
      children: Combobox.List(h, combobox, {
        children: (item: Language) =>
          Combobox.Item(h, combobox, {
            value: item,
            children: \`\${item.emoji} \${item.label}\`,
          }),
      }),
    }),
  ],
});`,
            ),
          ),
        ),
        ...d.effectJsxP(
          "Custom `filter` functions, `Combobox.useFilter()` and `filter={null}` aren't ported. For results from a server, keep the query and the results in your model; the results are matched against the query again.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `Combobox(h, {
  items: model.results,
  onInputValueChange: (query) => Message.Searched({ query }),
  children: (combobox) => [/* ... */],
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Object Item Collections"),
        ...d.effectJsxP(
          "`Combobox.createItems()` isn't ported. Give object items a `value` and a `label`\ninstead: the combobox selects by `value`, shows `label`, and hands the source\nobject to the list's function and to `onValueChange`.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Combobox } from "@kumo-effect/kumo";

type Fruit = { value: string; label: string };

const fruits: Fruit[] = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
];

// In a component's view, with \`value: Fruit | null\` in its model:
Combobox(h, {
  items: fruits,
  value: model.value,
  onValueChange: (value: Fruit | null) => Message.Changed({ value }),
  children: (combobox) => [
    Combobox.TriggerInput(h, combobox, { placeholder: "Select a fruit" }),
    Combobox.Content(h, combobox, {
      children: Combobox.List(h, combobox, {
        children: (fruit: Fruit) =>
          Combobox.Item(h, combobox, { value: fruit, children: fruit.label }),
      }),
    }),
  ],
});`,
            ),
          ),
        ),
        ...d.effectJsxP(
          "Keep static item lists at module scope. Items that change at runtime belong\nin your model; pass them as `items` on each view.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("Customizing Dropdown Height"),
        ...d.jsxP(
          "By default, `Combobox.Content` has a max height of `24rem` (384px) or the\navailable viewport space, whichever is smaller. The dropdown scrolls\nautomatically when content exceeds this height.",
        ),
        d.p(
          "To customize the max height, pass a className to `Combobox.Content`:",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Shorter dropdown (200px)
Combobox.Content(h, combobox, { className: "max-h-[200px]", children })

// Taller dropdown (500px)
Combobox.Content(h, combobox, { className: "max-h-[500px]", children })

// Use Tailwind presets
Combobox.Content(h, combobox, { className: "max-h-64", children }) // 256px
Combobox.Content(h, combobox, { className: "max-h-96", children }) // 384px (same as default)`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Combobox"),
        d.effectP(
          "Root view, `Combobox(h, props)`. `children` is a function of the combobox's parts; every sub-component takes them as its second argument.",
        ),
        PropsTable(h, {
          component: "Combobox",
          effect: effectProps("Combobox"),
        }),
        d.h3("Combobox.Content"),
        d.p("Dropdown container for the list."),
        PropsTable(h, {
          component: "Combobox.Content",
          effect: effectProps("Combobox.Content"),
        }),
        d.h3("Combobox.Item"),
        d.p("Individual selectable option."),
        PropsTable(h, {
          component: "Combobox.Item",
          effect: effectProps("Combobox.Item"),
        }),
        d.h3("Additional Sub-components"),
        effectOnly(
          h.ul
            .class("list-disc list-inside space-y-1")
            .children(
              ...[
                "`Combobox.TriggerInput(h, combobox, props)` - Single-select input trigger",
                "`Combobox.TriggerValue(h, combobox, props)` - Button trigger showing selected value",
                "`Combobox.TriggerMultipleWithInput(h, combobox, { renderItem })` - Multi-select with chips",
                "`Combobox.Trigger(h, combobox, { render })` - Custom trigger, with `Combobox.Value`",
                "`Combobox.Input(h, combobox, props)` - Search input inside dropdown",
                "`Combobox.List(h, combobox, { children: (item) => … })` - List; its function draws one item or group",
                "`Combobox.Group(h, combobox, { children })` - Group container for categorized items",
                "`Combobox.GroupLabel(h, combobox, { children })` - Header label for a group",
                "`Combobox.Collection(h, combobox, { children: (item) => … })` - The group's matching items",
                "`Combobox.Chip(h, combobox, { children })` - Selected item chip",
                "`Combobox.Empty(h, combobox, { children })` - Empty state message",
              ].map((item) => h.li.children(...inline(h, item))),
            ),
        ),
      ]),
    ];
  },
});
