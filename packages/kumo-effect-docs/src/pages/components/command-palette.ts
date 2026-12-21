// Port of kumo-docs-astro/src/pages/components/command-palette.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { KeyboardShortcuts } from "../../components/docs/KeyboardShortcuts.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  CommandPaletteBasicDemo,
  CommandPaletteLoadingDemo,
  CommandPaletteNoAutocompleteDemo,
  CommandPaletteResultItemDemo,
  CommandPaletteSimpleDemo,
} from "../../demos/CommandPaletteDemo.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "command-palette",
  title: "CommandPalette",
  description:
    "A composable command palette component for search and command dialogs.",
  sourceFile: "components/command-palette",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("CommandPaletteBasicDemo"),
          children: [CommandPaletteBasicDemo(h, {})],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { CommandPalette } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { CommandPalette } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        h.p,
        effectOnly(
          h.p.children(
            "CommandPalette is a compound component built on the kit’s Dialog and an inline\nAutocomplete. Its parts are functions of the palette’s parts. It provides accessible\nkeyboard navigation and customizable styling for command palette interfaces.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Button, CommandPalette } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

interface Item {
  id: string;
  title: string;
}

const items: Item[] = [
  { id: "1", title: "Create Project" },
  { id: "2", title: "Open Settings" },
];

const Message = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ChangedSearch: { search: Schema.String },
});

