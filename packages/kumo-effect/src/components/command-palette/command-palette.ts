/**
 * CommandPalette, on the kit's headless `Dialog` and an inline `Autocomplete`.
 *
 * React's render-prop compound becomes functions of the panel's parts:
 *
 * ```ts
 * CommandPalette.Root(h, {
 *   open: model.open,
 *   onOpenChange: (open) => Msg.ChangedOpen({ open }),
 *   items: groups,
 *   value: model.query,
 *   onValueChange: (query) => Msg.ChangedQuery({ query }),
 *   itemToStringValue: (group) => group.label,
 *   children: (palette) => [
 *     CommandPalette.Input(h, palette, { placeholder: "Search…" }),
 *     CommandPalette.List(h, {
 *       children: [
 *         CommandPalette.Results(h, palette, {
 *           children: (group) =>
 *             CommandPalette.Group(h, palette, {
 *               items: group.items,
 *               children: [
 *                 CommandPalette.GroupLabel(h, palette, { children: group.label }),
 *                 CommandPalette.Items(h, palette, {
 *                   children: (item) => CommandPalette.Item(h, palette, { value: item, children: item.title }),
 *                 }),
 *               ],
 *             }),
 *         }),
 *         CommandPalette.Empty(h, palette, { children: "No results found" }),
 *       ],
 *     }),
 *   ],
 * })
 * ```
 *
 * `Results` walks the filtered groups (or items, for a flat list), and
 * `Group`, `Items` and `Item` find their group and value through the
 * palette, as Base UI's collection context does.
 *
 * Behavior kept from Base UI: the first item is highlighted whenever the
 * list changes, the highlight stays when the pointer leaves, Enter clicks
 * the highlighted item (so its `onClick` runs), and Cmd/Ctrl+Enter only
 * calls `onSelect(item, { newTab: true })`, as Kumo's input handler and
 * Base UI's do.
 *
 * DOM differences from Base UI: the dialog's portal is the kit's top-layer
 * popover drawn in place, without Base UI's focus guards and inert
 * siblings. The autocomplete is the kit's inline list, patched with Base
 * UI's `data-popup-open`/`data-pressed` on the input, its visually hidden
 * "Dismiss" span and hidden input.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Autocomplete, Dialog as KitDialog } from "effect/ui/kit";
import { Icon } from "../../icons/icon.ts";
import { ArrowRightIcon } from "../../icons/phosphor/ArrowRight.ts";
import { ArrowSquareOutIcon } from "../../icons/phosphor/ArrowSquareOut.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { MagnifyingGlassIcon } from "../../icons/phosphor/MagnifyingGlass.ts";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type PassThroughAttributes,
  passThrough,
} from "../../utils/props.ts";
import { layerCardVariants } from "../layer-card/layer-card.ts";
import { Loader } from "../loader/loader.ts";
import { restartScopedKeys } from "../../utils/scoped-key.ts";

/** A single highlight range within a string [startIndex, endIndex] (inclusive) */
export type HighlightRange = readonly [number, number];

/** CommandPalette variant definitions (no user-facing variants; structure reserved for future use). */
export const KUMO_COMMAND_PALETTE_VARIANTS = {} as const;

export const KUMO_COMMAND_PALETTE_DEFAULT_VARIANTS = {} as const;

const VISUALLY_HIDDEN = {
  clipPath: "inset(50%)",
  overflow: "hidden",
  whiteSpace: "nowrap",
  border: "0px",
  padding: "0px",
  width: "1px",
  height: "1px",
} as const;

/** Children, which may nest arrays as React's do, such as `Items`' result. */
export type NestedChildren<M> = Children<M> | ReadonlyArray<NestedChildren<M>>;

// Effect UI fails on an array nested in an array child, which React flattens.
const kids = (children: unknown): any =>
  Array.isArray(children) ? children.flat(Infinity) : children;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// ─── Dialog ───────────────────────────────────────────────────────────

const DialogMessage = UiSchema.TaggedEnum({
  RequestedClosePalette: {},
  SettledPalette: { open: Schema.Boolean },
});

const DialogEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  Settled: { open: Schema.Boolean },
});

