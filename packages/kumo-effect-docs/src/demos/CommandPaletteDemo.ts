// Port of kumo-docs-astro/src/components/demos/CommandPaletteDemo.tsx.
import {
  Button,
  CommandPalette,
  type CommandPaletteParts,
  Icon,
  type IconData,
} from "@kumo-effect/kumo";
import { ChartLineIcon } from "@kumo-effect/kumo/icons/ChartLine";
import { FileIcon } from "@kumo-effect/kumo/icons/File";
import { FolderIcon } from "@kumo-effect/kumo/icons/Folder";
import { GearIcon } from "@kumo-effect/kumo/icons/Gear";
import { HouseIcon } from "@kumo-effect/kumo/icons/House";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons/MagnifyingGlass";
import { UsersIcon } from "@kumo-effect/kumo/icons/Users";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

interface CommandItem {
  readonly id: string;
  readonly title: string;
  readonly icon?: IconData;
}

interface CommandGroup {
  readonly id: string;
  readonly label: string;
  readonly items: ReadonlyArray<CommandItem>;
}

const sampleGroups: ReadonlyArray<CommandGroup> = [
  {
    id: "commands",
    label: "Commands",
    items: [
      { id: "new-project", title: "Create New Project", icon: FolderIcon },
      { id: "settings", title: "Open Settings", icon: GearIcon },
      { id: "search", title: "Search Files", icon: MagnifyingGlassIcon },
    ],
  },
  {
    id: "pages",
    label: "Pages",
    items: [
      { id: "home", title: "Home", icon: HouseIcon },
      { id: "dashboard", title: "Dashboard", icon: ChartLineIcon },
      { id: "users", title: "Users", icon: UsersIcon },
    ],
  },
];

const getSelectableItems = (groups: ReadonlyArray<CommandGroup>) =>
  groups.flatMap((group) => group.items);

const filterGroupsWithItems = (
  groups: ReadonlyArray<CommandGroup>,
  query: string,
): ReadonlyArray<CommandGroup> => {
  if (!query) return groups;
  const lowerQuery = query.toLowerCase();
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.title.toLowerCase().includes(lowerQuery),
      ),
    }))
    .filter((group) => group.items.length > 0);
};

const Kbd = <M>(h: Html.H<M>, key: string, label: string) =>
  h.span
    .class("flex items-center gap-2")
    .children(
      h.kbd
        .class(
          "rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5 text-[10px]",
        )
        .children(key),
      h.span.children(label),
    );

const itemContent = <M>(h: Html.H<M>, item: CommandItem) =>
  h.span
    .class("flex items-center gap-3")
    .children(
      item.icon
        ? h.span
            .class("text-kumo-subtle")
            .children(Icon(h, item.icon, { size: 16 }))
        : null,
      h.span.children(item.title),
    );

const groupedResults = <M>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  onClick: (item: CommandItem) => M,
) =>
  CommandPalette.Results<M, CommandGroup>(h, palette, {
    children: (group) =>
      CommandPalette.Group(h, palette, {
        items: group.items,
        children: [
          CommandPalette.GroupLabel(h, palette, { children: group.label }),
          CommandPalette.Items<M, CommandItem>(h, palette, {
            children: (item) =>
              CommandPalette.Item(h, palette, {
                value: item,
                onClick: onClick(item),
                children: itemContent(h, item),
              }),
          }),
        ],
      }),
  });

const PaletteMessage = UiSchema.TaggedEnum({
  ClickedOpen: {},
  ChangedOpen: { open: Schema.Boolean },
  ChangedSearch: { search: Schema.String },
  SelectedItem: { title: Schema.String },
  FinishedLoading: {},
});

const PaletteModel = Schema.Struct({
  open: Schema.Boolean,
  search: Schema.String,
  selectedItem: Schema.NullOr(Schema.String),
  loading: Schema.Boolean,
});

const initialModel = {
  open: false,
  search: "",
  selectedItem: null,
  loading: false,
};

const sharedUpdate = {
  ChangedOpen: ($: any, { open }: { open: boolean }) => $.evolve({ open }),
  ChangedSearch: ($: any, { search }: { search: string }) =>
    $.evolve({ search }),
  FinishedLoading: ($: any) => $.evolve({ loading: false }),
};

