/**
 * Combobox, on the kit's headless `Combobox`.
 *
 * ```ts
 * Combobox(h, {
 *   items: ["Apple", "Banana"],
 *   children: (combobox) => [
 *     Combobox.TriggerInput(h, combobox, { placeholder: "Please select" }),
 *     Combobox.Content(h, combobox, {
 *       children: [
 *         Combobox.Empty(h, combobox),
 *         Combobox.List(h, combobox, {
 *           children: (item) => Combobox.Item(h, combobox, { value: item, children: item }),
 *         }),
 *       ],
 *     }),
 *   ],
 * })
 * ```
 *
 * As in DropdownMenu, React's compound parts become functions of the root's
 * parts. The root calls `children` once with recording parts, to learn the
 * trigger (`TriggerValue` puts the input in the popup) and `Content`'s
 * placement, then again with the kit's parts; `children` must be pure.
 * `List` and `Collection` take a function of an item, as in Kumo. Items are
 * strings, `{ value, label }` objects, or groups `{ value, items }`;
 * `onValueChange` receives the items themselves. A `KumoCombobox` instance
 * holds Base UI's uncontrolled state (`defaultOpen`, `defaultValue`, the
 * input's text).
 *
 * DOM differences from Base UI:
 * - the portal is drawn inside the root as a top-layer popover, in a
 *   `data-base-ui-portal` div (see tooltip.ts), without focus guards or
 *   the end Dismiss span;
 * - the kit's `data-combobox-*` wiring attributes;
 * - chips hold the kit's visually hidden "removed" live region;
 * - the hidden input is drawn here, like Base UI's, instead of the kit's.
 */
import { Effect, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Combobox as KitCombobox } from "effect/ui/kit";
import { Icon } from "../../icons/icon.ts";
import { CaretUpDownIcon } from "../../icons/phosphor/CaretUpDown.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { XIcon } from "../../icons/phosphor/X.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { hintKey, restartScopedKeys, scopedHint } from "../../utils/scoped-key.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children, PartsChildren } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { Field, type FieldErrorMatch } from "../field/field.ts";
import { inputVariants, KUMO_INPUT_VARIANTS } from "../input/input.ts";
import {
  TOOLBAR_CONTENTS_STYLES,
  type ToolbarItem,
  type ToolbarRenderProps,
} from "../toolbar/toolbar.ts";
import { PORTAL_STYLE } from "../tooltip/tooltip.ts";

export const KUMO_COMBOBOX_VARIANTS = {
  size: KUMO_INPUT_VARIANTS.size,
  inputSide: {
    right: {
      classes: "",
      description: "Input positioned inline to the right of chips",
    },
    top: { classes: "", description: "Input positioned above chips" },
  },
} as const;

export const KUMO_COMBOBOX_DEFAULT_VARIANTS = {
  size: "base",
  inputSide: "right",
} as const;

export type KumoComboboxSize = keyof typeof KUMO_COMBOBOX_VARIANTS.size;
export type KumoComboboxInputSide =
  keyof typeof KUMO_COMBOBOX_VARIANTS.inputSide;

export interface KumoComboboxVariantsProps {
  readonly size?: KumoComboboxSize | undefined;
  readonly inputSide?: KumoComboboxInputSide | undefined;
}

export function comboboxVariants({
  inputSide = KUMO_COMBOBOX_DEFAULT_VARIANTS.inputSide,
}: KumoComboboxVariantsProps = {}) {
  return cn(
    resolveVariant(
      KUMO_COMBOBOX_VARIANTS.inputSide,
      inputSide,
      KUMO_COMBOBOX_DEFAULT_VARIANTS.inputSide,
    ).classes,
  );
}

export type ComboboxInputSide = KumoComboboxInputSide;
export type ComboboxSize = KumoComboboxSize;

const triggerValueIconStyles: Record<
  KumoComboboxSize,
  { padding: string; iconSize: number; iconRight: string }
> = {
  xs: { padding: "pr-5", iconSize: 12, iconRight: "right-1" },
  sm: { padding: "pr-6", iconSize: 14, iconRight: "right-1.5" },
  base: { padding: "pr-8", iconSize: 16, iconRight: "right-2" },
  lg: { padding: "pr-10", iconSize: 18, iconRight: "right-3" },
};

const triggerInputIconStyles: Record<
  KumoComboboxSize,
  { padding: string; iconSize: number; clearRight: string; caretRight: string }
> = {
  xs: {
    padding: "pr-7",
    iconSize: 12,
    clearRight: "right-5",
    caretRight: "right-1",
  },
  sm: {
    padding: "pr-9",
    iconSize: 14,
    clearRight: "right-6",
    caretRight: "right-1.5",
  },
  base: {
    padding: "pr-12",
    iconSize: 16,
    clearRight: "right-8",
    caretRight: "right-2",
  },
  lg: {
    padding: "pr-14",
    iconSize: 18,
    clearRight: "right-9",
    caretRight: "right-3",
  },
};

