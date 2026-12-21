/**
 * Autocomplete, on the kit's headless `Autocomplete`.
 *
 * ```ts
 * Autocomplete(h, {
 *   items: ["Apple", "Banana"],
 *   children: (autocomplete) => [
 *     Autocomplete.InputGroup(h, autocomplete, { placeholder: "Search fruits…" }),
 *     Autocomplete.Content(h, autocomplete, {
 *       children: Autocomplete.List(h, autocomplete, {
 *         children: (item) => Autocomplete.Item(h, autocomplete, { value: item, children: item }),
 *       }),
 *     }),
 *   ],
 * })
 * ```
 *
 * As in Combobox, compound parts are functions of the root's parts. The root
 * calls `children` once with recording parts, for `Content`'s placement,
 * then again with the kit's parts; `children` must be pure. `List` and
 * `Collection` take a function of an item. Items are strings,
 * `{ value, label }` objects, or groups `{ value, items }`. The text is the
 * value: `onValueChange` receives it. A `KumoAutocomplete` instance holds
 * Base UI's uncontrolled state (`defaultOpen`, `defaultValue`).
 *
 * DOM differences from Base UI:
 * - the portal is drawn inside the root as a top-layer popover, in a
 *   `data-base-ui-portal` div (see tooltip.ts), without Dismiss spans or
 *   `data-base-ui-inert` on the page;
 * - the kit's `data-combobox-*` wiring attributes;
 * - the hidden input is drawn here, like Base UI's.
 *
 * Not ported: `filter` functions (the kit's `contains` matcher filters by
 * label), `useFilter`, and positioner props other than side, align and the
 * offsets.
 */
import { Schema } from "effect";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Autocomplete as KitAutocomplete } from "effect/ui/kit";
import { Icon } from "../../icons/icon.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { hintKey, restartScopedKeys, scopedHint } from "../../utils/scoped-key.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children, PartsChildren } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { Field, type FieldErrorMatch } from "../field/field.ts";
import { inputVariants, KUMO_INPUT_VARIANTS } from "../input/input.ts";
import { PORTAL_STYLE } from "../tooltip/tooltip.ts";

export const KUMO_AUTOCOMPLETE_VARIANTS = {
  size: KUMO_INPUT_VARIANTS.size,
} as const;

export const KUMO_AUTOCOMPLETE_DEFAULT_VARIANTS = {
  size: "base",
} as const;

export type KumoAutocompleteSize = keyof typeof KUMO_AUTOCOMPLETE_VARIANTS.size;

export interface KumoAutocompleteVariantsProps {
  readonly size?: KumoAutocompleteSize | undefined;
}

export function autocompleteVariants({
  size = KUMO_AUTOCOMPLETE_DEFAULT_VARIANTS.size,
}: KumoAutocompleteVariantsProps = {}) {
  return cn(
    resolveVariant(
      KUMO_INPUT_VARIANTS.size,
      size,
      KUMO_AUTOCOMPLETE_DEFAULT_VARIANTS.size,
    ).classes,
  );
}

// Base UI's visually hidden input.
const HIDDEN_INPUT_STYLE =
  "clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0";

// --- Items ------------------------------------------------------------------

interface Known {
  readonly value: string;
  readonly label: string;
  readonly original: unknown;
  readonly group?: string | undefined;
}

const isGroup = (
  item: unknown,
): item is {
  readonly value: unknown;
  readonly items: ReadonlyArray<unknown>;
} =>
  typeof item === "object" &&
  item !== null &&
  Array.isArray((item as { items?: unknown }).items);

const known = (item: unknown, group?: string): Known => {
  if (typeof item === "object" && item !== null) {
    // Values and labels are strings or numbers.
    const record = item as { value?: string | number; label?: string | number };
    const value = String(record.value ?? record.label ?? "");
    return {
      value,
      label: String(record.label ?? record.value ?? ""),
      original: item,
      group,
    };
  }
  return { value: String(item), label: String(item), original: item, group };
};

// --- Root -------------------------------------------------------------------

const Side = Schema.Literals(["top", "bottom", "left", "right"]);
const Align = Schema.Literals(["start", "center", "end"]);

const AutocompleteMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Updated: { value: Schema.String },
});

const AutocompleteEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ChangedValue: { value: Schema.String },
});