export const Example = Html.component({
  name: "Example",
  props: Schema.Struct({}),
  model: Schema.Struct({ open: Schema.Boolean, search: Schema.String }),
  message: Message,
}).make({
  init: () => ({ open: false, search: "" }),
  update: {
    ChangedOpen: ($, { open }) => $.evolve({ open }),
    ChangedSearch: ($, { search }) => $.evolve({ search }),
  },
  view: (h, { open, search }) =>
    h.div.children(
      Button(h, { onClick: Message.ChangedOpen({ open: true }), children: "Open" }),
      CommandPalette.Root(h, {
        open,
        onOpenChange: (open) => Message.ChangedOpen({ open }),
        items,
        value: search,
        onValueChange: (search) => Message.ChangedSearch({ search }),
        itemToStringValue: (item) => item.title,
        getSelectableItems: (items) => items,
        children: (palette) => [
          CommandPalette.Input(h, palette, { placeholder: "Search..." }),
          CommandPalette.List(h, {
            children: [
              CommandPalette.Results<any, Item>(h, palette, {
                children: (item) =>
                  CommandPalette.Item(h, palette, {
                    value: item,
                    onClick: Message.ChangedOpen({ open: false }),
                    children: item.title,
                  }),
              }),
              CommandPalette.Empty(h, palette, { children: "No results" }),
            ],
          }),
        ],
      }),
    ),
});`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Keyboard Navigation"),
        h.p.children("Built-in keyboard navigation is provided automatically:"),
        KeyboardShortcuts(h, {
          shortcuts: [
            { keys: ["↑", "↓"], description: "Move highlight between items" },
            { keys: ["Enter"], description: "Select highlighted item" },
            {
              keys: ["⌘/Ctrl", "Enter"],
              description: "Select with newTab: true",
            },
            { keys: ["Escape"], description: "Close the dialog" },
          ],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("With Grouped Items"),
        h.p.children("Group related commands together with labels."),
        ComponentExample(h, {
          code: effectDemoCode("CommandPaletteBasicDemo"),
          key: "CommandPaletteBasicDemo-2",
          children: [CommandPaletteBasicDemo(h, {})],
        }),
        d.h3("Simple Flat List"),
        h.p.children(
          "For simpler use cases, use a flat array of items without grouping.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CommandPaletteSimpleDemo"),
          children: [CommandPaletteSimpleDemo(h, {})],
        }),
        d.h3("Loading State"),
        h.p.children("Show a loading spinner while fetching results."),
        ComponentExample(h, {
          code: effectDemoCode("CommandPaletteLoadingDemo"),
          children: [CommandPaletteLoadingDemo(h, {})],
        }),
        d.h3("Disabling Browser Autocomplete"),
        h.p.children(
          "Pass standard HTML input attributes like ",
          h.code("autoComplete"),
          ", ",
          h.code("autoCorrect"),
          ", ",
          h.code("spellCheck"),
          ", and ",
          h.code("data-*"),
          " to suppress browser and password manager autocomplete overlays.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CommandPaletteNoAutocompleteDemo"),
          children: [CommandPaletteNoAutocompleteDemo(h, {})],
        }),
        d.h3("ResultItem with Breadcrumbs"),
        h.p,
        h.p.children(
          "Use ",
          h.code("ResultItem"),
          " for rich items with\nbreadcrumbs, icons, and optional text highlighting.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("CommandPaletteResultItemDemo"),
          children: [CommandPaletteResultItemDemo(h, {})],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Component Parts"),
        d.h3("CommandPalette.Root"),
        h.p,
        h.p.children(
          "The main wrapper that combines Dialog + Panel. Manages open state and\nAutocomplete functionality.",
        ),
        h.p,
        d.h3("CommandPalette.Dialog"),
        h.p,
        h.p.children(
          "Modal dialog wrapper. Use with Panel for swappable content (e.g., drill-down\nnavigation).",
        ),
        h.p,
        d.h3("CommandPalette.Panel"),
        h.p,
        h.p.children(
          "Autocomplete panel without dialog. Use inside Dialog for content that can swap\nwithout re-mounting.",
        ),
        h.p,
        d.h3("CommandPalette.Input"),
        h.p.children(
          "Search input field with auto-focus and keyboard handling.",
        ),
        d.h3("CommandPalette.List"),
        h.p.children("Scrollable container for results."),
        d.h3("CommandPalette.Results"),
        effectOnly(
          h.p.children(
            "Calls its function with each filtered group (or item, for a flat list).",
          ),
        ),
        d.h3("CommandPalette.Group"),
        h.p.children("Category grouping container."),
        d.h3("CommandPalette.GroupLabel"),
        h.p.children("Section header text within a group."),
        d.h3("CommandPalette.Items"),
        effectOnly(
          h.p.children("Calls its function with each item within a group."),
        ),
        d.h3("CommandPalette.Item"),
        h.p.children("Basic selectable item."),
        d.h3("CommandPalette.ResultItem"),
        h.p.children(
          "Rich item with breadcrumbs, icons, and text highlighting.",
        ),
        d.h3("CommandPalette.HighlightedText"),
        h.p.children(
          "Renders text with highlighted portions based on match indices.",
        ),
        d.h3("CommandPalette.Empty"),
        h.p.children("Empty state when no results match."),
        d.h3("CommandPalette.Loading"),
        h.p.children("Loading spinner state."),
        d.h3("CommandPalette.Footer"),
        h.p,
        h.p.children("Footer for keyboard hints or other content."),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("CommandPalette.Root Props"),
        effectOnly(
          PropsTable(h, {
            documentedProps: {
              open: {
                type: "boolean",
                description: "Whether the dialog is open.",
                required: true,
              },
              onOpenChange: {
                type: "(open: boolean) => M | undefined",
                description:
                  "Returns the message to send when the dialog requests a change to its open state.",
                required: true,
              },
              onBackdropClick: {
                type: "View.Handler<M, Html.PointerPayload>",
                description:
                  "Message sent when the backdrop is clicked. Without it, a backdrop click closes the dialog.",
              },
              items: {
                type: "ReadonlyArray<TGroup>",
                description:
                  "Items or groups (with an `items` array) to search.",
                required: true,
              },
              value: {
                type: "string",
                description: "Controlled search query.",
              },
              onValueChange: {
                type: "(value: string) => M | undefined",
                description:
                  "Returns the message to send when the search query changes.",
              },
              itemToStringValue: {
                type: "(item: TGroup) => string",
                description: "Returns the string representation of an item.",
              },
              filter: {
                type: "(item: TItem, query: string) => boolean",
                description:
                  "Returns whether an item matches the query. Defaults to showing every item.",
              },
              onItemHighlighted: {
                type: "(item: TItem | undefined, details: { reason: string; index: number }) => M | undefined",
                description:
                  "Returns the message to send when the highlighted item changes.",
              },
              onSelect: {
                type: "(item: TItem, options: { newTab: boolean }) => M | undefined",
                description:
                  "Returns the message to send when an item is selected with Cmd/Ctrl+Enter. Requires `getSelectableItems`.",
              },
              getSelectableItems: {
                type: "(items: ReadonlyArray<TGroup>) => ReadonlyArray<TItem>",
                description:
                  "Returns selectable items from the search results.",
              },
              children: {
                type: "(palette: CommandPaletteParts) => ReadonlyArray<View.Input<M, any>>",
                description:
                  "Command palette content, drawn with the palette’s parts.",
                required: true,
              },
            },
          }),
        ),
        d.h3("CommandPalette.ResultItem Props"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `interface CommandPaletteResultItemProps<M, T> {
  value: T;
  title: string;
  breadcrumbs?: ReadonlyArray<string>;
  titleHighlights?: ReadonlyArray<[number, number]>;
  breadcrumbHighlights?: ReadonlyArray<ReadonlyArray<[number, number]>>;
  description?: string;
  icon?: Children<M>;
  onClick?: View.Handler<M, Html.PointerPayload>; // a message
  showArrow?: boolean; // default: true
  external?: boolean; // shows external link icon
  nonInteractive?: boolean;
}`,
            ),
          ),
        ),
      ]),
    ];
  },
});
