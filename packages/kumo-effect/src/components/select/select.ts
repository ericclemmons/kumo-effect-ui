/**
 * Select, on the kit's headless `Select`.
 *
 * ```ts
 * Select(h, { label: "Fruit", items: { apple: "Apple", banana: "Banana" }, value, onValueChange })
 * Select(h, {
 *   "aria-label": "Fruit",
 *   children: (select) => [
 *     Select.Option(h, select, { value: "apple", children: "Apple" }),
 *     Select.Separator(h, select),
 *   ],
 * })
 * ```
 *
 * As in DropdownMenu, React's compound parts become functions of the root's
 * parts. The kit needs every option up front, so the root calls `children`
 * once with recording parts to list the options, then again with the kit's
 * parts. `children` must be a pure function of its argument.
 *
 * A `KumoSelect` instance holds Base UI's uncontrolled state (`defaultOpen`,
 * `defaultValue`) and hands the kit its `open` and `value`. Values are
 * strings, and an option's label is a string, which typeahead and the
 * trigger read.
 *
 * DOM differences from Base UI:
 * - the portal (backdrop, positioner, popup) is drawn inside the wrapper as
 *   a top-layer popover, in a `data-base-ui-portal` div (see tooltip.ts);
 *   Base UI portals it to `<body>` and adds focus guards;
 * - the trigger keeps the kit's `data-select-value` on the value span;
 * - the hidden input is drawn here, like Base UI's, instead of the kit's,
 *   so the kit's autofill handling is not ported.
 */
import { Effect, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Select as KitSelect } from "effect/ui/kit";
import { Icon } from "../../icons/icon.ts";
import { CaretUpDownIcon } from "../../icons/phosphor/CaretUpDown.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children, PartsChildren } from "../../utils/props.ts";
import { hintKey, restartScopedKeys, scopedHint } from "../../utils/scoped-key.ts";
import { buttonVariants } from "../button/button.ts";
import { Field, type FieldErrorMatch } from "../field/field.ts";
import { KUMO_INPUT_VARIANTS, type KumoInputSize } from "../input/input.ts";
import { labelContent, labelContentVariants } from "../label/label.ts";
import { SkeletonLine } from "../skeleton-line/skeleton-line.ts";
import type { ToolbarItem, ToolbarRenderProps } from "../toolbar/toolbar.ts";
import { PORTAL_STYLE } from "../tooltip/tooltip.ts";

export const KUMO_SELECT_VARIANTS = {
  size: KUMO_INPUT_VARIANTS.size,
} as const;

export const KUMO_SELECT_DEFAULT_VARIANTS = {
  size: "base",
} as const;

export type KumoSelectSize = keyof typeof KUMO_SELECT_VARIANTS.size;

export interface KumoSelectVariantsProps {
  /** @default "base" */
  readonly size?: KumoSelectSize | undefined;
}

export function selectVariants({
  size = KUMO_SELECT_DEFAULT_VARIANTS.size,
}: KumoSelectVariantsProps = {}) {
  return cn(
    buttonVariants({ size }),
    "bg-kumo-control disabled:bg-kumo-control/50 data-[state=open]:bg-kumo-control",
    "justify-between font-normal",
    "focus:opacity-100 focus:ring-kumo-focus/50 focus-visible:ring-inset *:in-focus:opacity-100",
  );
}

const triggerIconStyles: Record<
  KumoInputSize,
  { iconSize: number; className: string }
> = {
  xs: { iconSize: 12, className: "text-kumo-subtle" },
  sm: { iconSize: 14, className: "text-kumo-subtle" },
  base: { iconSize: 16, className: "text-kumo-subtle" },
  lg: { iconSize: 18, className: "text-kumo-subtle" },
};

const optionClassName =
  "group mx-1.5 flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 text-base outline-none focus-visible:outline-hidden";

// Base UI's visually hidden input, as it writes it for a select without and
// with a `name`.
const HIDDEN_INPUT_STYLE =
  "clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0";
const NAMED_HIDDEN_INPUT_STYLE =
  "clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:-1px;position:absolute";

// --- Items ------------------------------------------------------------------

export interface SelectItemDescriptor {
  readonly label: string;
  readonly disabled?: boolean | undefined;
}

export type SelectItems =
  | Readonly<Record<string, string | SelectItemDescriptor>>
  | ReadonlyArray<{
      readonly label: string;
      readonly value: string;
      readonly disabled?: boolean | undefined;
    }>;