const KumoAutocompleteRoot = Html.component({
  name: "KumoAutocomplete",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
    value: Schema.optional(Schema.String),
    defaultValue: Schema.String,
    items: Schema.Array(
      Schema.Struct({
        value: Schema.String,
        label: Schema.String,
        group: Schema.optional(Schema.String),
      }),
    ),
    disabled: Schema.Boolean,
    readOnly: Schema.Boolean,
    id: Schema.String,
    side: Side,
    align: Align,
    sideOffset: Schema.Number,
    alignOffset: Schema.Number,
  }),
  model: Schema.Struct({ open: Schema.Boolean, value: Schema.String }),
  message: AutocompleteMessage,
  events: AutocompleteEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.open ?? $.props.defaultOpen,
    value: $.props.value ?? $.props.defaultValue,
  }),
  update: {
    RequestedOpen: ($) =>
      $.evolve({ open: $.props.open === undefined ? true : $.model.open }).emit(
        AutocompleteEvents.ChangedOpen({ open: true }),
      ),
    RequestedClose: ($) =>
      $.evolve({
        open: $.props.open === undefined ? false : $.model.open,
      }).emit(AutocompleteEvents.ChangedOpen({ open: false })),
    Updated: ($, { value }) =>
      $.evolve({
        value: $.props.value === undefined ? value : $.model.value,
      }).emit(AutocompleteEvents.ChangedValue({ value })),
  },
  parts: (p, model) => {
    const props = p.props;
    return p.child(KitAutocomplete, {
      props: {
        open: props.open ?? model.open,
        value: props.value ?? model.value,
        items: props.items,
        disabled: props.disabled,
        readOnly: props.readOnly,
        id: props.id,
        side: props.side,
        align: props.align,
        sideOffset: props.sideOffset,
        alignOffset: props.alignOffset,
      },
      onEmit: {
        RequestedOpen: () => AutocompleteMessage.RequestedOpen(),
        RequestedClose: () => AutocompleteMessage.RequestedClose(),
        Updated: ({ value }) => AutocompleteMessage.Updated({ value }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      // The kit's `value` is the value-span part; the hidden input needs the text.
      parts: (autocomplete) => ({
        ...autocomplete,
        text: props.value ?? model.value,
      }),
    });
  },
});

type KitParts = Parameters<
  NonNullable<Parameters<typeof KumoAutocompleteRoot>[1]["view"]>
>[0];

// --- Public API -------------------------------------------------------------

/** Autocomplete props. Mirrors `@cloudflare/kumo`'s `AutocompleteProps`. */
export interface AutocompleteProps<M> {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly items: ReadonlyArray<unknown>;
  readonly value?: string | undefined;
  /** The initial input value when `value` isn't set. */
  readonly defaultValue?: string | undefined;
  /** The message to send when the text changes, typed or picked. */
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  readonly open?: boolean | undefined;
  /** Whether the popup starts open when `open` isn't set. */
  readonly defaultOpen?: boolean | undefined;
  /** The message to send when the popup opens or closes. */
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  /** The hidden input's name, for form submission. */
  readonly name?: string | undefined;
  readonly form?: string | undefined;
  /** The input's id. */
  readonly id?: string | undefined;
  /** `Autocomplete.InputGroup` and `Autocomplete.Content`, drawn with the autocomplete's parts. Must be pure. */
  readonly children: (autocomplete: AutocompleteParts) => PartsChildren<M>;
  readonly className?: string | undefined;
  readonly label?: string | undefined;
  readonly required?: boolean | undefined;
  readonly labelTooltip?: string | undefined;
  readonly description?: Children<M> | undefined;
  readonly error?:
    | string
    | { readonly message: Children<M>; readonly match: FieldErrorMatch }
    | undefined;
}

/**
 * What the parts draw with. `kit` is null while the root records `Content`'s
 * placement; `current` is the group being drawn, set by `List` before it
 * calls the consumer's function, so the parts it returns find it.
 */
export interface AutocompleteParts {
  readonly kit: KitParts | null;
  readonly hasError: boolean;
  readonly byValue: ReadonlyMap<string, Known>;
  readonly groups: ReadonlyMap<string, unknown>;
  readonly aria: Record<string, string | undefined>;
  readonly id: string;
  readonly recorded: { content: ContentProps };
  readonly current: {
    group?:
      | {
          readonly key: string;
          readonly items: ReadonlyArray<{ readonly value: string }>;
        }
      | undefined;
  };
}

const flatten = (children: unknown): ReadonlyArray<any> =>
  Array.isArray(children)
    ? children.flatMap(flatten)
    : children == null || typeof children === "boolean"
      ? []
      : [children];

const toValue = (item: unknown): string =>
  typeof item === "object" && item !== null
    ? String(
        (item as { value?: string | number; label?: string | number }).value ??
          (item as { label?: string | number }).label ??
          "",
      )
    : String(item);

const originalOf = (ac: AutocompleteParts, value: string) =>
  ac.byValue.get(value)?.original ?? value;