/** Base UI's modal `Dialog.Root` over the kit dialog, as Kumo's `CommandPalette.Dialog` draws it. */
export const CommandPaletteDialogRoot = Html.component({
  name: "KumoCommandPaletteDialog",
  props: Schema.Struct({
    open: Schema.Boolean,
    finalFocus: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Null,
  message: DialogMessage,
  events: DialogEvents,
  restore: false,
}).make({
  init: () => null,
  update: {
    RequestedClosePalette: ($) =>
      $.emit(DialogEvents.ChangedOpen({ open: false })),
    SettledPalette: ($, { open }) => $.emit(DialogEvents.Settled({ open })),
  },
  parts: (p) => {
    const portalId = p.id("portal");
    return p.child(KitDialog, {
      props: {
        open: p.props.open,
        modal: true,
        ...(p.props.finalFocus !== undefined
          ? { finalFocus: p.props.finalFocus }
          : {}),
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => DialogMessage.RequestedClosePalette(),
        Settled: ({ open }) => DialogMessage.SettledPalette({ open }),
      },
      parts: (dialog) => ({
        open: p.props.open,
        mounted: dialog.mounted,
        portal: p.part(dialog.portal, (b) =>
          b.attrs({ id: portalId, "data-base-ui-portal": "" }),
        ),
        backdrop: p.part(dialog.backdrop, (b) =>
          b
            .attrs({
              role: "presentation",
              "aria-hidden": "true",
              "data-base-ui-inert": "",
            })
            .style({
              userSelect: "none",
            } as Html.Style),
        ),
        popup: p.part(dialog.popup, (b) =>
          b.attrs({ tabindex: "-1", "data-base-ui-focusable": "" }),
        ),
      }),
    });
  },
});

export interface CommandPaletteDialogProps<M> {
  /** Whether the dialog is open */
  readonly open: boolean;
  /** Message sent when the open state changes */
  readonly onOpenChange: (open: boolean) => M | undefined;
  /** Message sent when the backdrop is clicked. Without it, a backdrop click closes the dialog. */
  readonly onBackdropClick?: View.Handler<M, Html.PointerPayload> | undefined;
  /** `false` leaves focus where it is when the dialog closes. */
  readonly finalFocus?: boolean | undefined;
  /** Message sent after the open or close animation finishes. */
  readonly onOpenChangeComplete?:
    | ((open: boolean) => M | undefined)
    | undefined;
  /** Tells several palettes under one parent apart. */
  readonly key?: string | undefined;
  /** Child content - typically a Panel. */
  readonly children: Children<M>;
}

/** Modal wrapper for command palette content, for panels that swap without re-mounting. */
const PaletteDialog = <M>(h: Html.H<M>, props: CommandPaletteDialogProps<M>) =>
  CommandPaletteDialogRoot(h, {
    ...(props.key !== undefined ? { key: props.key } : {}),
    props: {
      open: props.open,
      ...(props.finalFocus !== undefined
        ? { finalFocus: props.finalFocus }
        : {}),
    },
    onEmit: {
      ChangedOpen: ({ open }) => props.onOpenChange(open),
      Settled: ({ open }) => props.onOpenChangeComplete?.(open),
    },
    view: restartScopedKeys(h, (dialog) => {
      const empty = h.span
        .attr("data-kumo-fragment", "")
        .style({ display: "contents" });
      if (!dialog.mounted && !dialog.open) return empty;
      let backdrop = h.div.class(
        "fixed inset-0 bg-kumo-overlay opacity-80 transition-all duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
      );
      if (props.onBackdropClick !== undefined)
        backdrop = backdrop.on("click", props.onBackdropClick);
      return (
        dialog.portal(h.div)?.children(
          dialog.backdrop(backdrop),
          dialog
            .popup(
              h.div
                .class(
                  cn(
                    // Kumo renders the dialog popup through LayerCard.
                    layerCardVariants(),
                    cn(
                      "fixed top-[10vh] left-1/2 w-full max-w-2xl -translate-x-1/2",
                      "overflow-hidden rounded-lg",
                      "duration-150 data-[ending-style]:scale-90 data-[ending-style]:opacity-0 data-[starting-style]:scale-90 data-[starting-style]:opacity-0",
                    ),
                  ),
                )
                .style({
                  transitionProperty: "scale, opacity",
                  transitionTimingFunction:
                    "var(--default-transition-timing-function)",
                } as Html.Style),
            )
            .children(kids(props.children)),
        ) ?? empty
      );
    }),
  });

// ─── Panel ────────────────────────────────────────────────────────────

const PanelMessage = UiSchema.TaggedEnum({
  UpdatedQuery: { value: Schema.String, reason: Schema.String },
  HighlightedItem: {
    value: Schema.NullOr(Schema.String),
    index: Schema.Number,
    reason: Schema.String,
  },
  PressedSelectNewTab: { index: Schema.Number },
  Ignored: {},
});

export const CommandPalettePanelEvents = UiSchema.TaggedEnum({
  ChangedValue: { value: Schema.String },
  ChangedHighlight: { index: Schema.Number, reason: Schema.String },
  SelectedNewTab: { index: Schema.Number },
});

interface Leaf {
  readonly value: string;
  readonly item: unknown;
}

interface Normalized {
  readonly grouped: boolean;
  /** The groups (or, flat, the items) still shown, in order. */
  readonly shown: ReadonlyArray<{
    readonly source: unknown;
    readonly key: string;
    readonly leaves: ReadonlyArray<Leaf>;
  }>;
  readonly kitItems: ReadonlyArray<{
    value: string;
    label: string;
    group?: string;
  }>;
  readonly valueOf: Map<unknown, string>;
  readonly groupOf: Map<unknown, string>;
}

const labelOf = (
  item: unknown,
  itemToStringValue: ((item: any) => string) | undefined,
) => {
  const label = itemToStringValue?.(item);
  if (typeof label === "string") return label;
  if (typeof item === "string" || typeof item === "number") return String(item);
  return "";
};

const normalize = (
  source: ReadonlyArray<unknown>,
  query: string,
  filter: (item: any, query: string) => boolean,
  itemToStringValue: ((item: any) => string) | undefined,
): Normalized => {
  const grouped =
    source.length > 0 &&
    source.every((g) => isRecord(g) && Array.isArray(g.items));
  const valueOf = new Map<unknown, string>();
  const groupOf = new Map<unknown, string>();
  const kitItems: Array<{ value: string; label: string; group?: string }> = [];
  const shown: Array<{ source: unknown; key: string; leaves: Array<Leaf> }> =
    [];
  let index = 0;
  source.forEach((entry, groupIndex) => {
    const key = `g${groupIndex}`;
    const children = grouped
      ? ((entry as { items: ReadonlyArray<unknown> }).items ?? [])
      : [entry];
    const leaves: Array<Leaf> = [];
    for (const item of children) {
      if (!filter(item, query)) continue;
      const value = String(index++);
      valueOf.set(item, value);
      leaves.push({ value, item });
      kitItems.push(
        grouped
          ? { value, label: labelOf(item, itemToStringValue), group: key }
          : { value, label: labelOf(item, itemToStringValue) },
      );
    }
    if (grouped) groupOf.set((entry as { items: unknown }).items, key);
    if (leaves.length > 0) shown.push({ source: entry, key, leaves });
  });
  return { grouped, shown, kitItems, valueOf, groupOf };
};

const defaultFilter = () => true;

/**
 * Kumo's input `onKeyDown` and Base UI's Enter: leaves keys to an IME,
 * reports Cmd/Ctrl+Enter, then clicks the highlighted item, so its own
 * `onClick` runs. On the input header, in the capture phase, so it runs
 * before the kit's own Enter.
 */
const WatchPaletteKeys = Mount.makeStream(
  "WatchPaletteKeys",
  { args: { autoFocus: Schema.Boolean } },
  (node: unknown, { autoFocus }) =>
    Stream.callback<number>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          if (!(node instanceof HTMLElement)) return () => {};
          const input = node.querySelector<HTMLInputElement>(
            "input[role=combobox]",
          );
          if (input === null) return () => {};
          if (autoFocus) input.focus();
          const onKeyDown = (event: KeyboardEvent) => {
            if (event.target !== input || event.key !== "Enter") return;
            if (event.isComposing || event.keyCode === 229) return;
            const id = input.getAttribute("aria-activedescendant");
            const item = id ? input.ownerDocument.getElementById(id) : null;
            if (item === null) return;
            event.preventDefault();
            event.stopPropagation();
            // Base UI leaves a modified Enter alone; Kumo reports it.
            // The kit's item value is its index among the selectable items.
            if (event.metaKey || event.ctrlKey)
              Queue.offerUnsafe(
                queue,
                Number(item.getAttribute("data-combobox-item")),
              );
            else item.click();
          };
          node.addEventListener("keydown", onKeyDown, true);
          return () => node.removeEventListener("keydown", onKeyDown, true);
        }),
        (cleanup) => Effect.sync(cleanup),
      ),
    ),
);

