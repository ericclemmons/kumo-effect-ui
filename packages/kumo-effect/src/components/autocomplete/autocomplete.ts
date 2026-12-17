/**
 * Autocomplete, on the kit's headless `Autocomplete`.
 *
 * ```ts
 * Autocomplete(h, {
 *   items: ["Apple", "Banana"],
 *   children: [
 *     Autocomplete.InputGroup(h, { placeholder: "Search fruits…" }),
 *     Autocomplete.Content(h, {
 *       children: Autocomplete.List(h, {
 *         children: (item) => Autocomplete.Item(h, { value: item, children: item }),
 *       }),
 *     }),
 *   ],
 * })
 * ```
 *
 * As in Combobox, compound parts are tagged children that the root draws
 * again with the kit's parts, and `List` and `Collection` take a function of
 * an item. Items are strings, `{ value, label }` objects, or groups
 * `{ value, items }`. The text is the value: `onValueChange` receives it. A
 * `KumoAutocomplete` instance holds Base UI's uncontrolled state
 * (`defaultOpen`, `defaultValue`).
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
import { compoundOf, flattenChildren, tagCompound } from "../../utils/compound.ts";
import { autoId } from "../../utils/id.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children } from "../../utils/props.ts";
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

export function autocompleteVariants({ size = KUMO_AUTOCOMPLETE_DEFAULT_VARIANTS.size }: KumoAutocompleteVariantsProps = {}) {
  return cn(resolveVariant(KUMO_INPUT_VARIANTS.size, size, KUMO_AUTOCOMPLETE_DEFAULT_VARIANTS.size).classes);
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

const isGroup = (item: unknown): item is { readonly value: unknown; readonly items: ReadonlyArray<unknown> } =>
  typeof item === "object" && item !== null && Array.isArray((item as { items?: unknown }).items);

const known = (item: unknown, group?: string): Known => {
  if (typeof item === "object" && item !== null) {
    const record = item as { value?: unknown; label?: unknown };
    const value = String(record.value ?? record.label ?? "");
    return { value, label: String(record.label ?? record.value ?? ""), original: item, group };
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
  init: ($) => ({ open: $.props.open ?? $.props.defaultOpen, value: $.props.value ?? $.props.defaultValue }),
  update: {
    RequestedOpen: ($) =>
      $.evolve({ open: $.props.open === undefined ? true : $.model.open }).emit(
        AutocompleteEvents.ChangedOpen({ open: true }),
      ),
    RequestedClose: ($) =>
      $.evolve({ open: $.props.open === undefined ? false : $.model.open }).emit(
        AutocompleteEvents.ChangedOpen({ open: false }),
      ),
    Updated: ($, { value }) =>
      $.evolve({ value: $.props.value === undefined ? value : $.model.value }).emit(
        AutocompleteEvents.ChangedValue({ value }),
      ),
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
      parts: (autocomplete) => ({ ...autocomplete, text: props.value ?? model.value }),
    });
  },
});

type KitParts = Parameters<NonNullable<Parameters<typeof KumoAutocompleteRoot>[1]["view"]>>[0];

// --- Public API -------------------------------------------------------------

/** Autocomplete props. Mirrors `@cloudflare/kumo`'s `AutocompleteProps`. */
export interface AutocompleteProps<M> {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly items: ReadonlyArray<unknown>;
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly name?: string | undefined;
  readonly form?: string | undefined;
  readonly id?: string | undefined;
  readonly children: Children<M>;
  readonly className?: string | undefined;
  readonly label?: string | undefined;
  readonly required?: boolean | undefined;
  readonly labelTooltip?: string | undefined;
  readonly description?: Children<M> | undefined;
  readonly error?: string | { readonly message: Children<M>; readonly match: FieldErrorMatch } | undefined;
}

interface Drawn<M> {
  readonly h: Html.H<M>;
  readonly kit: KitParts;
  readonly hasError: boolean;
  readonly byValue: ReadonlyMap<string, Known>;
  readonly groups: ReadonlyMap<string, unknown>;
  readonly aria: Record<string, string | undefined>;
}

const childrenOf = (children: unknown) =>
  flattenChildren(children).flatMap((child) => {
    const compound = compoundOf(child);
    return compound ? [compound] : [];
  });

const drawItem = <M>(d: Drawn<M>, node: unknown, value: string): View.Input<M, any> => {
  const compound = compoundOf(node);
  const props = compound?.kind === "Autocomplete.Item" ? compound.props : { children: d.byValue.get(value)?.label };
  const { h, kit } = d;
  return kit
    .item({
      element: h.div
        .attrs({ "data-kumo-component": "Autocomplete", "data-kumo-part": "item" })
        .class(
          cn(
            "group mx-1.5 grid cursor-pointer grid-cols-[1fr_16px] gap-2 rounded px-2 py-1.5 text-base",
            "data-highlighted:bg-kumo-tint data-selected:font-medium",
            props.className,
          ),
        ),
      value,
    })
    .children(
      h.div.class("col-start-1").children(props.children as any),
      h.span.class("col-start-2 hidden items-center group-data-selected:flex").children(Icon(h, CheckIcon, { size: 14 })),
    );
};