type Entry =
  | {
      readonly kind: "option";
      readonly value: string;
      readonly label: string;
      readonly disabled: boolean;
      readonly className?: string | undefined;
    }
  | {
      readonly kind: "group";
      readonly key: string;
      readonly className?: string | undefined;
      readonly entries: ReadonlyArray<Entry>;
    }
  | {
      readonly kind: "groupLabel";
      readonly label: string;
      readonly className?: string | undefined;
    }
  | { readonly kind: "separator"; readonly className?: string | undefined };

const entriesOfItems = (items: SelectItems): ReadonlyArray<Entry> =>
  Array.isArray(items)
    ? (
        items as ReadonlyArray<{
          label: string;
          value: string;
          disabled?: boolean;
        }>
      ).map((item) => ({
        kind: "option",
        value: item.value,
        label: item.label,
        disabled: Boolean(item.disabled),
      }))
    : Object.entries(
        items as Record<string, string | SelectItemDescriptor>,
      ).map(([value, entry]) => ({
        kind: "option",
        value,
        label: typeof entry === "string" ? entry : entry.label,
        disabled: typeof entry === "string" ? false : Boolean(entry.disabled),
      }));

const optionsOf = (
  entries: ReadonlyArray<Entry>,
): Array<Extract<Entry, { kind: "option" }>> =>
  entries.flatMap((entry) =>
    entry.kind === "option"
      ? [entry]
      : entry.kind === "group"
        ? optionsOf(entry.entries)
        : [],
  );

// --- Root -------------------------------------------------------------------

const Side = Schema.Literals(["top", "bottom", "left", "right"]);
const Align = Schema.Literals(["start", "center", "end"]);
const Value = Schema.NullOr(
  Schema.Union([Schema.String, Schema.Array(Schema.String)]),
);

const SelectMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Value },
});

const SelectEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ChangedValue: { value: Value },
});

const KumoSelectRoot = Html.component({
  name: "KumoSelect",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
    controlled: Schema.Boolean,
    value: Value,
    multiple: Schema.Boolean,
    items: Schema.Array(
      Schema.Struct({
        value: Schema.String,
        label: Schema.String,
        disabled: Schema.optional(Schema.Boolean),
      }),
    ),
    disabled: Schema.Boolean,
    readOnly: Schema.Boolean,
    placeholder: Schema.optional(Schema.String),
    id: Schema.String,
    modal: Schema.optional(Schema.Boolean),
    side: Side,
    align: Align,
    sideOffset: Schema.Number,
    alignOffset: Schema.Number,
    alignItemWithTrigger: Schema.Boolean,
  }),
  model: Schema.Struct({ open: Schema.Boolean, value: Value }),
  message: SelectMessage,
  events: SelectEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.open ?? $.props.defaultOpen,
    value: $.props.value,
  }),
  update: {
    RequestedOpen: ($) =>
      $.evolve({ open: $.props.open === undefined ? true : $.model.open }).emit(
        SelectEvents.ChangedOpen({ open: true }),
      ),
    RequestedClose: ($) =>
      $.evolve({
        open: $.props.open === undefined ? false : $.model.open,
      }).emit(SelectEvents.ChangedOpen({ open: false })),
    Picked: ($, { value }) =>
      $.evolve({ value: $.props.controlled ? $.model.value : value }).emit(
        SelectEvents.ChangedValue({ value }),
      ),
  },
  parts: (p, model) => {
    const props = p.props;
    const open = props.open ?? model.open;
    // The kit exposes it back as `selected`.
    const value = props.controlled ? props.value : model.value;
    return p.child(KitSelect, {
      props: {
        open,
        items: props.items,
        value: value as never,
        multiple: props.multiple,
        disabled: props.disabled,
        readOnly: props.readOnly,
        id: props.id,
        side: props.side,
        align: props.align,
        sideOffset: props.sideOffset,
        alignOffset: props.alignOffset,
        alignItemWithTrigger: props.alignItemWithTrigger,
        ...(props.placeholder !== undefined
          ? { placeholder: props.placeholder }
          : {}),
        ...(props.modal !== undefined ? { modal: props.modal } : {}),
      },
      onEmit: {
        RequestedOpen: () => SelectMessage.RequestedOpen(),
        RequestedClose: () => SelectMessage.RequestedClose(),
        Picked: ({ value }) =>
          SelectMessage.Picked({ value: value as typeof Value.Type }),
        Settled: () => undefined,
      },
      parts: (select) => select,
    });
  },
});