const sizeToMinHeight: Record<KumoComboboxSize, string> = {
  xs: "min-h-5",
  sm: "min-h-6.5",
  base: "min-h-9",
  lg: "min-h-10",
};

// Base UI's visually hidden input.
const DISMISS_STYLE =
  "clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:-1px;position:absolute";

const HIDDEN_INPUT_STYLE =
  "clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0";

// --- Items ------------------------------------------------------------------

/** An item: a string, or an object with a `value` and a `label`. */
export type ComboboxItemValue =
  | string
  | {
      readonly value: unknown;
      readonly label?: string | undefined;
      readonly [key: string]: unknown;
    };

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

// Base UI compares an object item by reference, then by `value`.
const toValue = (item: unknown): string =>
  typeof item === "object" && item !== null
    ? String((item as { value?: string | number }).value ?? "")
    : String(item);

// --- Root -------------------------------------------------------------------

const Side = Schema.Literals(["top", "bottom", "left", "right"]);
const Align = Schema.Literals(["start", "center", "end"]);
const Value = Schema.NullOr(
  Schema.Union([Schema.String, Schema.Array(Schema.String)]),
);

const ComboboxMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Value },
  RequestedInputValue: { inputValue: Schema.String },
});

const ComboboxEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ChangedValue: { value: Value },
  ChangedInputValue: { inputValue: Schema.String },
});

const KumoComboboxRoot = Html.component({
  name: "KumoCombobox",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
    controlled: Schema.Boolean,
    value: Value,
    inputValue: Schema.optional(Schema.String),
    defaultInputValue: Schema.String,
    multiple: Schema.Boolean,
    items: Schema.Array(
      Schema.Struct({
        value: Schema.String,
        label: Schema.String,
        disabled: Schema.optional(Schema.Boolean),
        group: Schema.optional(Schema.String),
      }),
    ),
    disabled: Schema.Boolean,
    readOnly: Schema.Boolean,
    inputInPopup: Schema.Boolean,
    id: Schema.String,
    side: Side,
    align: Align,
    sideOffset: Schema.Number,
    alignOffset: Schema.Number,
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    value: Value,
    inputValue: Schema.String,
  }),
  message: ComboboxMessage,
  events: ComboboxEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.open ?? $.props.defaultOpen,
    value: $.props.value,
    inputValue: $.props.inputValue ?? $.props.defaultInputValue,
  }),
  update: {
    RequestedOpen: ($) =>
      $.evolve({ open: $.props.open === undefined ? true : $.model.open }).emit(
        ComboboxEvents.ChangedOpen({ open: true }),
      ),
    RequestedClose: ($) =>
      $.evolve({
        open: $.props.open === undefined ? false : $.model.open,
      }).emit(ComboboxEvents.ChangedOpen({ open: false })),
    Picked: ($, { value }) =>
      $.evolve({ value: $.props.controlled ? $.model.value : value }).emit(
        ComboboxEvents.ChangedValue({ value }),
      ),
    RequestedInputValue: ($, { inputValue }) =>
      $.evolve({
        inputValue:
          $.props.inputValue === undefined ? inputValue : $.model.inputValue,
      }).emit(ComboboxEvents.ChangedInputValue({ inputValue })),
  },
  parts: (p, model) => {
    const props = p.props;
    return p.child(KitCombobox, {
      props: {
        open: props.open ?? model.open,
        inputValue: props.inputValue ?? model.inputValue,
        items: props.items,
        value: (props.controlled ? props.value : model.value) as never,
        multiple: props.multiple,
        disabled: props.disabled,
        readOnly: props.readOnly,
        inputInPopup: props.inputInPopup,
        id: props.id,
        side: props.side,
        align: props.align,
        sideOffset: props.sideOffset,
        alignOffset: props.alignOffset,
      },
      onEmit: {
        RequestedOpen: () => ComboboxMessage.RequestedOpen(),
        RequestedClose: () => ComboboxMessage.RequestedClose(),
        Picked: ({ value }) =>
          ComboboxMessage.Picked({ value: value as typeof Value.Type }),
        RequestedInputValue: ({ inputValue }) =>
          ComboboxMessage.RequestedInputValue({ inputValue }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      // Base UI's start Dismiss span: a visually hidden close button before
      // an inline input while the popup is open.
      parts: (combobox) => ({
        ...combobox,
        dismiss: p.part("span", (b) =>
          b
            .attrs({
              role: "button",
              "aria-label": "Dismiss",
              style: DISMISS_STYLE,
            })
            .on("click", ComboboxMessage.RequestedClose()),
        ),
      }),
    });
  },
});