/** Base UI's `Autocomplete.Root` as Kumo's `Panel` sets it up, over the kit's inline autocomplete. */
export const CommandPalettePanelRoot = Html.component({
  name: "KumoCommandPalettePanel",
  props: Schema.Struct({
    source: Schema.Any,
    value: Schema.optional(Schema.String),
    filter: Schema.optional(Schema.Any),
    itemToStringValue: Schema.optional(Schema.Any),
  }),
  model: Schema.Struct({ value: Schema.String }),
  message: PanelMessage,
  events: CommandPalettePanelEvents,
  restore: false,
}).make({
  init: ($) => ({ value: $.props.value ?? "" }),
  update: {
    UpdatedQuery: ($, { value, reason }) =>
      // Base UI's pick writes the item's label; Kumo's items navigate instead.
      reason === "item-press"
        ? $
        : $.evolve({ value }).emit(
            CommandPalettePanelEvents.ChangedValue({ value }),
          ),
    HighlightedItem: ($, { index, reason }) =>
      $.emit(CommandPalettePanelEvents.ChangedHighlight({ index, reason })),
    PressedSelectNewTab: ($, { index }) =>
      $.emit(CommandPalettePanelEvents.SelectedNewTab({ index })),
    Ignored: ($) => $,
  },
  parts: (p, model) => {
    const query = p.props.value ?? model.value;
    const normalized = normalize(
      (p.props.source ?? []) as ReadonlyArray<unknown>,
      query,
      (p.props.filter as (item: any, query: string) => boolean) ??
        defaultFilter,
      p.props.itemToStringValue as ((item: any) => string) | undefined,
    );
    return p.child(Autocomplete, {
      props: {
        open: false,
        inline: true,
        value: query,
        items: normalized.kitItems,
        filter: "none",
        autoHighlight: "always",
        keepHighlight: true,
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => undefined,
        Updated: ({ value, reason }) =>
          PanelMessage.UpdatedQuery({ value, reason }),
        Highlighted: ({ value, index, reason }) =>
          PanelMessage.HighlightedItem({ value, index, reason }),
        Settled: () => undefined,
      },
      parts: (autocomplete) => ({
        normalized,
        query,
        highlighted: autocomplete.highlighted,
        listEmpty: autocomplete.listEmpty,
        input: p.part(autocomplete.input, (b) =>
          b.attrs({ "data-popup-open": "", "data-pressed": "" }),
        ),
        list: autocomplete.list,
        item: autocomplete.item,
        group: autocomplete.group,
        groupLabel: autocomplete.groupLabel,
        empty: autocomplete.empty,
        keys: p.part((b, autoFocus: boolean) =>
          b.onMount(
            WatchPaletteKeys({ autoFocus }).pipe(
              Mount.map((index) => PanelMessage.PressedSelectNewTab({ index })),
            ),
          ),
        ),
      }),
    });
  },
});