type KitParts = Parameters<
  NonNullable<Parameters<typeof KumoSelectRoot>[1]["view"]>
>[0];

/**
 * The kit cancels the trigger's `mousedown` that opens the popup, so the
 * button doesn't take focus from it. Chromium then treats the item the kit
 * focuses, and every one after it, as `:focus-visible`, and Kumo's options
 * draw their keyboard ring on hover. Base UI lets the press focus the
 * trigger, so the ring stays off. As DropdownMenu's `PointerFocus` does, this
 * keeps the kit's cancel from running, then gives focus back to the item
 * the kit focused, without the ring, on `mouseup`.
 * TODO: share with dropdown.ts once the forms and overlays PRs land.
 */
const PointerFocus = Mount.makeStream(
  "KumoSelectPointerFocus",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const controller = new AbortController();
          let pressedFocus: HTMLElement | null = null;
          const controlled = () => {
            const id = node.getAttribute("aria-controls");
            return id ? node.ownerDocument.getElementById(id) : null;
          };
          node.addEventListener(
            "mousedown",
            (event) => {
              if (event.button !== 0) return;
              event.stopImmediatePropagation();
              // The kit opens the popup before this runs and focuses an item;
              // the press's default action then focuses the trigger.
              const active = node.ownerDocument
                .activeElement as HTMLElement | null;
              const popup = controlled()?.closest("[data-base-ui-portal]");
              pressedFocus = active && popup?.contains(active) ? active : null;
              pressing = true;
            },
            { capture: true, signal: controller.signal },
          );
          // The kit may open and focus the popup after this listener ran.
          let pressing = false;
          node.ownerDocument.addEventListener(
            "focusin",
            (event) => {
              const target = event.target as HTMLElement;
              const popup = controlled()?.closest("[data-base-ui-portal]");
              if (pressing && popup?.contains(target)) pressedFocus = target;
            },
            { capture: true, signal: controller.signal },
          );
          const giveBack = () => {
            if (
              pressedFocus?.isConnected &&
              node.getAttribute("aria-expanded") === "true"
            ) {
              pressedFocus.focus({
                preventScroll: true,
                focusVisible: false,
              } as FocusOptions);
            }
          };
          // As soon as the press focuses the trigger, not on mouseup: Base UI's
          // popup has focus while the button is still down.
          node.addEventListener("focus", giveBack, {
            signal: controller.signal,
          });
          node.addEventListener(
            "mouseup",
            () => {
              giveBack();
              pressedFocus = null;
              pressing = false;
            },
            { signal: controller.signal },
          );
          // Base UI's modal Select locks scroll but leaves the page exposed to
          // screen readers and draws no Dismiss button. The kit's modal hides
          // everything but the trigger and the popup with `aria-hidden`, which
          // it doesn't watch, so undo those marks while this select is open.
          const exposePage = new MutationObserver((records) => {
            if (node.getAttribute("aria-expanded") !== "true") return;
            const popup = controlled()?.closest("[data-base-ui-portal]");
            for (const { target, oldValue } of records) {
              const element = target as Element;
              if (popup?.contains(element)) continue;
              if (
                oldValue === null &&
                element.getAttribute("aria-hidden") === "true"
              )
                element.removeAttribute("aria-hidden");
            }
            popup
              ?.querySelectorAll(
                ':scope > [role="presentation"] > span[role="button"]',
              )
              .forEach((dismiss) => {
                if (dismiss.getAttribute("aria-hidden") !== "true")
                  dismiss.setAttribute("aria-hidden", "true");
              });
          });
          exposePage.observe(node.ownerDocument.body, {
            subtree: true,
            attributeFilter: ["aria-hidden"],
            attributeOldValue: true,
          });
          controller.signal.addEventListener("abort", () =>
            exposePage.disconnect(),
          );
          return controller;
        }),
        (controller) => Effect.sync(() => controller.abort()),
      ),
    ),
);

// --- Public API -------------------------------------------------------------