const drawList = <M>(d: Drawn<M>, props: { readonly children?: (item: any) => unknown; readonly className?: string }) => {
  const { h, kit } = d;
  const render = props.children;
  const rows = kit.groups.flatMap((group): ReadonlyArray<View.Input<M, any>> => {
    const original = group.key === undefined ? undefined : d.groups.get(group.key);
    if (group.key === undefined || original === undefined) {
      return group.items.map((item) =>
        drawItem(d, render?.(d.byValue.get(item.value)?.original ?? item.value), item.value),
      );
    }
    const drawnGroup = compoundOf(render?.(original));
    const parts = drawnGroup?.kind === "Autocomplete.Group" ? childrenOf(drawnGroup.props.children) : [];
    return [
      kit
        .group({
          element: h.div.class("mt-2 border-t border-kumo-line pt-2 first:mt-0 first:border-t-0 first:pt-0"),
          group: group.key,
        })
        .children(
          ...parts.flatMap((part): ReadonlyArray<View.Input<M, any>> => {
            if (part.kind === "Autocomplete.GroupLabel") {
              return [
                kit
                  .groupLabel({
                    element: h.div.class(cn("mx-1.5 px-2 py-1.5 text-sm text-kumo-strong", part.props.className)),
                    group: group.key!,
                  })
                  .children(part.props.children),
              ];
            }
            if (part.kind === "Autocomplete.Collection") {
              return group.items.map((item) =>
                drawItem(d, part.props.children?.(d.byValue.get(item.value)?.original), item.value),
              );
            }
            if (part.kind === "Autocomplete.Separator") {
              return [kit.separator(h.div.class(cn("mx-0 my-1 h-px bg-kumo-line", part.props.className)))];
            }
            return [];
          }),
        ),
    ];
  });
  return kit
    .list(h.div.class(cn("min-h-0 flex-1 scroll-pt-2 scroll-pb-2 overflow-y-auto overscroll-contain", props.className)))
    .children(...rows);
};

const drawContentChild = <M>(d: Drawn<M>, part: { kind: string; props: any }): View.Input<M, any> => {
  const { h, kit } = d;
  switch (part.kind) {
    case "Autocomplete.Empty":
      return kit.empty(h.div.class(part.props.className)).children(part.props.children as any);
    case "Autocomplete.List":
      return drawList(d, part.props);
    case "Autocomplete.Separator":
      return kit.separator(h.div.class(cn("mx-0 my-1 h-px bg-kumo-line", part.props.className)));
    default:
      return null;
  }
};

const drawContent = <M>(d: Drawn<M>, props: any, id: string) => {
  const { h, kit } = d;
  if (!kit.open && !kit.mounted) return null;
  return h.div
    .attrs({ id: `${id}-portal`, "data-base-ui-portal": "" })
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
            .children(...childrenOf(props.children).map((part) => drawContentChild(d, part))),
        ),
    );
};

const Root = <M>(h: Html.H<M>, props: AutocompleteProps<M>) => {
  const parts = childrenOf(props.children);
  const inputGroup = parts.find((part) => part.kind === "Autocomplete.InputGroup");
  const content = parts.find((part) => part.kind === "Autocomplete.Content");
  const contentProps = content?.props ?? {};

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

  const hint = props.name ?? props.label;
  const id = props.id ?? autoId(h, "autocomplete-input", hint);
  const hasError = Boolean(props.error);
  const error = props.error
    ? typeof props.error === "string"
      ? { message: props.error, match: true as const }
      : props.error
    : undefined;

  const draw = (kit: KitParts, aria: Record<string, string | undefined>) => {
    const d: Drawn<M> = { h, kit, hasError, byValue, groups, aria };
    const inputProps = inputGroup?.props ?? {};
    return [
      inputGroup
        ? kit
            .input(
              h.input
                .attrs({ placeholder: inputProps.placeholder, "aria-label": inputProps["aria-label"] })
                .class(
                  cn(
                    inputVariants({
                      size: inputProps.size ?? KUMO_AUTOCOMPLETE_DEFAULT_VARIANTS.size,
                      variant: hasError ? "error" : "default",
                      focusIndicator: true,
                    }),
                    "w-full",
                    inputProps.className,
                  ),
                ),
            )
            .attrs({ "aria-labelledby": aria["aria-labelledby"], "aria-describedby": aria["aria-describedby"] })
        : null,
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
      drawContent(d, contentProps, id),
    ];
  };

  const control = (aria: Record<string, string | undefined>) =>
    KumoAutocompleteRoot(h, {
      ...(props.key !== undefined ? { key: props.key } : {}),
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
        ChangedOpen: ({ open }: { open: boolean }) => props.onOpenChange?.(open),
        ChangedValue: ({ value }: { value: string }) => props.onValueChange?.(value),
      },
      view: (kit) => fragment(h, ...draw(kit, aria)),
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

type Compound<P> = <M>(h: Html.H<M>, props?: P) => Html.H<M>["div"];
const compound =
  <P>(kind: string): Compound<P> =>
  (h, props) =>
    tagCompound(h.div, kind, props ?? {});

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
  InputGroup: compound<InputGroupProps>("Autocomplete.InputGroup"),
  Content: compound<ContentProps>("Autocomplete.Content"),
  Item: compound<{ readonly value: unknown; readonly children?: unknown; readonly className?: string | undefined }>(
    "Autocomplete.Item",
  ),
  GroupLabel: compound<{ readonly children?: unknown; readonly className?: string | undefined }>(
    "Autocomplete.GroupLabel",
  ),
  Group: compound<{ readonly items?: ReadonlyArray<unknown>; readonly children?: unknown }>("Autocomplete.Group"),
  Separator: compound<{ readonly className?: string | undefined }>("Autocomplete.Separator"),
  List: compound<{ readonly children?: (item: any) => unknown; readonly className?: string | undefined }>(
    "Autocomplete.List",
  ),
  Empty: compound<{ readonly children?: unknown; readonly className?: string | undefined }>("Autocomplete.Empty"),
  Collection: compound<{ readonly children: (item: any) => unknown }>("Autocomplete.Collection"),
});