type PanelParts = Parameters<
  NonNullable<Parameters<typeof CommandPalettePanelRoot>[1]["view"]>
>[0];

/** What the parts of a palette hand its children, like Base UI's contexts. */
export interface CommandPaletteParts {
  readonly panel: PanelParts;
  /** The group `Results` is drawing, for `Group`, `GroupLabel` and `Items`. */
  current:
    | { readonly key: string; readonly leaves: ReadonlyArray<Leaf> }
    | undefined;
  /** Whether `Results` draws the listbox, which the input's `aria-controls` names. */
  listDrawn: boolean;
}

export interface CommandPalettePanelProps<M, TGroup, TItem = TGroup> {
  /** Child components (Input, List, Footer, etc.), drawn with the palette's parts. */
  readonly children: (
    palette: CommandPaletteParts,
  ) => ReadonlyArray<View.Input<M, any>>;
  /** Items for the autocomplete: flat, or groups with an `items` array. */
  readonly items: ReadonlyArray<TGroup>;
  /** Controlled input value */
  readonly value?: string | undefined;
  /** Message sent when the input value changes */
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  /** Message sent when an item is highlighted */
  readonly onItemHighlighted?:
    | ((
        item: TItem | undefined,
        details: { readonly reason: string; readonly index: number },
      ) => M | undefined)
    | undefined;
  /** Convert item to string for accessibility */
  readonly itemToStringValue?: ((item: TGroup) => string) | undefined;
  /** Custom filter function, applied to each selectable item. Defaults to showing every item. */
  readonly filter?: ((item: TItem, query: string) => boolean) | undefined;
  /** Optional className for the container */
  readonly className?: string | undefined;
  /** Message sent when an item is selected via Cmd/Ctrl+Enter. Requires `getSelectableItems`. */
  readonly onSelect?:
    | ((item: TItem, options: { readonly newTab: boolean }) => M | undefined)
    | undefined;
  /** Function to get flat list of selectable items from groups. */
  readonly getSelectableItems?:
    | ((items: ReadonlyArray<TGroup>) => ReadonlyArray<TItem>)
    | undefined;
  /** Tells several panels under one parent apart. */
  readonly key?: string | undefined;
}