/** Select props. Mirrors `@cloudflare/kumo`'s `SelectProps`. */
export interface SelectProps<M> extends KumoSelectVariantsProps {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly items?: SelectItems | undefined;
  /** `Select.Option`, `Select.Group`, `Select.GroupLabel` and `Select.Separator`, drawn with the select's parts. Must be pure. */
  readonly children?: ((select: SelectParts) => PartsChildren<M>) | undefined;
  readonly value?: string | ReadonlyArray<string> | null | undefined;
  readonly defaultValue?: string | ReadonlyArray<string> | null | undefined;
  readonly onValueChange?: ((value: any) => M | undefined) | undefined;
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly multiple?: boolean | undefined;
  /** The trigger's content for the selected value(s). */
  readonly renderValue?: ((value: any) => Children<M>) | undefined;
  readonly className?: string | undefined;
  readonly label?: string | undefined;
  /** @deprecated Use `aria-label` instead of `label` with `hideLabel`. */
  readonly hideLabel?: boolean | undefined;
  readonly placeholder?: string | undefined;
  readonly loading?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly required?: boolean | undefined;
  readonly name?: string | undefined;
  readonly form?: string | undefined;
  readonly labelTooltip?: string | undefined;
  readonly description?: Children<M> | undefined;
  readonly error?:
    | string
    | { readonly message: Children<M>; readonly match: FieldErrorMatch }
    | undefined;
  readonly modal?: boolean | undefined;
  /** @default "bottom" */
  readonly side?: "top" | "bottom" | "left" | "right" | undefined;
  /** @default 4 */
  readonly sideOffset?: number | undefined;
  /** @default "start" */
  readonly align?: "start" | "center" | "end" | undefined;
  readonly alignOffset?: number | undefined;
  /** @default false */
  readonly alignItemWithTrigger?: boolean | undefined;
  readonly id?: string | undefined;
  readonly "aria-label"?: string | undefined;
  readonly "aria-labelledby"?: string | undefined;
  /**
   * The element the trigger renders as, as Base UI's `render`:
   * `Toolbar.Button(h, {})`. The Select is then a toolbar item, so it must be
   * a direct child of a `Toolbar`.
   */
  readonly render?: ToolbarItem<M> | undefined;
  /** @internal Draws the trigger, set by `render`. */
  readonly drawTrigger?: ((props: ToolbarRenderProps<M>) => any) | undefined;
}

const textOf = (entries: ReadonlyArray<Entry>, value: string) =>
  optionsOf(entries).find((option) => option.value === value)?.label;

const groupLabelClass = "px-3.5 py-1.5 text-sm font-semibold text-kumo-subtle";

const drawOption = <M>(
  h: Html.H<M>,
  select: KitParts,
  value: string,
  label: string,
  className?: string,
) =>
  select
    .item({
      element: h.div
        .attrs({ "data-kumo-component": "Select", "data-kumo-part": "option" })
        .class(
          cn(
            optionClassName,
            "focus-visible:z-50 focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset",
            "data-highlighted:bg-kumo-tint",
            "data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
            className,
          ),
        ),
      value,
    })
    .children(
      select.itemText(h.div).children(label),
      select
        .itemIndicator({ element: h.span, value })
        ?.children(Icon(h, CheckIcon, { size: "1em" as never })),
    );