type KitParts = Parameters<
  NonNullable<Parameters<typeof KumoComboboxRoot>[1]["view"]>
>[0];

/**
 * The kit cancels the `mousedown` on the trigger, so the press doesn't take
 * focus from the input. With the input in the popup, Chromium then treats
 * the focus the kit moves into the popup as `:focus-visible`. As Select's
 * and DropdownMenu's `PointerFocus` do, this moves it again without the
 * ring on `mouseup`. TODO: share once the forms and overlays PRs land.
 */
const PointerFocus = Mount.makeStream(
  "KumoComboboxPointerFocus",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const controller = new AbortController();
          node.addEventListener(
            "mouseup",
            () => {
              const id = node.getAttribute("aria-controls");
              const popup = id ? node.ownerDocument.getElementById(id) : null;
              const active = node.ownerDocument
                .activeElement as HTMLElement | null;
              if (popup && active && popup.contains(active)) {
                active.focus({
                  preventScroll: true,
                  focusVisible: false,
                } as FocusOptions);
              }
            },
            { signal: controller.signal },
          );
          return controller;
        }),
        (controller) => Effect.sync(() => controller.abort()),
      ),
    ),
);

/**
 * Base UI's `markOthers` while an inline-input popup is open: every element
 * outside the combobox, except live regions, gets `aria-hidden` until it
 * closes. The combobox's own buttons get theirs in the view.
 */
const HideOthers = Mount.makeStream(
  "KumoComboboxHideOthers",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const body = node.ownerDocument.body;
          const keep = [
            node,
            ...Array.from(body.querySelectorAll<HTMLElement>("[aria-live]")),
          ];
          const hidden: Array<Element> = [];
          const walk = (parent: Element) => {
            for (const child of Array.from(parent.children)) {
              if (keep.includes(child as HTMLElement)) continue;
              if (keep.some((element) => child.contains(element))) walk(child);
              else if (
                child.getAttribute("aria-hidden") === null ||
                child.getAttribute("aria-hidden") === "false"
              ) {
                child.setAttribute("aria-hidden", "true");
                hidden.push(child);
              }
            }
          };
          walk(body);
          return hidden;
        }),
        (hidden) =>
          Effect.sync(() => {
            for (const element of hidden)
              element.removeAttribute("aria-hidden");
          }),
      ),
    ),
);

// --- Public API -------------------------------------------------------------