const CommandPaletteBasic = Html.component({
  name: "CommandPaletteBasicDemo",
  model: PaletteModel,
  message: PaletteMessage,
}).make({
  init: () => initialModel,
  update: {
    ...sharedUpdate,
    ClickedOpen: ($) => $.evolve({ open: true }),
    SelectedItem: ($, { title }) =>
      $.evolve({ selectedItem: title, open: false, search: "" }),
  },
  view: (h, model) => {
    const select = (item: CommandItem) =>
      PaletteMessage.SelectedItem({ title: item.title });
    return h.div.class("flex flex-col items-start gap-4").children(
      Button(h, {
        onClick: PaletteMessage.ClickedOpen(),
        children: "Open Command Palette",
      }),
      model.selectedItem
        ? h.p
            .class("text-sm text-kumo-subtle")
            .children(
              "Last selected: ",
              h.span.class("text-kumo-default").children(model.selectedItem),
            )
        : null,
      CommandPalette.Root(h, {
        open: model.open,
        onOpenChange: (open) => PaletteMessage.ChangedOpen({ open }),
        items: filterGroupsWithItems(sampleGroups, model.search),
        value: model.search,
        onValueChange: (search) => PaletteMessage.ChangedSearch({ search }),
        itemToStringValue: (group) => group.label,
        onSelect: (item: CommandItem) => select(item),
        getSelectableItems,
        children: (palette) => [
          CommandPalette.Input(h, palette, {
            placeholder: "Type a command or search...",
          }),
          CommandPalette.List(h, {
            children: [
              groupedResults(h, palette, select),
              CommandPalette.Empty(h, palette, {
                children: "No commands found",
              }),
            ],
          }),
          CommandPalette.Footer(h, {
            children: [Kbd(h, "↑↓", "Navigate"), Kbd(h, "↵", "Select")],
          }),
        ],
      }),
    );
  },
});

export const CommandPaletteBasicDemo = <M>(h: Html.H<M>, key?: string) =>
  CommandPaletteBasic(h, key === undefined ? {} : { key });

interface SimpleItem {
  readonly id: string;
  readonly title: string;
}

const simpleItems: ReadonlyArray<SimpleItem> = [
  { id: "1", title: "Copy" },
  { id: "2", title: "Paste" },
  { id: "3", title: "Cut" },
  { id: "4", title: "Delete" },
  { id: "5", title: "Select All" },
];