const drawSelect = <M>(
  h: Html.H<M>,
  props: SelectProps<M>,
  select: KitParts,
  entries: ReadonlyArray<Entry>,
  ids: {
    readonly trigger: string;
    readonly label: string;
    readonly tooltip: string;
  },
) => {
  const size = props.size ?? KUMO_SELECT_DEFAULT_VARIANTS.size;
  const {
    label,
    hideLabel,
    placeholder,
    loading,
    labelTooltip,
    description,
    error,
    required,
  } = props;
  const ariaLabel = props["aria-label"];
  const ariaLabelledby = props["aria-labelledby"];
  const useFieldWrapper = Boolean(label) && hideLabel !== true;
  const triggerLabelledBy =
    ariaLabelledby ?? (label && !useFieldWrapper ? ids.label : undefined);
  const triggerAriaLabel =
    ariaLabel ?? (!label && !triggerLabelledBy ? placeholder : undefined);
  const normalizedError = error
    ? typeof error === "string"
      ? { message: error, match: true as const }
      : error
    : undefined;
  const selected = select.selected as typeof Value.Type;
  const filled =
    selected !== null &&
    selected !== "" &&
    !(Array.isArray(selected) && selected.length === 0);

  const valueChildren = (): Children<M> => {
    if (!props.renderValue) return undefined;
    // Kumo shows the placeholder only for null or "": an empty multiple
    // selection still goes through renderValue.
    if (selected === null || selected === "")
      return placeholder != null
        ? h.span.class("text-kumo-placeholder").children(placeholder)
        : null;
    return (
      props.renderValue(selected) ??
      (placeholder != null
        ? h.span.class("text-kumo-placeholder").children(placeholder)
        : null)
    );
  };
  // Without `renderValue`, Base UI shows the selected labels, or with
  // options given as children (no `items`), the values themselves.
  const labelOf = (value: string) =>
    props.items ? (textOf(entries, value) ?? value) : value;
  const valueText = Array.isArray(selected)
    ? selected.map(labelOf).join(", ")
    : typeof selected === "string" && selected !== ""
      ? labelOf(selected)
      : undefined;

  const triggerChildren = [
    loading
      ? SkeletonLine(h, { className: "w-32" })
      : select
          .value(
            h.span.class(
              "min-w-0 truncate data-[placeholder]:text-kumo-placeholder",
            ),
          )
          .children(
            (props.renderValue
              ? valueChildren()
              : filled
                ? valueText
                : placeholder) as any,
          ),
    select
      .icon(
        h.span.class(
          cn("flex shrink-0 items-center", triggerIconStyles[size].className),
        ),
      )
      .children(
        Icon(h, CaretUpDownIcon, {
          size: triggerIconStyles[size].iconSize,
          className: "fill-current",
        }),
      ),
  ];
  const triggerAttrs = {
    tabindex: props.disabled || loading ? "-1" : "0",
    "data-kumo-component": "Select",
    "data-kumo-part": "trigger",
    "aria-label": triggerAriaLabel,
    // Base UI's Field state, on the field's label and control.
    "data-filled": useFieldWrapper && filled ? "" : undefined,
    ...(useFieldWrapper &&
    ariaLabel === undefined &&
    ariaLabelledby === undefined
      ? {}
      : { "aria-labelledby": triggerLabelledBy }),
  };
  const triggerClassName = cn(
    selectVariants({ size }),
    props.disabled && "cursor-not-allowed opacity-50",
    error && "!ring-kumo-danger focus:ring-[1.5px] focus:ring-kumo-danger/50",
    props.className,
  );

  const drawTrigger = (aria: Record<string, string | undefined>) => {
    const trigger = select
      .trigger(
        props.drawTrigger
          ? props.drawTrigger({
              className: triggerClassName,
              attrs: triggerAttrs,
              children: triggerChildren,
            })
          : h.button.attrs(triggerAttrs).class(triggerClassName),
      )
      // After the part, as Base UI sets them after mount. The kit's
      // `required` would draw its own hidden input. In a toolbar, Base UI's
      // trigger keeps its own `tabindex`, over the toolbar's roving one.
      .attrs({
        ...aria,
        "aria-required": required ? "true" : undefined,
        ...(props.drawTrigger ? { tabindex: triggerAttrs.tabindex } : {}),
      })
      .onMount(PointerFocus({}));
    return props.drawTrigger ? trigger : trigger.children(...triggerChildren);
  };

  // As Base UI: with `multiple`, the shared input is nameless and empty, and
  // each value is submitted by its own hidden input.
  const multipleValues = Array.isArray(selected) ? selected : null;
  const hiddenInput = (aria: Record<string, string | undefined>) => [
    h.input
      .attrs({
        id:
          props.name && !multipleValues
            ? undefined
            : `${ids.trigger}-hidden-input`,
        name: multipleValues ? undefined : props.name,
        form: props.form,
        required:
          required && !(multipleValues && multipleValues.length > 0)
            ? ""
            : undefined,
        disabled: props.disabled || loading ? "" : undefined,
        style: props.name ? NAMED_HIDDEN_INPUT_STYLE : HIDDEN_INPUT_STYLE,
        tabindex: "-1",
        "aria-hidden": "true",
        "aria-describedby": aria["aria-describedby"],
      })
      .value(typeof selected === "string" ? selected : ""),
    ...(multipleValues && props.name
      ? multipleValues.map((value) =>
          h.input
            .attrs({
              type: "hidden",
              form: props.form,
              name: props.name,
              disabled: props.disabled || loading ? "" : undefined,
            })
            .value(value),
        )
      : []),
  ];

  const drawEntry = (entry: Entry): View.Input<M, any> => {
    switch (entry.kind) {
      case "option":
        return drawOption(h, select, entry.value, entry.label, entry.className);
      case "group":
        return select
          .group({
            element: h.div.class(cn(entry.className)),
            group: entry.key,
          })
          .children(
            ...entry.entries.map((child) =>
              child.kind === "groupLabel"
                ? drawGroupLabel(child, entry.key)
                : drawEntry(child),
            ),
          );
      case "groupLabel":
        return h.div
          .class(cn(groupLabelClass, entry.className))
          .children(entry.label);
      case "separator":
        return select.separator(
          h.div.class(cn("my-1 h-px bg-kumo-hairline", entry.className)),
        );
    }
  };
  const drawGroupLabel = (
    entry: Extract<Entry, { kind: "groupLabel" }>,
    group: string,
  ) =>
    select
      .groupLabel({
        element: h.div.class(cn(groupLabelClass, entry.className)),
        group,
      })
      .children(entry.label);

  const portal =
    !select.open && !select.mounted
      ? null
      : h.div
          .attrs({ id: `${ids.trigger}-portal`, "data-base-ui-portal": "" })
          .attr("style", PORTAL_STYLE)
          .children(
            select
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
                select
                  .popup(
                    h.div.class(
                      cn(
                        "flex flex-col",
                        "max-h-[var(--available-height)] bg-kumo-base text-kumo-default",
                        "rounded-lg shadow-lg ring ring-kumo-line",
                        "max-w-(--available-width) min-w-(--anchor-width) py-1.5",
                        "outline-hidden",
                      ),
                    ),
                  )
                  .children(
                    select
                      .list(
                        h.div.class(
                          "min-h-0 flex-1 scroll-pt-2 scroll-pb-2 overflow-y-auto overscroll-none",
                        ),
                      )
                      .children(
                        ...(props.items || !props.children
                          ? entries.map(drawEntry)
                          : flattenChildren(
                              props.children(makeParts(select, [])),
                            )),
                      ),
                  ),
              ),
          );

  const control = (aria: Record<string, string | undefined>) =>
    fragment(
      h,
      label
        ? select
            .label(
              h.div
                .class(
                  "m-0 text-base font-medium text-kumo-default select-none",
                )
                .attr(
                  "data-filled",
                  useFieldWrapper && filled ? "" : undefined,
                ),
            )
            .children(
              // Label's content, with the tooltip id taken in SelectRoot:
              // this view runs again on its own when the select opens.
              h.span.class(labelContentVariants()).children(
                ...labelContent(
                  h,
                  {
                    showOptional: required === false,
                    tooltip: hideLabel ? undefined : labelTooltip,
                    children: label,
                  },
                  ids.tooltip,
                ),
              ),
            )
        : null,
      drawTrigger(aria),
      hiddenInput(aria),
      portal,
    );

  if (useFieldWrapper) {
    return Field(h, {
      label,
      required,
      labelTooltip,
      description,
      error: normalizedError,
      hideLabel: true,
      controlId: ids.trigger,
      filled,
      children: (aria) =>
        control({ "aria-describedby": aria["aria-describedby"] }),
    });
  }

  return h.div
    .class("grid gap-2")
    .children(
      label ? h.span.id(ids.label).class("sr-only").children(label) : null,
      control({}),
      normalizedError
        ? h.span
            .class("text-sm text-kumo-danger")
            .children(normalizedError.message as any)
        : description
          ? h.span
              .class("text-sm leading-snug text-kumo-subtle")
              .children(description as any)
          : null,
    );
};

