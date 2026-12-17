// Port of kumo-docs-astro/src/pages/components/command-palette.mdx.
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
import { demoCode, highlight } from "../../lib/highlight.ts";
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
          code: demoCode("CommandPaletteBasicDemo"),
          children: [CommandPaletteBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          highlight(
            "tsx",
            `import { CommandPalette } from "@cloudflare/kumo";`,
          ),
        ),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { CommandPalette } from "@cloudflare/kumo/components/command-palette";`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        ...d.jsxP(
          "CommandPalette is a compound component built on Base UI’s Autocomplete\nprimitive. It provides accessible keyboard navigation and customizable\nstyling for command palette interfaces.",
        ),
        d.code(
          highlight(
            "tsx",
            `import { useState } from "react";
import { CommandPalette } from "@cloudflare/kumo";

interface Item {
  id: string;
  title: string;
}

const items: Item[] = [
  { id: "1", title: "Create Project" },
  { id: "2", title: "Open Settings" },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <CommandPalette.Root
        open={open}
        onOpenChange={setOpen}
        items={items}
        value={search}
        onValueChange={setSearch}
        itemToStringValue={(item) => item.title}
        getSelectableItems={(items) => items}
      >
        <CommandPalette.Input placeholder="Search..." />
        <CommandPalette.List>
          <CommandPalette.Results>
            {(item) => (
              <CommandPalette.Item
                key={item.id}
                value={item}
                onClick={() => setOpen(false)}
              >
                {item.title}
              </CommandPalette.Item>
            )}
          </CommandPalette.Results>
          <CommandPalette.Empty>No results</CommandPalette.Empty>
        </CommandPalette.List>
      </CommandPalette.Root>
    </>
  );
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Keyboard Navigation"),
        d.p("Built-in keyboard navigation is provided automatically:"),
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
        d.p("Group related commands together with labels."),
        ComponentExample(h, {
          key: "CommandPaletteBasicDemo:grouped",
          code: demoCode("CommandPaletteBasicDemo"),
          children: [CommandPaletteBasicDemo(h)],
        }),
        d.h3("Simple Flat List"),
        d.p(
          "For simpler use cases, use a flat array of items without grouping.",
        ),
        ComponentExample(h, {
          code: demoCode("CommandPaletteSimpleDemo"),
          children: [CommandPaletteSimpleDemo(h)],
        }),
        d.h3("Loading State"),
        d.p("Show a loading spinner while fetching results."),
        ComponentExample(h, {
          code: demoCode("CommandPaletteLoadingDemo"),
          children: [CommandPaletteLoadingDemo(h)],
        }),
        d.h3("Disabling Browser Autocomplete"),
        d.p(
          "Pass standard HTML input attributes like `autoComplete`, `autoCorrect`, `spellCheck`, and `data-*` to suppress browser and password manager autocomplete overlays.",
        ),
        ComponentExample(h, {
          code: demoCode("CommandPaletteNoAutocompleteDemo"),
          children: [CommandPaletteNoAutocompleteDemo(h)],
        }),
        d.h3("ResultItem with Breadcrumbs"),
        ...d.jsxP(
          "Use `ResultItem` for rich items with\nbreadcrumbs, icons, and optional text highlighting.",
        ),
        ComponentExample(h, {
          code: demoCode("CommandPaletteResultItemDemo"),
          children: [CommandPaletteResultItemDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Component Parts"),
        d.h3("CommandPalette.Root"),
        ...d.jsxP(
          "The main wrapper that combines Dialog + Panel. Manages open state and\nAutocomplete functionality.",
        ),
        d.h3("CommandPalette.Dialog"),
        ...d.jsxP(
          "Modal dialog wrapper. Use with Panel for swappable content (e.g., drill-down\nnavigation).",
        ),
        d.h3("CommandPalette.Panel"),
        ...d.jsxP(
          "Autocomplete panel without dialog. Use inside Dialog for content that can swap\nwithout re-mounting.",
        ),
        d.h3("CommandPalette.Input"),
        d.p("Search input field with auto-focus and keyboard handling."),
        d.h3("CommandPalette.List"),
        d.p("Scrollable container for results."),
        d.h3("CommandPalette.Results"),
        d.p("Render prop iterator for items/groups."),
        d.h3("CommandPalette.Group"),
        d.p("Category grouping container."),
        d.h3("CommandPalette.GroupLabel"),
        d.p("Section header text within a group."),
        d.h3("CommandPalette.Items"),
        d.p("Render prop iterator for items within a group."),
        d.h3("CommandPalette.Item"),
        d.p("Basic selectable item."),
        d.h3("CommandPalette.ResultItem"),
        d.p("Rich item with breadcrumbs, icons, and text highlighting."),
        d.h3("CommandPalette.HighlightedText"),
        d.p("Renders text with highlighted portions based on match indices."),
        d.h3("CommandPalette.Empty"),
        d.p("Empty state when no results match."),
        d.h3("CommandPalette.Loading"),
        d.p("Loading spinner state."),
        d.h3("CommandPalette.Footer"),
        ...d.jsxP("Footer for keyboard hints or other content."),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("CommandPalette.Root Props"),
        PropsTable(h, {
          documentedProps: {
            open: {
              type: "boolean",
              description: "Whether the dialog is open.",
              required: true,
            },
            onOpenChange: {
              type: "(open: boolean) => void",
              description:
                "Called when the dialog requests a change to its open state.",
              required: true,
            },
            onBackdropClick: {
              type: "(e: React.MouseEvent) => void",
              description: "Called when the backdrop is clicked.",
            },
            items: {
              type: "TGroup[]",
              description: "Items or groups to search.",
              required: true,
            },
            value: { type: "string", description: "Controlled search query." },
            onValueChange: {
              type: "(value: string) => void",
              description: "Called when the search query changes.",
            },
            itemToStringValue: {
              type: "(item: TGroup) => string",
              description: "Returns the string representation of an item.",
            },
            filter: {
              type: "(item: TGroup, query: string) => boolean",
              description: "Returns whether an item matches the query.",
            },
            onItemHighlighted: {
              type: 'CommandPaletteRootProps<TGroup, TItem>["onItemHighlighted"]',
              description: "Called when the highlighted item changes.",
            },
            onSelect: {
              type: "(item: TItem, options: { newTab: boolean }) => void",
              description: "Called when an item is selected.",
            },
            getSelectableItems: {
              type: "(items: TGroup[]) => TItem[]",
              description: "Returns selectable items from the search results.",
            },
            children: {
              type: "ReactNode",
              description: "Command palette content.",
              required: true,
            },
          },
        }),
        d.h3("CommandPalette.ResultItem Props"),
        d.code(
          highlight(
            "tsx",
            `interface CommandPaletteResultItemProps<T> {
  value: T;
  title: string;
  breadcrumbs?: string[];
  titleHighlights?: [number, number][];
  breadcrumbHighlights?: [number, number][][];
  description?: string;
  icon?: React.ReactNode;
  onClick: (e: React.MouseEvent) => void;
  showArrow?: boolean; // default: true
  external?: boolean; // shows external link icon
  nonInteractive?: boolean;
}`,
          ),
        ),
      ]),
    ];
  },
});