const leafAt = (normalized: Normalized, index: number): unknown => {
  for (const group of normalized.shown) {
    for (const leaf of group.leaves)
      if (leaf.value === String(index)) return leaf.item;
  }
  return undefined;
};

/** Command palette without the dialog wrapper. */
const Panel = <M, TGroup, TItem = TGroup>(
  h: Html.H<M>,
  props: CommandPalettePanelProps<M, TGroup, TItem>,
) => {
  let latest: Normalized | undefined;
  return CommandPalettePanelRoot(h, {
    ...(props.key !== undefined ? { key: props.key } : {}),
    props: {
      source: props.items,
      ...(props.value !== undefined ? { value: props.value } : {}),
      ...(props.filter !== undefined ? { filter: props.filter } : {}),
      ...(props.itemToStringValue !== undefined
        ? { itemToStringValue: props.itemToStringValue }
        : {}),
    },
    onEmit: {
      ChangedValue: ({ value }) => props.onValueChange?.(value),
      ChangedHighlight: ({ index, reason }) =>
        props.onItemHighlighted?.(
          latest ? (leafAt(latest, index) as TItem | undefined) : undefined,
          { reason, index },
        ),
      SelectedNewTab: ({ index }) => {
        if (!props.onSelect || !props.getSelectableItems) return undefined;
        const item = props.getSelectableItems(props.items)[index];
        return item === undefined
          ? undefined
          : props.onSelect(item, { newTab: true });
      },
    },
    view: restartScopedKeys(h, (panel) => {
      latest = panel.normalized;
      // A first pass finds whether the listbox is drawn, for the input.
      const probe: CommandPaletteParts = {
        panel,
        current: undefined,
        listDrawn: false,
      };
      props.children(probe);
      const palette: CommandPaletteParts = {
        panel,
        current: undefined,
        listDrawn: probe.listDrawn,
      };
      return h.div
        .class(
          cn(
            "flex max-h-[60vh] flex-col overflow-hidden rounded-lg bg-kumo-elevated",
            props.className,
          ),
        )
        .children(
          ...kids(props.children(palette)),
          h.input
            .attrs({
              id: h.id("hidden-input"),
              tabindex: "-1",
              "aria-hidden": "true",
              value: panel.query,
            })
            .style({
              ...VISUALLY_HIDDEN,
              margin: "0px",
              position: "fixed",
              top: "0px",
              left: "0px",
            } as Html.Style),
        );
    }),
  });
};

export interface CommandPaletteRootProps<M, TGroup, TItem = TGroup>
  extends
    Omit<CommandPalettePanelProps<M, TGroup, TItem>, "className" | "key">,
    Omit<CommandPaletteDialogProps<M>, "children"> {}

/** Dialog + Panel combined, for simple single-view command palettes. */
const Root = <M, TGroup, TItem = TGroup>(
  h: Html.H<M>,
  props: CommandPaletteRootProps<M, TGroup, TItem>,
) => {
  const {
    children,
    items,
    value,
    onValueChange,
    onItemHighlighted,
    itemToStringValue,
    filter,
    onSelect,
    getSelectableItems,
  } = props;
  return PaletteDialog(h, {
    open: props.open,
    onOpenChange: props.onOpenChange,
    onBackdropClick: props.onBackdropClick,
    finalFocus: props.finalFocus,
    onOpenChangeComplete: props.onOpenChangeComplete,
    key: props.key,
    children: Panel(h, {
      children,
      items,
      value,
      onValueChange,
      onItemHighlighted,
      itemToStringValue,
      filter,
      onSelect,
      getSelectableItems,
    }),
  });
};

