// Port of kumo-docs-astro/src/pages/components/autocomplete.mdx, with its
// code, props and API prose rewritten for Effect UI (EFFECT_DOCS.md).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  AutocompleteControlledDemo,
  AutocompleteDemo,
  AutocompleteErrorDemo,
  AutocompleteGroupedDemo,
  AutocompleteSizesDemo,
  AutocompleteWithFieldDemo,
} from "../../demos/AutocompleteDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

export default definePage({
  slug: "autocomplete",
  title: "Autocomplete",
  description:
    "A free-form text input with an optional filtered suggestion list. Unlike Combobox, the value is not constrained to the items list.",
  sourceFile: "components/autocomplete",
  baseUIComponent: "autocomplete",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("AutocompleteDemo"),
          children: [AutocompleteDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// pnpm add @ericclemmons/kumo-effect-ui effect
import { Autocomplete } from "@ericclemmons/kumo-effect-ui";`,
            ),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components. Import
// the parts type with it to type a helper that draws parts of an autocomplete.
import { Autocomplete, type AutocompleteParts } from "@ericclemmons/kumo-effect-ui";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("When to use"),
        ...d.jsxP(
          "Use `Autocomplete` when the input value can be free-form text and suggestions\nare optional hints. Use `Combobox` instead when the selected value must come\nfrom the predefined list.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("Controlled"),
        ...d.effectJsxP(
          "Keep the value in your component's model and pass it as `value`. `onValueChange` returns a message, and `update` stores the new value.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("AutocompleteControlledDemo"),
          children: [AutocompleteControlledDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("With Field"),
        ...d.jsxP(
          "Add `label`, `description`, and `required` to enable the built-in Field wrapper.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("AutocompleteWithFieldDemo"),
          children: [AutocompleteWithFieldDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Error State"),
        ...d.jsxP("Display validation errors with the `error` prop."),
        ComponentExample(h, {
          code: effectDemoCode("AutocompleteErrorDemo"),
          children: [AutocompleteErrorDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Grouped"),
        ...d.effectJsxP(
          "Pass groups `{ value, items }` as `items`. `Autocomplete.List` calls its function with each group: draw `Autocomplete.Group`, `Autocomplete.GroupLabel`, and `Autocomplete.Collection` for the group's items.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("AutocompleteGroupedDemo"),
          children: [AutocompleteGroupedDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Sizes"),
        ...d.jsxP(
          "The `size` prop on `Autocomplete.InputGroup` supports four variants matching the\nInput component: `xs`, `sm`, `base` (default), and `lg`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("AutocompleteSizesDemo"),
          children: [AutocompleteSizesDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Filtering"),
        ...d.jsxP(
          "Filtering is case- and accent-insensitive by default, powered by\n`Intl.Collator` under the hood. For string items, no custom `filter` is\nneeded.",
        ),
        ...d.effectJsxP(
          "Object items match on their `label` (or `value` when there's no label). Keep any other fields: `Autocomplete.List` hands your function the original item.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `type Language = { value: string; label: string; emoji: string };

Autocomplete(h, {
  items: languages,
  children: (autocomplete) => [
    Autocomplete.InputGroup(h, autocomplete, { placeholder: "Search a language…" }),
    Autocomplete.Content(h, autocomplete, {
      children: Autocomplete.List(h, autocomplete, {
        children: (item: Language) =>
          Autocomplete.Item(h, autocomplete, {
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
          "Custom `filter` functions, `Autocomplete.useFilter()` and `filter={null}` aren't ported. For results from a server, keep the query and the results in your model; the results are matched against the query again.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `Autocomplete(h, {
  items: model.results,
  value: model.query,
  onValueChange: (query) => Message.Searched({ query }),
  children: (autocomplete) => [/* ... */],
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Autocomplete"),
        d.effectP(
          "Root view, `Autocomplete(h, props)`. `children` is a function of the autocomplete's parts; every sub-component takes them as its second argument.",
        ),
        PropsTable(h, {
          component: "Autocomplete",
          effect: effectProps("Autocomplete"),
        }),
        d.h3("Autocomplete.InputGroup"),
        ...d.effectJsxP("The text input, with the Input component's sizes."),
        PropsTable(h, {
          component: "Autocomplete.InputGroup",
          effect: effectProps("Autocomplete.InputGroup"),
        }),
        d.h3("Autocomplete.Content"),
        d.effectP(
          "Dropdown popup, drawn in the top layer and placed with `side`, `align`, and the offsets.",
        ),
        PropsTable(h, {
          component: "Autocomplete.Content",
          effect: effectProps("Autocomplete.Content"),
        }),
        d.h3("Autocomplete.Item"),
        d.effectP(
          "One suggestion. `value` is the item it stands for, as `Autocomplete.List` passed it.",
        ),
        PropsTable(h, {
          component: "Autocomplete.Item",
          effect: effectProps("Autocomplete.Item"),
        }),
        d.h3("Additional Sub-components"),
        effectOnly(
          h.ul
            .class("list-disc list-inside space-y-1")
            .children(
              ...[
                "`Autocomplete.List(h, autocomplete, { children: (item) => … })` — scrollable list; its function draws one item or group",
                "`Autocomplete.Group(h, autocomplete, { children })` — a group, drawn from `List`'s function",
                "`Autocomplete.GroupLabel(h, autocomplete, { children })` — heading label for a group",
                "`Autocomplete.Collection(h, autocomplete, { children: (item) => … })` — the group's matching items",
                "`Autocomplete.Separator(h, autocomplete)` — horizontal divider between items",
                "`Autocomplete.Empty(h, autocomplete, { children })` — drawn while no item matches",
              ].map((item) => h.li.children(...inline(h, item))),
            ),
        ),
      ]),
    ];
  },
});
