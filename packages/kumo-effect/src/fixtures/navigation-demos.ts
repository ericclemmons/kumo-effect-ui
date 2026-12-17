// Fixture-only views for the navigation group, with the same names and props
// as packages/kumo-effect-docs/reference/navigation-demos.ts.
import type { Html } from "effect/ui/html";
import {
  CommandPalette,
  type CommandPaletteParts,
} from "../components/command-palette/command-palette.ts";

interface PaletteItem {
  readonly id: string;
  readonly title: string;
  readonly breadcrumbs?: ReadonlyArray<string>;
  readonly titleHighlights?: ReadonlyArray<readonly [number, number]>;
  readonly description?: string;
  readonly external?: boolean;
  readonly disabled?: boolean;
}

interface PaletteGroup {
  readonly label: string;
  readonly items: ReadonlyArray<PaletteItem>;
}

export interface CommandPaletteDemoProps {
  readonly result?: boolean;
  readonly groups?: ReadonlyArray<PaletteGroup>;
  readonly flat?: ReadonlyArray<PaletteItem>;
  readonly value?: string;
  readonly loading?: boolean;
  readonly dialog?: boolean;
  readonly placeholder?: string;
}

/** A command palette panel (or open Root) with groups or a flat list. */
export const CommandPaletteDemo = <M>(
  h: Html.H<M>,
  props: CommandPaletteDemoProps,
) => {
  const items: ReadonlyArray<PaletteGroup | PaletteItem> =
    props.flat ?? props.groups ?? [];
  const item = (palette: CommandPaletteParts) => (entry: PaletteItem) =>
    props.result
      ? CommandPalette.ResultItem(h, palette, {
          value: entry,
          title: entry.title,
          breadcrumbs: entry.breadcrumbs,
          titleHighlights: entry.titleHighlights,
          description: entry.description,
          external: entry.external,
        })
      : CommandPalette.Item(h, palette, {
          value: entry,
          disabled: entry.disabled,
          children: entry.title,
        });
  const children = (palette: CommandPaletteParts) => [
    CommandPalette.Input(h, palette, {
      placeholder: props.placeholder ?? "Search…",
    }),
    CommandPalette.List(h, {
      children: [
        props.loading
          ? CommandPalette.Loading(h)
          : props.flat
            ? CommandPalette.Results(h, palette, { children: item(palette) })
            : CommandPalette.Results<M, PaletteGroup>(h, palette, {
                children: (group) =>
                  CommandPalette.Group(h, palette, {
                    items: group.items,
                    children: [
                      CommandPalette.GroupLabel(h, palette, {
                        children: group.label,
                      }),
                      CommandPalette.Items(h, palette, {
                        children: item(palette),
                      }),
                    ],
                  }),
              }),
        CommandPalette.Empty(h, palette, { children: "No results found" }),
      ],
    }),
    CommandPalette.Footer(h, {
      children: [
        h.span.children("↑↓ to navigate"),
        h.span.children("↵ to select"),
      ],
    }),
  ];
  const shared = {
    items,
    value: props.value ?? "",
    itemToStringValue: (entry: PaletteGroup | PaletteItem) =>
      "label" in entry ? entry.label : entry.title,
    children,
  };
  return props.dialog
    ? CommandPalette.Root(h, {
        ...shared,
        open: true,
        onOpenChange: () => undefined,
      })
    : CommandPalette.Panel(h, shared);
};