/** Combobox props. Mirrors `@cloudflare/kumo`'s `ComboboxProps`. */
export interface ComboboxProps<M> extends KumoComboboxVariantsProps {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly items: ReadonlyArray<unknown>;
  readonly value?: unknown;
  readonly defaultValue?: unknown;
  readonly onValueChange?: ((value: any) => M | undefined) | undefined;
  readonly inputValue?: string | undefined;
  readonly defaultInputValue?: string | undefined;
  readonly onInputValueChange?: ((value: string) => M | undefined) | undefined;
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly multiple?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly name?: string | undefined;
  readonly form?: string | undefined;
  readonly id?: string | undefined;
  /** The trigger and `Combobox.Content`, drawn with the combobox's parts. Must be pure. */
  readonly children: (combobox: ComboboxParts) => PartsChildren<M>;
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
 * What the parts draw with. `kit` is null while the root records which
 * trigger and placement its children use; `current` is the group or chip
 * being drawn, set by `List` and `TriggerMultipleWithInput` before they call
 * the consumer's function, so the parts it returns find it.
 */
export interface ComboboxParts {
  readonly kit: KitParts | null;
  readonly size: KumoComboboxSize;
  readonly hasError: boolean;
  readonly byValue: ReadonlyMap<string, Known>;
  readonly groups: ReadonlyMap<string, unknown>;
  readonly aria: Record<string, string | undefined>;
  readonly id: string;
  readonly recorded: {
    inputInPopup: boolean;
    content: ContentProps;
    /** Values of items drawn with `disabled`. */
    disabled: Set<string>;
    inputRender?: ToolbarItem<any> | undefined;
  };
  /** Draws `Combobox.TriggerInput`'s input, set by its `render`. */
  readonly drawInput?: ((props: ToolbarRenderProps<any>) => any) | undefined;
  readonly current: {
    group?:
      | {
          readonly key: string;
          readonly items: ReadonlyArray<{ readonly value: string }>;
        }
      | undefined;
    chip?: string | undefined;
  };
}

interface Drawn<M> extends ComboboxParts {
  readonly h: Html.H<M>;
  readonly kit: KitParts;
}

const flatten = (children: unknown): ReadonlyArray<any> =>
  Array.isArray(children)
    ? children.flatMap(flatten)
    : children == null || typeof children === "boolean"
      ? []
      : [children];

const originalOf = (cb: ComboboxParts, value: string) =>
  cb.byValue.get(value)?.original ?? value;

/** One option; `value` is the item it stands for. */
const Item = <M>(
  h: Html.H<M>,
  cb: ComboboxParts,
  props: {
    readonly value: unknown;
    readonly children?: unknown;
    readonly className?: string | undefined;
    /** Shown but can't be picked. */
    readonly disabled?: boolean | undefined;
  },
): View.Input<M, any> => {
  const { kit } = cb;
  const value = toValue(props.value);
  if (!kit) {
    if (props.disabled) cb.recorded.disabled.add(value);
    return null;
  }
  return kit
    .item({
      element: h.div
        .attrs({ "data-kumo-component": "Combobox", "data-kumo-part": "item" })
        .class(
          cn(
            "group mx-1.5 grid grid-cols-[1fr_16px] gap-2 rounded px-2 py-1.5 text-base",
            "cursor-pointer data-highlighted:bg-kumo-tint",
            "data-[disabled]:cursor-not-allowed data-[disabled]:text-kumo-subtle data-[disabled]:opacity-60 data-[disabled]:data-highlighted:bg-transparent",
            props.className,
          ),
        ),
      value,
    })
    .children(
      h.div.class("col-start-1").children(props.children as any),
      kit
        .itemIndicator({
          element: h.span.class("col-start-2 flex items-center"),
          value,
        })
        ?.children(Icon(h, CheckIcon, { size: "1em" as never })),
    );
};

/** The filtered items: `children` draws one item, or one group `{ value, items }`. */
const List = <M>(
  h: Html.H<M>,
  cb: ComboboxParts,
  props: {
    readonly children?: (item: any) => unknown;
    readonly className?: string | undefined;
  },
) => {
  const { kit } = cb;
  const render = props.children;
  if (!kit) {
    // Draws every item once while the root records, for `disabled` items.
    for (const item of cb.byValue.values())
      if (item.group === undefined) render?.(item.original);
    for (const [key, original] of cb.groups) {
      cb.current.group = {
        key,
        items: (original as { items: ReadonlyArray<unknown> }).items.map(
          (item) => ({ value: toValue(item) }),
        ),
      };
      render?.(original);
      cb.current.group = undefined;
    }
    return null;
  }
  const rows = kit.groups.flatMap((group): ReadonlyArray<unknown> => {
    const original =
      group.key === undefined ? undefined : cb.groups.get(group.key);
    if (group.key === undefined || original === undefined) {
      return group.items.map((item) => render?.(originalOf(cb, item.value)));
    }
    cb.current.group = { key: group.key, items: group.items };
    const drawn = render?.(original);
    cb.current.group = undefined;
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
  cb: ComboboxParts,
  props: { readonly children?: unknown },
) => {
  const { kit, current } = cb;
  if (!kit || !current.group) return null;
  return kit
    .group({
      element: h.div.class(
        "mt-2 border-t border-kumo-hairline pt-2 first:mt-0 first:border-t-0 first:pt-0",
      ),
      group: current.group.key,
    })
    .children(...flatten(props.children));
};

const GroupLabel = <M>(
  h: Html.H<M>,
  cb: ComboboxParts,
  props: {
    readonly children?: unknown;
    readonly className?: string | undefined;
  },
) => {
  const { kit, current } = cb;
  if (!kit || !current.group) return null;
  return kit
    .groupLabel({
      element: h.div.class(
        cn("mx-1.5 px-2 py-1.5 text-sm text-kumo-subtle", props.className),
      ),
      group: current.group.key,
    })
    .children(props.children as any);
};

/** The group's filtered items: `children` draws one. */
const Collection = <M>(
  _h: Html.H<M>,
  cb: ComboboxParts,
  props: { readonly children: (item: any) => unknown },
) =>
  cb.current.group
    ? (cb.current.group.items.map((item) =>
        props.children(originalOf(cb, item.value)),
      ) as Array<View.Input<M, any>>)
    : null;

/** The search input inside the popup, with `TriggerValue`. */
const Input = <M>(
  h: Html.H<M>,
  cb: ComboboxParts,
  props: {
    readonly placeholder?: string | undefined;
    readonly className?: string | undefined;
    readonly "aria-label"?: string | undefined;
  } = {},
) =>
  cb.kit
    ? cb.kit.input(
        h.input
          .attrs({
            placeholder: props.placeholder,
            "aria-label": props["aria-label"],
          })
          .class(
            cn(
              inputVariants(),
              "mx-0 -mt-1.5 w-full shrink-0 rounded-b-none first:mb-2",
              props.className,
            ),
          ),
      )
    : null;

const Empty = <M>(
  h: Html.H<M>,
  cb: ComboboxParts,
  props: { readonly children?: unknown } = {},
) =>
  cb.kit
    ? cb.kit
        .empty(
          h.div.class(
            cn(
              "mx-1.5 shrink-0 px-4 py-2 text-[0.925rem] leading-4 text-kumo-subtle empty:m-0 empty:p-0",
            ),
          ),
        )
        .children((props.children ?? "No labels found.") as any)
    : null;

/** A selected item's chip, drawn by `TriggerMultipleWithInput`'s `renderItem`. */
const Chip = <M>(
  h: Html.H<M>,
  cb: ComboboxParts,
  props: {
    readonly children?: unknown;
    readonly removeLabel?: string | undefined;
  } = {},
) => {
  const { kit, current } = cb;
  if (!kit || current.chip === undefined) return null;
  const value = current.chip;
  return (
    kit
      .chip({
        element: h.div.class(
          cn(
            "flex items-center gap-2.5",
            "h-6 pr-[3px] pl-2",
            "rounded-sm ring-1 ring-kumo-hairline",
            "bg-kumo-overlay",
            "text-sm",
          ),
        ),
        value,
      })
      // Base UI's chips have no `aria-keyshortcuts`.
      .attr("aria-keyshortcuts", undefined)
      .children(
        props.children as any,
        kit
          .chipRemove({
            element: h.button
              .attrs({
                "data-kumo-component": "Combobox",
                "data-kumo-part": "chip-remove",
                "aria-label": props.removeLabel ?? "Remove",
              })
              .class(
                cn(
                  "cursor-pointer rounded-md p-1 hover:bg-kumo-fill-hover",
                  "flex bg-transparent",
                ),
              ),
            value,
          })
          .attr("aria-disabled", kit.disabled ? "true" : "false")
          .children(Icon(h, XIcon, { size: 10 })),
      )
  );
};

/** The popup. */
const Content = <M>(
  h: Html.H<M>,
  cb: ComboboxParts,
  props: ContentProps = {},
) => {
  const { kit } = cb;
  if (!kit) {
    cb.recorded.content = props;
    return null;
  }
  if (!kit.open && !kit.mounted) return null;
  return h.div
    .attrs({ id: `${cb.id}-portal`, "data-base-ui-portal": "" })
    .attr("style", PORTAL_STYLE)
    .children(
      kit
        .positioner(h.div)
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
                  "bg-kumo-base text-kumo-default",
                  "rounded-lg shadow-lg ring ring-kumo-line",
                  "outline-hidden",
                  props.className,
                ),
              ),
            )
            .children(...flatten(props.children)),
        ),
    );
};