export interface CommandPaletteInputProps<M> extends PassThroughAttributes {
  readonly placeholder?: string | undefined;
  /** @default true */
  readonly autoFocus?: boolean | undefined;
  readonly className?: string | undefined;
  /** Optional leading content (e.g., back button) */
  readonly leading?: Children<M> | undefined;
  /** Optional trailing content (e.g., Esc button) */
  readonly trailing?: Children<M> | undefined;
  /** Any other input attribute, such as `autocomplete` or `data-*`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
}

// The kit writes `aria-controls` as an id list when the element is built.
const withoutListbox = <B>(listDrawn: boolean, input: B): B =>
  listDrawn
    ? input
    : (input as any).forward((node: any) => {
        const { "aria-controls": _, ...attrs } = View.build(node, []).attrs;
        return { ...View.build(node, []), attrs, owned: [] };
      });

/** Search input inside the palette. */
const Input = <M>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  props: CommandPaletteInputProps<M> = {},
) => {
  const { autoFocus = true, placeholder, className, leading, trailing } = props;
  const { panel } = palette;
  return panel
    .keys(
      h.div.class(
        "flex items-center gap-3 bg-kumo-base px-4 py-3 focus-within:ring-2 focus-within:ring-kumo-brand",
      ),
      autoFocus,
    )
    .children(
      leading ??
        Icon(h, MagnifyingGlassIcon, {
          weight: "bold",
          className: "h-4 w-4 text-kumo-subtle",
        }),
      h.span.attrs({ role: "button", "aria-label": "Dismiss" }).style({
        ...VISUALLY_HIDDEN,
        margin: "-1px",
        position: "absolute",
      } as Html.Style),
      // Base UI's input names the listbox only while it is drawn.
      withoutListbox(
        palette.listDrawn,
        panel.input(
          h.input
            .attrs({ placeholder, ...passThrough(props) })
            .class(
              cn(
                "kumo-input-placeholder flex-1 border-none bg-transparent text-base",
                "outline-none",
                className,
              ),
            ),
        ),
      ),
      trailing as any,
    );
};

/** Scrollable results container. */
const List = <M>(
  h: Html.H<M>,
  props: {
    readonly className?: string | undefined;
    readonly children?: NestedChildren<M> | undefined;
  },
) =>
  h.div
    .class(
      cn(
        "relative min-h-0 flex-1 scroll-py-2 overflow-y-auto rounded-b-lg bg-kumo-base px-2 py-2 ring-1 ring-kumo-hairline",
        props.className,
      ),
    )
    .children(kids(props.children));

/** Render prop iterator for groups (or, flat, items), with default spacing between groups. */
const Results = <M, TGroup = any>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  props: {
    readonly className?: string | undefined;
    readonly children: (group: TGroup, index: number) => View.Input<M, any>;
  },
) => {
  const { normalized } = palette.panel;
  palette.listDrawn = true;
  return palette.panel
    .list(h.div.class(cn("space-y-3", props.className)))
    .children(
      ...normalized.shown.map((entry, index) => {
        palette.current = entry;
        const drawn = props.children(entry.source as TGroup, index);
        palette.current = undefined;
        return drawn;
      }),
    );
};

/** Render prop iterator for the items of the group being drawn. */
const Items = <M, TItem = any>(
  _h: Html.H<M>,
  palette: CommandPaletteParts,
  props: {
    readonly children: (item: TItem, index: number) => View.Input<M, any>;
  },
) =>
  (palette.current?.leaves ?? []).map((leaf, index) =>
    props.children(leaf.item as TItem, index),
  );

const groupKey = (palette: CommandPaletteParts, items: unknown) =>
  (items !== undefined
    ? palette.panel.normalized.groupOf.get(items)
    : undefined) ??
  palette.current?.key ??
  "g0";