/** The input. */
const InputGroup = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: InputGroupProps = {},
) => {
  const { kit, aria } = ac;
  if (!kit) return null;
  return kit
    .input(
      h.input
        .attrs({
          placeholder: props.placeholder,
          "aria-label": props["aria-label"],
        })
        .class(
          cn(
            inputVariants({
              size: props.size ?? KUMO_AUTOCOMPLETE_DEFAULT_VARIANTS.size,
              variant: ac.hasError ? "error" : "default",
              focusIndicator: true,
            }),
            "w-full",
            props.className,
          ),
        ),
    )
    .attrs({
      "aria-labelledby": aria["aria-labelledby"],
      "aria-describedby": aria["aria-describedby"],
    });
};

/** One suggestion; `value` is the item it stands for. */
const Item = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: {
    readonly value: unknown;
    readonly children?: unknown;
    readonly className?: string | undefined;
  },
): View.Input<M, any> => {
  const { kit } = ac;
  if (!kit) return null;
  return kit
    .item({
      element: h.div
        .attrs({
          "data-kumo-component": "Autocomplete",
          "data-kumo-part": "item",
        })
        .class(
          cn(
            "group mx-1.5 grid cursor-pointer grid-cols-[1fr_16px] gap-2 rounded px-2 py-1.5 text-base",
            "data-highlighted:bg-kumo-tint data-selected:font-medium",
            props.className,
          ),
        ),
      value: toValue(props.value),
    })
    .children(
      h.div.class("col-start-1").children(props.children as any),
      h.span
        .class("col-start-2 hidden items-center group-data-selected:flex")
        .children(Icon(h, CheckIcon, { size: 14 })),
    );
};

/** The filtered suggestions: `children` draws one item, or one group `{ value, items }`. */
const List = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: {
    readonly children?: (item: any) => unknown;
    readonly className?: string | undefined;
  },
) => {
  const { kit } = ac;
  if (!kit) return null;
  const render = props.children;
  const rows = kit.groups.flatMap((group): ReadonlyArray<unknown> => {
    const original =
      group.key === undefined ? undefined : ac.groups.get(group.key);
    if (group.key === undefined || original === undefined) {
      return group.items.map((item) => render?.(originalOf(ac, item.value)));
    }
    ac.current.group = { key: group.key, items: group.items };
    const drawn = render?.(original);
    ac.current.group = undefined;
    return [drawn];
  });
  return kit
    .list(
      h.div.class(
        cn(
          "min-h-0 flex-1 scroll-pt-2 scroll-pb-2 overflow-y-auto overscroll-contain",
          props.className,
        ),
      ),
    )
    .children(...(rows as Array<View.Input<M, any>>));
};

/** A group, drawn by `List`'s function for a group item. */
const Group = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: { readonly children?: unknown },
) => {
  const { kit, current } = ac;
  if (!kit || !current.group) return null;
  return kit
    .group({
      element: h.div.class(
        "mt-2 border-t border-kumo-line pt-2 first:mt-0 first:border-t-0 first:pt-0",
      ),
      group: current.group.key,
    })
    .children(...flatten(props.children));
};

const GroupLabel = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: {
    readonly children?: unknown;
    readonly className?: string | undefined;
  },
) => {
  const { kit, current } = ac;
  if (!kit || !current.group) return null;
  return kit
    .groupLabel({
      element: h.div.class(
        cn("mx-1.5 px-2 py-1.5 text-sm text-kumo-strong", props.className),
      ),
      group: current.group.key,
    })
    .children(props.children as any);
};

/** The group's filtered suggestions: `children` draws one. */
const Collection = <M>(
  _h: Html.H<M>,
  ac: AutocompleteParts,
  props: { readonly children: (item: any) => unknown },
) =>
  ac.kit && ac.current.group
    ? (ac.current.group.items.map((item) =>
        props.children(originalOf(ac, item.value)),
      ) as Array<View.Input<M, any>>)
    : null;

const Separator = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: { readonly className?: string | undefined } = {},
) =>
  ac.kit
    ? ac.kit.separator(
        h.div.class(cn("mx-0 my-1 h-px bg-kumo-line", props.className)),
      )
    : null;

const Empty = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: {
    readonly children?: unknown;
    readonly className?: string | undefined;
  } = {},
) =>
  ac.kit
    ? ac.kit.empty(h.div.class(props.className)).children(props.children as any)
    : null;

