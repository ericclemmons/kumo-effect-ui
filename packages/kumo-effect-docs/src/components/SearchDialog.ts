// Port of kumo-docs-astro/src/components/SearchDialog.tsx.
import { Badge, CommandPalette, Icon } from "@kumo-effect/kumo";
import { BookOpenIcon } from "@kumo-effect/kumo/icons/BookOpen";
import { CubeIcon } from "@kumo-effect/kumo/icons/Cube";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons/MagnifyingGlass";
import { SquaresFourIcon } from "@kumo-effect/kumo/icons/SquaresFour";
import { StackIcon } from "@kumo-effect/kumo/icons/Stack";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import registry from "virtual:kumo-registry";
import {
  buildSearchItems,
  type ComponentRegistry,
  filterSearchGroups,
  findHighlightRanges,
  type SearchGroup,
  type SearchItem,
} from "../lib/search-index.ts";

// Astro fetches the registry when the dialog first opens; the Effect site
// already bundles it for the props tables.
const allItems = buildSearchItems(registry as ComponentRegistry);

const typeIcon = <M>(h: Html.H<M>, type: SearchItem["type"]) =>
  Icon(
    h,
    type === "block"
      ? StackIcon
      : type === "layout"
        ? SquaresFourIcon
        : type === "page"
          ? BookOpenIcon
          : CubeIcon,
    { size: 16, weight: "duotone" },
  );

/** Only shown when searching; grouped results have the category label. */
const typeBadge = <M>(
  h: Html.H<M>,
  type: SearchItem["type"],
  isSearching: boolean,
) => {
  if (!isSearching) return null;
  const label =
    type === "block"
      ? "Block"
      : type === "layout"
        ? "Layout"
        : type === "page"
          ? "Guide"
          : null;
  return label ? Badge(h, { variant: "neutral", children: label }) : null;
};

const OpenUrl = Command.make(
  "OpenSearchResult",
  { args: { url: Schema.String, newTab: Schema.Boolean } },
  ({ url, newTab }) =>
    Effect.sync(() => {
      if (newTab) window.open(url, "_blank");
      else window.location.href = url;
    }),
);

const SearchDialogMessage = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ChangedQuery: { query: Schema.String },
  Selected: { url: Schema.String, newTab: Schema.Boolean },
});

const SearchDialogEvents = UiSchema.TaggedEnum({
  OpenChanged: { open: Schema.Boolean },
});

const kbd = <M>(h: Html.H<M>, key: string) =>
  h.kbd
    .class("rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5")
    .children(key);

const hint = <M>(h: Html.H<M>, keys: ReadonlyArray<string>, label: string) =>
  h.span
    .class("flex items-center gap-1")
    .children(...keys.map((key) => kbd(h, key)), h.span(label));

const SearchDialogComponent = Html.component({
  name: "SearchDialog",
  props: Schema.Struct({ open: Schema.Boolean }),
  model: Schema.Struct({ query: Schema.String }),
  message: SearchDialogMessage,
  events: SearchDialogEvents,
}).make({
  init: () => ({ query: "" }),
  update: {
    // Reset the query when the dialog closes.
    ChangedOpen: ($, { open }) =>
      (open ? $ : $.evolve({ query: "" })).emit(
        SearchDialogEvents.OpenChanged({ open }),
      ),
    ChangedQuery: ($, { query }) => $.evolve({ query }),
    Selected: ($, { url, newTab }) =>
      $.evolve({ query: "" })
        .run(OpenUrl.make({ url, newTab }).pipe(Command.asNoop))
        .emit(SearchDialogEvents.OpenChanged({ open: false })),
  },
  view: (h, { query }) => {
    const groups = filterSearchGroups(allItems, query);
    const hasResults = groups.some((g) => g.items.length > 0);
    const totalResults = groups.reduce((sum, g) => sum + g.items.length, 0);
    const isSearching = query.trim().length > 0;
    return CommandPalette.Root<
      typeof SearchDialogMessage.Type,
      SearchGroup,
      SearchItem
    >(h, {
      open: h.props.open,
      onOpenChange: (open) => SearchDialogMessage.ChangedOpen({ open }),
      items: groups,
      value: query,
      onValueChange: (query) => SearchDialogMessage.ChangedQuery({ query }),
      itemToStringValue: (group) => group.label,
      onSelect: (item, { newTab }) =>
        SearchDialogMessage.Selected({ url: item.url, newTab }),
      getSelectableItems: (groups) => groups.flatMap((g) => g.items),
      filter: () => true,
      children: (palette) => [
        CommandPalette.Input(h, palette, {
          placeholder: "Search docs...",
          leading: Icon(h, MagnifyingGlassIcon, {
            className: "h-4 w-4 text-kumo-subtle",
            weight: "bold",
          }),
        }),
        CommandPalette.List(h, {
          children: [
            hasResults
              ? CommandPalette.Results<
                  typeof SearchDialogMessage.Type,
                  SearchGroup
                >(h, palette, {
                  children: (group) =>
                    CommandPalette.Group(h, palette, {
                      items: group.items,
                      children: [
                        CommandPalette.GroupLabel(h, palette, {
                          children: group.label,
                        }),
                        CommandPalette.Items<
                          typeof SearchDialogMessage.Type,
                          SearchItem
                        >(h, palette, {
                          children: (item) =>
                            CommandPalette.Item(h, palette, {
                              value: item,
                              onClick: ({ meta, ctrl }) =>
                                SearchDialogMessage.Selected({
                                  url: item.url,
                                  newTab: meta || ctrl,
                                }),
                              children: h.div
                                .class("flex w-full items-center gap-3")
                                .children(
                                  h.div
                                    .class("flex-shrink-0 text-kumo-subtle")
                                    .children(typeIcon(h, item.type)),
                                  h.div.class("min-w-0 flex-1").children(
                                    h.div
                                      .class("flex items-center gap-2")
                                      .children(
                                        CommandPalette.HighlightedText(h, {
                                          text: item.name,
                                          highlights: findHighlightRanges(
                                            item.name,
                                            query,
                                          ),
                                          className:
                                            "text-base font-medium text-kumo-default",
                                        }),
                                        typeBadge(h, item.type, isSearching),
                                      ),
                                    CommandPalette.HighlightedText(h, {
                                      text: item.description,
                                      highlights: findHighlightRanges(
                                        item.description,
                                        query,
                                      ),
                                      className:
                                        "block truncate text-sm text-kumo-subtle",
                                    }),
                                  ),
                                ),
                            }),
                        }),
                      ],
                    }),
                })
              : CommandPalette.Empty(h, palette, {
                  children: query.trim()
                    ? `No results found for "${query}"`
                    : "Type to search docs",
                }),
          ],
        }),
        CommandPalette.Footer(h, {
          children: [
            h.span
              .class("text-kumo-subtle")
              .children(
                hasResults
                  ? `${totalResults} result${totalResults === 1 ? "" : "s"}`
                  : "",
              ),
            h.div
              .class("flex items-center gap-4")
              .children(
                hint(h, ["↑", "↓"], "navigate"),
                hint(h, ["↵"], "open"),
                hint(h, ["⌘↵"], "new tab"),
                hint(h, ["esc"], "close"),
              ),
          ],
        }),
      ],
    });
  },
});

export interface SearchDialogProps<M> {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => M;
}

/** The docs search: a CommandPalette over the component registry and guides. */
export const SearchDialog = <M>(
  h: Html.H<M>,
  { open, onOpenChange }: SearchDialogProps<M>,
) =>
  SearchDialogComponent(h, {
    props: { open },
    onEmit: { OpenChanged: ({ open }) => onOpenChange(open) },
  });