/** Category grouping. */
const Group = <M>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  props: {
    readonly items?: ReadonlyArray<unknown> | undefined;
    readonly className?: string | undefined;
    readonly children?: NestedChildren<M> | undefined;
  },
) =>
  palette.panel
    .group({
      element: h.div.class(cn("space-y-0.5", props.className)),
      group: groupKey(palette, props.items),
    })
    .children(kids(props.children));

/** Section header text. */
const GroupLabel = <M>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  props: {
    readonly className?: string | undefined;
    readonly children?: NestedChildren<M> | undefined;
  },
) =>
  palette.panel
    .groupLabel({
      element: h.div.class(
        cn(
          "mb-2 px-2 pt-1 text-xs font-semibold text-kumo-subtle",
          props.className,
        ),
      ),
      group: palette.current?.key ?? "g0",
    })
    .children(kids(props.children));

const itemPart = <M>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  value: unknown,
  className: string,
) => {
  const kitValue = palette.panel.normalized.valueOf.get(value);
  if (kitValue === undefined)
    throw new Error("CommandPalette: an item was drawn that isn't in items");
  return palette.panel.item({
    element: h.div.class(className),
    value: kitValue,
  });
};

export interface CommandPaletteItemProps<M, T = unknown> {
  /** The value associated with this item */
  readonly value: T;
  /** Whether the item is disabled */
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
  readonly children?: NestedChildren<M> | undefined;
  /** Message sent on click; check `metaKey || ctrlKey` for new tab intent. */
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
}

/** Basic item. */
const Item = <M, T>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  props: CommandPaletteItemProps<M, T>,
) => {
  let item = itemPart(
    h,
    palette,
    props.value,
    cn(
      "group flex w-full items-center gap-3 px-2 py-1.5 text-left text-base transition-colors",
      "cursor-pointer data-[highlighted]:bg-kumo-fill",
      "rounded-lg",
      props.disabled && "cursor-default opacity-50",
      props.className,
    ),
  ) as any;
  if (props.disabled)
    item = item.attrs({ "aria-disabled": "true", "data-disabled": "" });
  else if (props.onClick !== undefined) item = item.on("click", props.onClick);
  return item.children(kids(props.children));
};

/** Empty state when no results. */
const Empty = <M>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  props: { readonly children?: Children<M> } = {},
) =>
  palette.panel
    .empty(h.div)
    .children(
      h.div
        .class("p-8 text-center")
        .children(
          h.p
            .class("text-kumo-subtle")
            .children(kids(props.children ?? "No results found")),
        ),
    );

/** Loading spinner state. */
const Loading = <M>(
  h: Html.H<M>,
  props: { readonly children?: Children<M> } = {},
) =>
  h.div
    .class("flex items-center justify-center p-8")
    .children((props.children ?? Loader(h, { size: 24 })) as any);

/** Footer for keyboard hints or other footer content. */
const Footer = <M>(
  h: Html.H<M>,
  props: { readonly children?: Children<M> } = {},
) =>
  h.div
    .class(
      "flex items-center justify-between rounded-b-lg bg-kumo-elevated px-4 py-3 text-xs text-kumo-subtle",
    )
    .children(kids(props.children));

/** Text with highlighted portions, from match indices (end inclusive). */
const HighlightedText = <M>(
  h: Html.H<M>,
  props: {
    readonly text: string;
    readonly highlights?: ReadonlyArray<HighlightRange> | undefined;
    readonly className?: string | undefined;
  },
) => {
  const { text, highlights, className } = props;
  const span = className ? h.span.class(className) : h.span;
  if (!highlights || highlights.length === 0) return span.children(text);

  const sorted = [...highlights].sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1] + 1) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  }

  const parts: Array<any> = [];
  let lastIndex = 0;
  for (const [start, end] of merged) {
    if (start > lastIndex)
      parts.push(h.span.children(text.slice(lastIndex, start)));
    parts.push(
      h.mark
        .class("rounded-sm bg-kumo-warning/50 text-kumo-default")
        .children(text.slice(start, end + 1)),
    );
    lastIndex = end + 1;
  }
  if (lastIndex < text.length)
    parts.push(h.span.children(text.slice(lastIndex)));
  return span.children(...parts);
};

