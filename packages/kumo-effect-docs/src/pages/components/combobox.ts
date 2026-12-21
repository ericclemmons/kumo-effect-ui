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
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          highlight(
            "tsx",
            `import { useState } from "react";
import { Combobox } from "@cloudflare/kumo";

const fruits = ["Apple", "Banana", "Cherry", "Date", "Elderberry"];

export default function Example() {
  const [value, setValue] = useState<string | null>(null);

  return (
    <Combobox value={value} onValueChange={setValue} items={fruits}>
      <Combobox.TriggerInput placeholder="Select a fruit" />
      <Combobox.Content>
        <Combobox.Empty />
        <Combobox.List>
          {(item) => (
            <Combobox.Item key={item} value={item}>
              {item}
            </Combobox.Item>
          )}
        </Combobox.List>
      </Combobox.Content>
    </Combobox>
  );
}`,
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
        ...d.jsxP(
          "Derive stable values and labels from application objects with\n`Combobox.createItems()`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ComboboxCreateItemsDemo"),
          children: [ComboboxCreateItemsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Custom Trigger"),
        ...d.jsxP(
          "Use `Combobox.Trigger` with a `render` prop to replace\nthe default input-like trigger with your own element. Pair with\n`Combobox.Value` to display the selected value. Useful for account\nswitchers, sidebar navigation, or anywhere the default chrome doesn’t fit.",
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
        ...d.jsxP(
          "When filtering on a property of object items, use `Combobox.useFilter()` to\npreserve the built-in accent-insensitive matching:",
        ),
        d.code(
          highlight(
            "tsx",
            `function LanguagePicker() {
  const { contains } = Combobox.useFilter();

  const filter = useCallback(
    (item: Language, query: string) => contains(item.label, query),
    [contains],
  );

  return (
    <Combobox items={languages} filter={filter}>
      {/* ... */}
    </Combobox>
  );
}`,
          ),
        ),
        ...d.jsxP(
          "To disable filtering entirely (e.g. when results come from a server), pass\n`filter={null}`:",
        ),
        d.code(
          highlight(
            "tsx",
            `<Combobox items={results} filter={null}>
  ...
</Combobox>`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Object Item Collections"),
        ...d.jsxP(
          "Use `Combobox.createItems()` when items are application objects rather than\nprimitive values. It derives stable selection values and labels while keeping\nthe source object available to the list renderer.",
        ),
        d.code(
          highlight(
            "tsx",
            `import { useState } from "react";
import { Combobox } from "@cloudflare/kumo";

type Fruit = { id: string; label: string };

const fruits = Combobox.createItems<Fruit>(
  [
    { id: "apple", label: "Apple" },
    { id: "banana", label: "Banana" },
  ],
  {
    getValue: (fruit) => fruit.id,
    getLabel: (fruit) => fruit.label,
  },
);

function FruitPicker() {
  const [value, setValue] = useState<Fruit | null>(null);

  return (
    <Combobox items={fruits} value={value} onValueChange={setValue}>
      <Combobox.TriggerInput placeholder="Select a fruit" />
      <Combobox.Content>
        <Combobox.List>
          {(fruit) => (
            <Combobox.Item key={fruit.id} value={fruit}>
              {fruit.label}
            </Combobox.Item>
          )}
        </Combobox.List>
      </Combobox.Content>
    </Combobox>
  );
}`,
          ),
        ),
        ...d.jsxP(
          "Create static collections at module scope. For data that changes at runtime,\nmemoize `Combobox.createItems()` with the source data as its dependency.",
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
          highlight(
            "tsx",
            `// Shorter dropdown (200px)
<Combobox.Content className="max-h-[200px]">

// Taller dropdown (500px)
<Combobox.Content className="max-h-[500px]">

// Use Tailwind presets
<Combobox.Content className="max-h-64">  // 256px
<Combobox.Content className="max-h-96">  // 384px (same as default)`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Combobox"),
        d.p("Root component for the searchable select."),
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
        h.ul
          .class("list-disc list-inside space-y-1")
          .children(
            ...[
              "`Combobox.TriggerInput` - Single-select input trigger",
              "`Combobox.TriggerValue` - Button trigger showing selected value",
              "`Combobox.TriggerMultipleWithInput` - Multi-select with chips",
              "`Combobox.Input` - Search input inside dropdown",
              "`Combobox.List` - List container with render prop",
              "`Combobox.Group` - Group container for categorized items",
              "`Combobox.GroupLabel` - Header label for a group",
              "`Combobox.Collection` - Items container within a group",
              "`Combobox.Chip` - Selected item chip",
              "`Combobox.Empty` - Empty state message",
              "`Combobox.createItems` - Collection helper for object items",
            ].map((item) => h.li.children(...inline(h, item))),
          ),
      ]),
    ];
  },
});