const drawTriggerInput = <M>(d: Drawn<M>, props: any) => {
  const { h, kit, size, hasError, aria } = d;
  const styles = triggerInputIconStyles[size];
  const inputAttrs = {
    placeholder: props.placeholder,
    "aria-label": props["aria-label"],
  };
  const inputClassName = cn(
    inputVariants({ size, variant: hasError ? "error" : "default" }),
    "w-full",
    styles.padding,
    "disabled:cursor-not-allowed",
  );
  return h.div
    .class(
      cn(
        "relative inline-block w-full",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
        props.className,
      ),
    )
    .children(
      kit.open ? kit.dismiss(h.span) : null,
      kit
        .input(
          d.drawInput
            ? d.drawInput({ className: inputClassName, attrs: inputAttrs })
            : h.input.attrs(inputAttrs).class(inputClassName),
        )
        .attrs({
          "aria-labelledby": aria["aria-labelledby"],
          "aria-describedby": aria["aria-describedby"],
        }),
      kit
        .clear({
          element: h.button
            .attrs({
              "data-kumo-component": "Combobox",
              "data-kumo-part": "clear",
              "aria-label": props.clearLabel ?? "Clear selection",
              // Base UI hides everything but the input and popup while open.
              "aria-hidden": kit.open ? "true" : undefined,
            })
            .class(
              cn(
                "absolute top-1/2 flex -translate-y-1/2 cursor-pointer bg-transparent p-0",
                "data-[disabled]:pointer-events-none data-[disabled]:opacity-0",
                styles.clearRight,
              ),
            ),
        })
        ?.children(Icon(h, XIcon, { size: styles.iconSize })),
      kit
        .trigger(
          h.button
            .attrs({
              "data-kumo-component": "Combobox",
              "data-kumo-part": "trigger",
              "aria-label": props.showOptionsLabel ?? "Show options",
            })
            .class(
              cn(
                "absolute top-1/2 flex -translate-y-1/2 cursor-pointer items-center justify-center text-kumo-subtle",
                "m-0 bg-transparent p-0",
                styles.caretRight,
              ),
            ),
        )
        .attrs({
          "aria-labelledby": aria["aria-labelledby"],
          "aria-describedby": aria["aria-describedby"],
          "aria-hidden": kit.open ? "true" : undefined,
          // Inside a toolbar, Base UI's buttons write `aria-disabled`.
          "aria-disabled": d.drawInput
            ? kit.disabled
              ? "true"
              : "false"
            : undefined,
        })
        .children(
          kit
            .icon(h.span.class("flex items-center"))
            .attr("data-popup-open", undefined)
            .children(
              Icon(h, CaretUpDownIcon, {
                size: styles.iconSize,
                className: "fill-current",
              }),
            ),
        ),
    );
};