/** The popup. */
const Content = <M>(
  h: Html.H<M>,
  ac: AutocompleteParts,
  props: ContentProps = {},
) => {
  const { kit } = ac;
  if (!kit) {
    ac.recorded.content = props;
    return null;
  }
  if (!kit.open && !kit.mounted) return null;
  return h.div
    .attrs({ id: `${ac.id}-portal`, "data-base-ui-portal": "" })
    .attr("style", PORTAL_STYLE)
    .children(
      kit
        .positioner(h.div.class("outline-none"))
        // The browser's popover box: reset it, as the kit asks.
        .style({
          width: "max-content",
          overflow: "visible",
          padding: "0",
          border: "0",
          background: "transparent",
          color: "inherit",
        } as Html.Style)
        .children(
          kit
            .popup(
              h.div.class(
                cn(
                  "flex flex-col",
                  "max-h-[min(var(--available-height),24rem)] max-w-(--available-width) min-w-(--anchor-width) py-1.5",
                  "bg-kumo-control text-kumo-default",
                  "rounded-lg shadow-lg ring ring-kumo-line",
                  kit.items.length === 0 && "hidden",
                  props.className,
                ),
              ),
            )
            .children(...flatten(props.children)),
        ),
    );
};

const Root = <M>(h: Html.H<M>, props: AutocompleteProps<M>) => {
  const knownItems: Array<Known> = [];
  const groups = new Map<string, unknown>();
  for (const item of props.items) {
    if (isGroup(item)) {
      const key = String(item.value);
      groups.set(key, item);
      for (const child of item.items) knownItems.push(known(child, key));
    } else knownItems.push(known(item));
  }
  const byValue = new Map(knownItems.map((item) => [item.value, item]));

  const hint = scopedHint(h, "autocomplete", props.name, props.label);
  const key = props.key ?? hintKey(hint);
  const id = props.id ?? autoId(h, "autocomplete-input", hint);
  const hasError = Boolean(props.error);
  const makeParts = (
    kit: KitParts | null,
    aria: Record<string, string | undefined>,
  ): AutocompleteParts => ({
    kit,
    hasError,
    byValue,
    groups,
    aria,
    id,
    recorded: { content: {} },
    current: {},
  });
  const recording = makeParts(null, {});
  props.children(recording);
  const contentProps = recording.recorded.content;
  const error = props.error
    ? typeof props.error === "string"
      ? { message: props.error, match: true as const }
      : props.error
    : undefined;

  const draw = (kit: KitParts, aria: Record<string, string | undefined>) => {
    return [
      ...flatten(props.children(makeParts(kit, aria))),
      h.input
        .attrs({
          id: props.name ? undefined : `${id}-hidden-input`,
          name: props.name,
          form: props.form,
          // Kumo gives `required` to the Field only, not to Base UI.
          disabled: props.disabled ? "" : undefined,
          style: HIDDEN_INPUT_STYLE,
          tabindex: "-1",
          "aria-hidden": "true",
          "aria-describedby": aria["aria-describedby"],
        })
        .value(kit.text),
    ];
  };

  const control = (aria: Record<string, string | undefined>) =>
    KumoAutocompleteRoot(h, {
      key,
      props: {
        ...(props.open !== undefined ? { open: props.open } : {}),
        defaultOpen: Boolean(props.defaultOpen),
        ...(props.value !== undefined ? { value: props.value } : {}),
        defaultValue: props.defaultValue ?? "",
        items: knownItems.map((item) => ({
          value: item.value,
          label: item.label,
          ...(item.group !== undefined ? { group: item.group } : {}),
        })),
        disabled: Boolean(props.disabled),
        readOnly: Boolean(props.readOnly),
        id,
        side: contentProps.side ?? "bottom",
        align: contentProps.align ?? "start",
        sideOffset: contentProps.sideOffset ?? 4,
        alignOffset: contentProps.alignOffset ?? 0,
      },
      onEmit: {
        ChangedOpen: ({ open }: { open: boolean }) =>
          props.onOpenChange?.(open),
        ChangedValue: ({ value }: { value: string }) =>
          props.onValueChange?.(value),
      },
      view: restartScopedKeys(h, (kit) => fragment(h, ...draw(kit, aria))),
    });

  if (props.label) {
    return Field(h, {
      label: props.label,
      required: props.required,
      labelTooltip: props.labelTooltip,
      description: props.description,
      error,
      controlId: id,
      children: (aria) => control({ ...aria }),
    });
  }
  return control({});
};

interface InputGroupProps extends KumoAutocompleteVariantsProps {
  readonly placeholder?: string | undefined;
  readonly className?: string | undefined;
  readonly "aria-label"?: string | undefined;
}

interface ContentProps {
  readonly children?: unknown;
  readonly className?: string | undefined;
  readonly side?: "top" | "bottom" | "left" | "right" | undefined;
  /** @default "start" */
  readonly align?: "start" | "center" | "end" | undefined;
  /** @default 4 */
  readonly sideOffset?: number | undefined;
  readonly alignOffset?: number | undefined;
}

/** An input that suggests completions from a list as the user types. */
export const Autocomplete = Object.assign(Root, {
  InputGroup,
  Content,
  Item,
  GroupLabel,
  Group,
  Separator,
  List,
  Empty,
  Collection,
});