export interface CommandPaletteResultItemProps<M, T = unknown> {
  /** Item title text */
  readonly title: string;
  /** Optional breadcrumb path parts displayed before the title */
  readonly breadcrumbs?: ReadonlyArray<string> | undefined;
  /** Highlight ranges for the title */
  readonly titleHighlights?: ReadonlyArray<HighlightRange> | undefined;
  /** Highlight ranges for each breadcrumb, parallel array to breadcrumbs */
  readonly breadcrumbHighlights?:
    | ReadonlyArray<ReadonlyArray<HighlightRange>>
    | undefined;
  /** Optional description displayed after the title */
  readonly description?: string | undefined;
  /** Optional icon to display before the title */
  readonly icon?: Children<M> | undefined;
  /** The value associated with this item */
  readonly value: T;
  /** Message sent on click; check `metaKey || ctrlKey` for new tab intent. */
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
  /** Whether to show arrow indicator on highlight (default: true) */
  readonly showArrow?: boolean | undefined;
  /** Whether this links to an external URL (shows external icon) */
  readonly external?: boolean | undefined;
  /** Whether this item is non-interactive (no hover/highlight) */
  readonly nonInteractive?: boolean | undefined;
}

/** Rich item with breadcrumbs, highlights, icons, and external indicators. */
const ResultItem = <M, T>(
  h: Html.H<M>,
  palette: CommandPaletteParts,
  props: CommandPaletteResultItemProps<M, T>,
) => {
  const {
    title,
    breadcrumbs,
    titleHighlights,
    breadcrumbHighlights,
    description,
    icon,
    onClick,
    showArrow = true,
    external = false,
    nonInteractive = false,
  } = props;
  let item = itemPart(
    h,
    palette,
    props.value,
    cn(
      "group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors",
      nonInteractive
        ? "cursor-default"
        : "cursor-pointer data-[highlighted]:bg-kumo-fill",
    ),
  ) as any;
  if (!nonInteractive && onClick !== undefined)
    item = item.on("click", onClick);
  return item.children(
    icon
      ? h.div
          .class("flex flex-shrink-0 items-center text-kumo-subtle")
          .children(icon as any)
      : null,
    h.div.class("min-w-0 flex-1").children(
      h.div.class("flex items-center gap-2 truncate").children(
        ...(breadcrumbs ?? []).map((crumb, index) =>
          h.span.class("flex items-center gap-2").children(
            HighlightedText(h, {
              text: crumb,
              highlights: breadcrumbHighlights?.[index],
              className: "text-base text-kumo-default",
            }),
            Icon(h, CaretRightIcon, {
              weight: "bold",
              className: "h-3 w-3 flex-shrink-0 text-kumo-subtle",
            }),
          ),
        ),
        HighlightedText(h, {
          text: title,
          highlights: titleHighlights,
          className: "text-base text-kumo-default",
        }),
        external
          ? Icon(h, ArrowSquareOutIcon, {
              className: "h-3.5 w-3.5 flex-shrink-0 text-kumo-subtle",
            })
          : null,
        ...(description
          ? [
              h.span.class("text-kumo-subtle").children("—"),
              h.span
                .class("truncate text-sm text-kumo-subtle")
                .children(description),
            ]
          : []),
      ),
    ),
    showArrow && !external && !nonInteractive
      ? Icon(h, ArrowRightIcon, {
          className:
            "h-4 w-4 flex-shrink-0 text-kumo-subtle opacity-0 transition-opacity group-data-[highlighted]:opacity-100",
        })
      : null,
  );
};

/**
 * CommandPalette — accessible command palette / spotlight search overlay.
 * Mirrors `@cloudflare/kumo`'s `CommandPalette`.
 */
export const CommandPalette = {
  /** Modal dialog wrapper - use with Panel for content that can swap */
  Dialog: PaletteDialog,
  /** Dialog + Panel combined - for simple single-view command palettes */
  Root,
  /** Autocomplete panel without dialog - use inside Dialog for swappable content */
  Panel,
  /** Input for use inside Panel */
  Input,
  /** Scrollable results container */
  List,
  /** Category grouping */
  Group,
  /** Section header text */
  GroupLabel,
  /** Basic item */
  Item,
  /** Rich item with breadcrumbs, highlights, icons */
  ResultItem,
  /** Text with highlighted portions */
  HighlightedText,
  /** Empty state */
  Empty,
  /** Loading state */
  Loading,
  /** Footer for keyboard hints */
  Footer,
  /** Render prop iterator for groups */
  Results,
  /** Render prop iterator for items within a group */
  Items,
};