const CommandPaletteSimple = Html.component({
  name: "CommandPaletteSimpleDemo",
  model: PaletteModel,
  message: PaletteMessage,
}).make({
  init: () => initialModel,
  update: {
    ...sharedUpdate,
    ClickedOpen: ($) => $.evolve({ open: true }),
    SelectedItem: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    h.div.children(
      Button(h, {
        onClick: PaletteMessage.ClickedOpen(),
        children: "Open Simple Palette",
      }),
      CommandPalette.Root(h, {
        open: model.open,
        onOpenChange: (open) => PaletteMessage.ChangedOpen({ open }),
        items: simpleItems,
        value: model.search,
        onValueChange: (search) => PaletteMessage.ChangedSearch({ search }),
        itemToStringValue: (item) => item.title,
        onSelect: (item) => PaletteMessage.SelectedItem({ title: item.title }),
        getSelectableItems: (items) => items,
        children: (palette) => [
          CommandPalette.Input(h, palette, {
            placeholder: "Search actions...",
          }),
          CommandPalette.List(h, {
            children: [
              CommandPalette.Results<any, SimpleItem>(h, palette, {
                children: (item) =>
                  CommandPalette.Item(h, palette, {
                    value: item,
                    onClick: PaletteMessage.SelectedItem({ title: item.title }),
                    children: item.title,
                  }),
              }),
              CommandPalette.Empty(h, palette, {
                children: "No actions found",
              }),
            ],
          }),
        ],
      }),
    ),
});

export const CommandPaletteSimpleDemo = <M>(h: Html.H<M>, key?: string) =>
  CommandPaletteSimple(h, key === undefined ? {} : { key });

// The demo's `setTimeout(() => setLoading(false), 1500)`.
const SimulateLoading = Command.make("demos/SimulateLoading", {}, () =>
  Effect.sleep("1500 millis").pipe(Effect.as(PaletteMessage.FinishedLoading())),
);

const CommandPaletteLoading = Html.component({
  name: "CommandPaletteLoadingDemo",
  model: PaletteModel,
  message: PaletteMessage,
}).make({
  init: () => initialModel,
  update: {
    ...sharedUpdate,
    ClickedOpen: ($) =>
      $.evolve({ open: true, loading: true }).run(SimulateLoading.make({})),
    SelectedItem: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    h.div.children(
      Button(h, {
        onClick: PaletteMessage.ClickedOpen(),
        children: "Open with Loading",
      }),
      CommandPalette.Root(h, {
        open: model.open,
        onOpenChange: (open) => PaletteMessage.ChangedOpen({ open }),
        items: model.loading
          ? []
          : filterGroupsWithItems(sampleGroups, model.search),
        value: model.search,
        onValueChange: (search) => PaletteMessage.ChangedSearch({ search }),
        itemToStringValue: (group) => group.label,
        getSelectableItems,
        children: (palette) => [
          CommandPalette.Input(h, palette, { placeholder: "Search..." }),
          CommandPalette.List(h, {
            children: model.loading
              ? CommandPalette.Loading(h)
              : [
                  groupedResults(h, palette, (item) =>
                    PaletteMessage.SelectedItem({ title: item.title }),
                  ),
                  CommandPalette.Empty(h, palette, {
                    children: "No results found",
                  }),
                ],
          }),
        ],
      }),
    ),
});

export const CommandPaletteLoadingDemo = <M>(h: Html.H<M>, key?: string) =>
  CommandPaletteLoading(h, key === undefined ? {} : { key });

/** Demonstrates disabling browser autocomplete and spellcheck on the command palette input. */
const CommandPaletteNoAutocomplete = Html.component({
  name: "CommandPaletteNoAutocompleteDemo",
  model: PaletteModel,
  message: PaletteMessage,
}).make({
  init: () => initialModel,
  update: {
    ...sharedUpdate,
    ClickedOpen: ($) => $.evolve({ open: true }),
    SelectedItem: ($) => $.evolve({ open: false, search: "" }),
  },
  view: (h, model) =>
    h.div.class("flex flex-col items-start gap-4").children(
      Button(h, {
        onClick: PaletteMessage.ClickedOpen(),
        children: "Open Palette (No Autocomplete)",
      }),
      CommandPalette.Root(h, {
        open: model.open,
        onOpenChange: (open) => PaletteMessage.ChangedOpen({ open }),
        items: filterGroupsWithItems(sampleGroups, model.search),
        value: model.search,
        onValueChange: (search) => PaletteMessage.ChangedSearch({ search }),
        itemToStringValue: (group) => group.label,
        onSelect: (item: CommandItem) =>
          PaletteMessage.SelectedItem({ title: item.title }),
        getSelectableItems,
        children: (palette) => [
          CommandPalette.Input(h, palette, {
            placeholder: "Search commands...",
            attrs: {
              autocomplete: "off",
              autocorrect: "off",
              autocapitalize: "none",
              spellcheck: "false",
            },
            "data-1p-ignore": "true",
            "data-lpignore": "true",
          }),
          CommandPalette.List(h, {
            children: [
              groupedResults(h, palette, (item) =>
                PaletteMessage.SelectedItem({ title: item.title }),
              ),
              CommandPalette.Empty(h, palette, {
                children: "No commands found",
              }),
            ],
          }),
        ],
      }),
    ),
});

export const CommandPaletteNoAutocompleteDemo = <M>(
  h: Html.H<M>,
  key?: string,
) => CommandPaletteNoAutocomplete(h, key === undefined ? {} : { key });

interface SearchResult {
  readonly id: string;
  readonly title: string;
  readonly breadcrumbs: ReadonlyArray<string>;
}

const searchResults: ReadonlyArray<SearchResult> = [
  { id: "1", title: "Button", breadcrumbs: ["Components"] },
  { id: "2", title: "Dialog", breadcrumbs: ["Components"] },
  { id: "3", title: "Page Header", breadcrumbs: ["Blocks"] },
];

const CommandPaletteResultItem = Html.component({
  name: "CommandPaletteResultItemDemo",
  model: PaletteModel,
  message: PaletteMessage,
}).make({
  init: () => initialModel,
  update: {
    ...sharedUpdate,
    ClickedOpen: ($) => $.evolve({ open: true }),
    SelectedItem: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    h.div.children(
      Button(h, {
        onClick: PaletteMessage.ClickedOpen(),
        children: "Open with ResultItem",
      }),
      CommandPalette.Root(h, {
        open: model.open,
        onOpenChange: (open) => PaletteMessage.ChangedOpen({ open }),
        items: searchResults,
        value: model.search,
        onValueChange: (search) => PaletteMessage.ChangedSearch({ search }),
        itemToStringValue: (item) => item.title,
        getSelectableItems: (items) => items,
        children: (palette) => [
          CommandPalette.Input(h, palette, {
            placeholder: "Search documentation...",
          }),
          CommandPalette.List(h, {
            children: [
              CommandPalette.Results<any, SearchResult>(h, palette, {
                children: (item) =>
                  CommandPalette.ResultItem(h, palette, {
                    value: item,
                    title: item.title,
                    breadcrumbs: item.breadcrumbs,
                    icon: Icon(h, FileIcon, { size: 16 }),
                    onClick: PaletteMessage.SelectedItem({ title: item.title }),
                  }),
              }),
              CommandPalette.Empty(h, palette, { children: "No pages found" }),
            ],
          }),
          CommandPalette.Footer(h, {
            children: [
              Kbd(h, "↑↓", "Navigate"),
              Kbd(h, "⌘↵", "Open in new tab"),
            ],
          }),
        ],
      }),
    ),
});

export const CommandPaletteResultItemDemo = <M>(h: Html.H<M>, key?: string) =>
  CommandPaletteResultItem(h, key === undefined ? {} : { key });