const drawTriggerValue = <M>(d: Drawn<M>, props: any) => {
  const { h, kit, size, hasError, aria } = d;
  const styles = triggerValueIconStyles[size];
  const selected = kit.selectedItems.map(
    (item) => d.byValue.get(item.value)?.original ?? item.value,
  );
  const [first] = selected;
  const content =
    selected.length === 0
      ? props.placeholder
      : typeof props.children === "function"
        ? props.children(kit.multiple ? selected : first)
        : (props.children ??
          kit.selectedItems.map((item) => item.label).join(", "));
  return kit
    .trigger(
      h.button
        .attrs({
          tabindex: "0",
          "data-kumo-component": "Combobox",
          "data-kumo-part": "trigger",
          "aria-label": props["aria-label"],
        })
        .class(
          cn(
            inputVariants({ size, variant: hasError ? "error" : "default" }),
            "relative flex items-center",
            "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
            "data-[placeholder]:text-kumo-placeholder",
            styles.padding,
            props.className,
          ),
        ),
    )
    .attrs({
      "aria-labelledby": aria["aria-labelledby"],
      "aria-describedby": aria["aria-describedby"],
    })
    .onMount(PointerFocus({}))
    .children(
      content as any,
      kit
        .icon(
          h.span.class(
            cn(
              "absolute top-1/2 flex -translate-y-1/2 items-center text-kumo-subtle",
              styles.iconRight,
            ),
          ),
        )
        .attr("data-popup-open", undefined)
        .children(
          Icon(h, CaretUpDownIcon, {
            size: styles.iconSize,
            className: "fill-current",
          }),
        ),
    );
};

/**
 * Base UI's bare `Combobox.Trigger`, rendered as `render` (such as
 * `Button(h, {...})`, with its content). Without `render`, a plain button
 * around `children`.
 */
const drawTrigger = <M>(d: Drawn<M>, props: TriggerProps<M>) => {
  const { h, kit, aria } = d;
  const element = props.render
    ? props.className
      ? (props.render as any).attr(
          "class",
          cn((props.render as any).elementAttrs?.class, props.className),
        )
      : props.render
    : h.button
        .attr("type", "button")
        .class(props.className ?? "")
        .children(props.children as any);
  return kit
    .trigger((element as any).attrs({ "aria-label": props["aria-label"] }))
    .attrs({
      tabindex: "0",
      "aria-labelledby": aria["aria-labelledby"],
      "aria-describedby": aria["aria-describedby"],
    })
    .onMount(PointerFocus({}));
};

/**
 * Base UI's `Combobox.Value`: the selected value's content, with no element
 * of its own. `children` replaces it, or draws it from the selected value.
 */
const ValuePart = <M>(
  _h: Html.H<M>,
  cb: ComboboxParts,
  props: {
    readonly children?: unknown;
    readonly placeholder?: string | undefined;
  } = {},
): any => {
  const { kit } = cb;
  if (!kit) return null;
  const selected = kit.selectedItems.map(
    (item) => cb.byValue.get(item.value)?.original ?? item.value,
  );
  const [first] = selected;
  if (typeof props.children === "function")
    return props.children(kit.multiple ? selected : (first ?? null));
  if (props.children !== undefined) return props.children;
  return selected.length === 0
    ? (props.placeholder ?? null)
    : kit.selectedItems.map((item) => item.label).join(", ");
};