const SelectRoot = <M>(h: Html.H<M>, props: SelectProps<M>): any => {
  if (props.render) {
    const { render, ...rest } = props;
    return render.compose(
      (drawTrigger) => SelectRoot(h, { ...rest, drawTrigger }),
      { disabled: Boolean(props.disabled || props.loading) },
    );
  }
  const recorded: Array<Entry> = [];
  if (!props.items) props.children?.(makeParts(null, recorded));
  const entries = props.items ? entriesOfItems(props.items) : recorded;
  const hint = scopedHint(
    h,
    "select",
    props.name,
    props.label,
    props["aria-label"],
    props.placeholder,
  );
  const ids = {
    trigger: props.id ?? autoId(h, "select-trigger", hint),
    label: autoId(h, "select-label", hint),
    tooltip: autoId(h, "select-tooltip-trigger", hint),
  };
  const controlled = props.value !== undefined;
  return KumoSelectRoot(h, {
    key: props.key ?? hintKey(hint),
    props: {
      ...(props.open !== undefined ? { open: props.open } : {}),
      defaultOpen: Boolean(props.defaultOpen),
      controlled,
      value: ((controlled ? props.value : props.defaultValue) ??
        null) as typeof Value.Type,
      multiple: Boolean(props.multiple),
      items: optionsOf(entries).map((option) => ({
        value: option.value,
        label: option.label,
        ...(option.disabled ? { disabled: true } : {}),
      })),
      disabled: Boolean(props.loading || props.disabled),
      readOnly: Boolean(props.readOnly),
      ...(props.placeholder !== undefined
        ? { placeholder: props.placeholder }
        : {}),
      id: ids.trigger,
      ...(props.modal !== undefined ? { modal: props.modal } : {}),
      side: props.side ?? "bottom",
      align: props.align ?? "start",
      sideOffset: props.sideOffset ?? 4,
      alignOffset: props.alignOffset ?? 0,
      alignItemWithTrigger: props.alignItemWithTrigger ?? false,
    },
    onEmit: {
      ChangedOpen: ({ open }: { open: boolean }) => props.onOpenChange?.(open),
      ChangedValue: ({ value }: { value: typeof Value.Type }) =>
        props.onValueChange?.(value),
    },
    view: restartScopedKeys(h, (select) => drawSelect(h, props, select, entries, ids)),
  });
};

