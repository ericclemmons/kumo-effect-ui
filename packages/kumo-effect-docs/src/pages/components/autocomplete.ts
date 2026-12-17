// Port of kumo-docs-astro/src/pages/components/autocomplete.mdx.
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
import { demoCode, highlight } from "../../lib/highlight.ts";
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
          code: demoCode("AutocompleteDemo"),
          children: [AutocompleteDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: highlight(
            "tsx",
            `import { Autocomplete } from "@cloudflare/kumo";`,
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: highlight(
            "tsx",
            `import { Autocomplete } from "@cloudflare/kumo/components/autocomplete";`,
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
        ...d.jsxP("Pass `value` and `onValueChange` for controlled usage."),
        ComponentExample(h, {
          code: demoCode("AutocompleteControlledDemo"),
          children: [AutocompleteControlledDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("With Field"),
        ...d.jsxP(
          "Add `label`, `description`, and `required` to enable the built-in Field wrapper.",
        ),
        ComponentExample(h, {
          code: demoCode("AutocompleteWithFieldDemo"),
          children: [AutocompleteWithFieldDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Error State"),
        ...d.jsxP("Display validation errors with the `error` prop."),
        ComponentExample(h, {
          code: demoCode("AutocompleteErrorDemo"),
          children: [AutocompleteErrorDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Grouped"),
        ...d.jsxP(
          "Group items into categories using `Autocomplete.Group` and `Autocomplete.GroupLabel`.",
        ),
        ComponentExample(h, {
          code: demoCode("AutocompleteGroupedDemo"),
          children: [AutocompleteGroupedDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Sizes"),
        ...d.jsxP(
          "The `size` prop on `Autocomplete.InputGroup` supports four variants matching the\nInput component: `xs`, `sm`, `base` (default), and `lg`.",
        ),
        ComponentExample(h, {
          code: demoCode("AutocompleteSizesDemo"),
          children: [AutocompleteSizesDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Filtering"),
        ...d.jsxP(
          "Filtering is case- and accent-insensitive by default, powered by\n`Intl.Collator` under the hood. For string items, no custom `filter` is\nneeded.",
        ),
        ...d.jsxP(
          "When filtering on a property of object items, use\n`Autocomplete.useFilter()` to preserve the built-in accent-insensitive\nmatching:",
        ),
        d.code(
          highlight(
            "tsx",
            `function LanguagePicker() {
  const { contains } = Autocomplete.useFilter();

  const filter = useCallback(
    (item: Language, query: string) => contains(item.label, query),
    [contains],
  );

  return (
    <Autocomplete items={languages} filter={filter}>
      {/* ... */}
    </Autocomplete>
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
            `<Autocomplete items={results} filter={null}>
  ...
</Autocomplete>`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Autocomplete"),
        d.p("Root component. Wraps all sub-components and manages state."),
        PropsTable(h, { component: "Autocomplete" }),
        d.h3("Autocomplete.InputGroup"),
        ...d.jsxP(
          "Self-contained input wrapper that renders the text input, clear button, and\ndropdown trigger together.",
        ),
        PropsTable(h, { component: "Autocomplete.InputGroup" }),
        d.h3("Autocomplete.Content"),
        d.p("Dropdown popup container. Wraps Portal, Positioner, and Popup."),
        PropsTable(h, { component: "Autocomplete.Content" }),
        d.h3("Autocomplete.Item"),
        d.p("Individual suggestion item in the list."),
        PropsTable(h, { component: "Autocomplete.Item" }),
        d.h3("Additional Sub-components"),
        h.ul
          .class("list-disc list-inside space-y-1")
          .children(
            ...[
              "`Autocomplete.List` — scrollable list container with render prop",
              "`Autocomplete.Group` — groups items under a heading",
              "`Autocomplete.GroupLabel` — heading label for a group",
              "`Autocomplete.Collection` — item container within a group",
              "`Autocomplete.Separator` — horizontal divider between items",
            ].map((item) => h.li.children(...inline(h, item))),
          ),
      ]),
    ];
  },
});