const drawTriggerMultiple = <M>(d: Drawn<M>, props: any) => {
  const { h, kit, size, hasError, aria } = d;
  const inputSide = props.inputSide ?? "right";
  const input = (className: string) =>
    kit
      .input(
        h.input
          .attrs({
            placeholder: props.placeholder,
            "aria-label": props["aria-label"],
          })
          .class(className),
      )
      .attrs({
        "aria-labelledby": props["aria-labelledby"] ?? aria["aria-labelledby"],
        "aria-describedby":
          props["aria-describedby"] ?? aria["aria-describedby"],
      });
  const chips = kit.selectedItems.map((item) => {
    d.current.chip = item.value;
    const chip = props.renderItem?.(originalOf(d, item.value));
    d.current.chip = undefined;
    return chip as View.Input<M, any>;
  });
  return kit
    .inputGroup(
      h.div
        .attrs({
          "data-kumo-component": "Combobox",
          "data-kumo-part": "trigger-multiple",
        })
        .class(
          cn(
            inputVariants({
              size,
              variant: hasError ? "error" : "default",
              parentFocusIndicator: true,
            }),
            "flex cursor-text flex-col",
            "px-1.5 py-1",
            sizeToMinHeight[size],
            "h-auto",
            "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
            props.className,
          ),
        ),
    )
    .children(
      kit
        .chips(h.div.class("flex flex-1 flex-col gap-1"))
        // Base UI's Chips is a toolbar only while it holds chips.
        .attr("role", chips.length > 0 ? "toolbar" : undefined)
        .children(
          inputSide === "top"
            ? input("w-full border-0 bg-transparent px-2 py-1 outline-none")
            : null,
          h.div
            .class("flex flex-1 flex-wrap items-center gap-1.5")
            .children(
              ...chips,
              inputSide === "right"
                ? input(
                    "min-w-[100px] flex-1 border-0 bg-transparent px-2 py-1 outline-none",
                  )
                : null,
            ),
        ),
    );
};

const part =
  <P>(
    draw: <M>(d: Drawn<M>, props: P) => unknown,
    record?: (cb: ComboboxParts, props: P) => void,
  ) =>
  <M>(h: Html.H<M>, cb: ComboboxParts, props: P) => {
    if (!cb.kit) {
      record?.(cb, props);
      return null;
    }
    return draw({ ...cb, h, kit: cb.kit }, props) as View.Input<M, any>;
  };