/** What `Select.Option` and the other parts draw with; `kit` is null while the root lists the options. */
export interface SelectParts {
  readonly kit: KitParts | null;
  readonly record: (entry: Entry) => void;
  /** The group key a `Select.GroupLabel` took, for the `Select.Group` around it. */
  readonly groups: { next: number; pending: string | undefined };
}

const makeParts = (
  kit: KitParts | null,
  recorded: Array<Entry>,
): SelectParts => ({
  kit,
  record: (entry) => recorded.push(entry),
  groups: { next: 0, pending: undefined },
});

const flattenChildren = (children: unknown): ReadonlyArray<any> =>
  Array.isArray(children)
    ? children.flatMap(flattenChildren)
    : children == null
      ? []
      : [children];

export interface SelectOptionProps<M> {
  readonly value: string;
  /** The option's label, which the trigger and typeahead read. */
  readonly children: string;
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
  readonly _m?: M;
}

/** One option. */
const Option = <M>(
  h: Html.H<M>,
  select: SelectParts,
  props: SelectOptionProps<M>,
) => {
  const { kit } = select;
  if (!kit) {
    select.record({
      kind: "option",
      value: props.value,
      label: String(props.children ?? ""),
      disabled: Boolean(props.disabled),
      className: props.className,
    });
    return null;
  }
  return drawOption(h, kit, props.value, props.children, props.className);
};

/**
 * A group of options. Its children are built before it runs, so a
 * `Select.GroupLabel` inside takes the group's key and leaves it here.
 */
const Group = <M>(
  h: Html.H<M>,
  select: SelectParts,
  props: {
    readonly children: Children<M>;
    readonly className?: string | undefined;
  },
) => {
  const key = select.groups.pending ?? `group-${select.groups.next++}`;
  select.groups.pending = undefined;
  const { kit } = select;
  if (!kit) return null;
  return kit
    .group({ element: h.div.class(cn(props.className)), group: key })
    .children(...flattenChildren(props.children));
};

/** A group's label. */
const GroupLabel = <M>(
  h: Html.H<M>,
  select: SelectParts,
  props: { readonly children: string; readonly className?: string | undefined },
) => {
  const key = `group-${select.groups.next++}`;
  select.groups.pending = key;
  const { kit } = select;
  if (!kit) return null;
  return kit
    .groupLabel({
      element: h.div.class(cn(groupLabelClass, props.className)),
      group: key,
    })
    .children(props.children);
};

/** A line between options. */
const Separator = <M>(
  h: Html.H<M>,
  select: SelectParts,
  props: { readonly className?: string | undefined } = {},
) =>
  select.kit
    ? select.kit.separator(
        h.div.class(cn("my-1 h-px bg-kumo-hairline", props.className)),
      )
    : null;

/** A button that opens a list of options. */
export const Select = Object.assign(SelectRoot, {
  Option,
  Group,
  GroupLabel,
  Separator,
});