const drawRoot = <M>(
  h: Html.H<M>,
  props: ComboboxProps<M>,
  drawInput?: (props: ToolbarRenderProps<M>) => any,
): any => {
  const size = props.size ?? KUMO_COMBOBOX_DEFAULT_VARIANTS.size;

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
  const toKit = (value: unknown): typeof Value.Type => {
    if (value == null) return null;
    if (props.multiple) return (value as ReadonlyArray<unknown>).map(toValue);
    return toValue(value);
  };
  const fromKit = (value: typeof Value.Type): unknown => {
    if (value === null) return props.multiple ? [] : null;
    if (typeof value === "string") return byValue.get(value)?.original ?? value;
    return value.map((v) => byValue.get(v)?.original ?? v);
  };

  const hasError = Boolean(props.error);
  const hint = scopedHint(h, "combobox", props.name, props.label);
  const key = props.key ?? hintKey(hint);
  const id = props.id ?? autoId(h, "combobox-input", hint);
  const makeParts = (
    kit: KitParts | null,
    aria: Record<string, string | undefined>,
  ): ComboboxParts => ({
    kit,
    size,
    hasError,
    byValue,
    groups,
    aria,
    id,
    recorded: { inputInPopup: false, content: {}, disabled: new Set() },
    current: {},
    drawInput,
  });
  const { recorded } = makeParts(null, {});
  props.children({ ...makeParts(null, {}), recorded });
  if (recorded.inputRender && !drawInput)
    return recorded.inputRender.compose((draw) => drawRoot(h, props, draw), {
      disabled: Boolean(props.disabled),
    });
  const { inputInPopup } = recorded;
  const contentProps = recorded.content;
  const controlled = props.value !== undefined;
  const initial = toKit(controlled ? props.value : props.defaultValue);
  const defaultInputValue =
    props.defaultInputValue ??
    (!props.multiple && !inputInPopup && typeof initial === "string"
      ? (byValue.get(initial)?.label ?? initial)
      : "");
  const error = props.error
    ? typeof props.error === "string"
      ? { message: props.error, match: true as const }
      : props.error
    : undefined;

  const draw = (kit: KitParts, aria: Record<string, string | undefined>) => {
    const selected = kit.selected;
    const hiddenValue =
      typeof selected === "string"
        ? selected
        : props.name
          ? (selected ?? []).join(",")
          : "";
    return [
      ...flatten(props.children(makeParts(kit, aria))),
      h.input
        .attrs({
          id: props.name ? undefined : `${id}-hidden-input`,
          name: props.name,
          form: props.form,
          required: props.required ? "" : undefined,
          disabled: props.disabled ? "" : undefined,
          style: HIDDEN_INPUT_STYLE,
          tabindex: "-1",
          "aria-hidden": "true",
          "aria-describedby": aria["aria-describedby"],
          // React keeps the `value` attribute in step with the value; `.value`
          // only sets the property after the first render.
          value: hiddenValue,
        })
        // Base UI leaves a multiple combobox's hidden input empty without a `name`.
        .value(hiddenValue),
    ];
  };

  const control = (aria: Record<string, string | undefined>) =>
    KumoComboboxRoot(h, {
      key,
      props: {
        ...(props.open !== undefined ? { open: props.open } : {}),
        defaultOpen: Boolean(props.defaultOpen),
        controlled,
        value: initial,
        ...(props.inputValue !== undefined
          ? { inputValue: props.inputValue }
          : {}),
        defaultInputValue,
        multiple: Boolean(props.multiple),
        items: knownItems.map((item) => ({
          value: item.value,
          label: item.label,
          ...(item.group !== undefined ? { group: item.group } : {}),
          ...(recorded.disabled.has(item.value) ? { disabled: true } : {}),
        })),
        disabled: Boolean(props.disabled),
        readOnly: Boolean(props.readOnly),
        inputInPopup,
        id,
        side: contentProps.side ?? "bottom",
        align: contentProps.align ?? "start",
        sideOffset: contentProps.sideOffset ?? 4,
        alignOffset: contentProps.alignOffset ?? 0,
      },
      onEmit: {
        ChangedOpen: ({ open }: { open: boolean }) =>
          props.onOpenChange?.(open),
        ChangedValue: ({ value }: { value: typeof Value.Type }) =>
          props.onValueChange?.(fromKit(value)),
        ChangedInputValue: ({ inputValue }: { inputValue: string }) =>
          props.onInputValueChange?.(inputValue),
      },
      view: restartScopedKeys(h, (kit) => {
        const drawn = fragment(h, ...draw(kit, aria));
        const root =
          kit.open && !inputInPopup ? drawn.onMount(HideOthers({})) : drawn;
        return drawInput ? root.class(TOOLBAR_CONTENTS_STYLES) : root;
      }),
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

const Root = <M>(h: Html.H<M>, props: ComboboxProps<M>) => drawRoot(h, props);

interface TriggerInputProps {
  readonly placeholder?: string | undefined;
  readonly className?: string | undefined;
  /** @default "Clear selection" */
  readonly clearLabel?: string | undefined;
  /** @default "Show options" */
  readonly showOptionsLabel?: string | undefined;
  readonly "aria-label"?: string | undefined;
  /**
   * The element the input renders as, as Base UI's `render`:
   * `Toolbar.Input(h, {})`. The Combobox is then a toolbar item, so it must
   * be a direct child of a `Toolbar`.
   */
  readonly render?: ToolbarItem<any> | undefined;
}

interface TriggerProps<M> {
  /** Element to render as the trigger, such as `Button(h, {...})` with its content. */
  readonly render?: View.PartTarget<"button"> | undefined;
  /** The trigger's content when there's no `render`. */
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
  readonly "aria-label"?: string | undefined;
}

interface TriggerValueProps {
  readonly placeholder?: string | undefined;
  readonly className?: string | undefined;
  /** Content for the selected value; defaults to its label. */
  readonly children?: unknown;
  readonly "aria-label"?: string | undefined;
}

interface TriggerMultipleWithInputProps {
  readonly placeholder?: string | undefined;
  /** Draws a selected item, usually as `Combobox.Chip`. */
  readonly renderItem: (value: any) => unknown;
  readonly className?: string | undefined;
  /** @default "right" */
  readonly inputSide?: KumoComboboxInputSide | undefined;
  readonly "aria-label"?: string | undefined;
  readonly "aria-labelledby"?: string | undefined;
  readonly "aria-describedby"?: string | undefined;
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

/** A combobox: an input that filters a list of options. */
export const Combobox = Object.assign(Root, {
  Content,
  TriggerValue: part<TriggerValueProps>(drawTriggerValue, (cb) => {
    cb.recorded.inputInPopup = true;
  }),
  Trigger: <M>(h: Html.H<M>, cb: ComboboxParts, props: TriggerProps<M>) => {
    if (!cb.kit) {
      cb.recorded.inputInPopup = true;
      return null;
    }
    return drawTrigger({ ...cb, h, kit: cb.kit }, props) as View.Input<M, any>;
  },
  Value: ValuePart,
  TriggerInput: part<TriggerInputProps>(drawTriggerInput, (cb, props) => {
    cb.recorded.inputRender = props.render;
  }),
  TriggerMultipleWithInput:
    part<TriggerMultipleWithInputProps>(drawTriggerMultiple),
  Chip,
  Item,
  Input,
  Empty,
  GroupLabel,
  Group,
  List,
  Collection,
});
