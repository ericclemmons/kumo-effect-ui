// Checkbox reproduces Base UI's Checkbox DOM (a `<span role="checkbox">`
// followed by a visually hidden native checkbox), not kit `Checkbox` (a
// `<button>` with the input inside). State follows Base UI's useControlled:
// `checked` makes it a view function, otherwise `primitives/state.ts` keeps
// the value. A headless view returns one node, so an uncontrolled checkbox
// without a label draws its hidden input inside the root span instead of
// after it (no visual difference: the input is fixed and clipped).
//
// Behavior, as Base UI: a click on the root toggles it (and is prevented, so
// a wrapping label doesn't toggle it again); Space toggles on keyup; a click
// on a label that points at the hidden input toggles it through the input.
import type { Html } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { MinusIcon } from "../../icons/phosphor/Minus.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import {
  compoundOf,
  flattenChildren,
  tagCompound,
} from "../../utils/compound.ts";
import {
  type Children,
  passThrough,
  type PassThroughAttributes,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { hintKey, scopedHint } from "../../utils/scoped-key.ts";
import {
  visuallyHidden,
  visuallyHiddenInput,
} from "../../utils/visually-hidden.ts";
import { controllable, NoChange, type On } from "../../primitives/state.ts";
import { labelContent } from "../label/label.ts";

export const KUMO_CHECKBOX_VARIANTS = {
  variant: {
    default: {
      classes:
        "[&:focus-within>span]:ring-kumo-focus [&:hover>span]:ring-kumo-hairline",
      description: "Default checkbox appearance",
    },
    error: {
      classes: "[&>span]:ring-kumo-danger",
      description: "Error state for validation failures",
    },
  },
  appearance: {
    default: {
      classes: "",
      description: "Standard inline checkbox item",
    },
    card: {
      classes:
        "rounded-lg border border-kumo-hairline bg-kumo-base p-3 hover:not-has-[[data-checked]]:bg-kumo-elevated has-[[data-checked]]:border-kumo-interact has-[[data-checked]]:bg-kumo-tint",
      description:
        "Choice card appearance with border, padding, and highlighted selection state",
    },
  },
} as const;

export const KUMO_CHECKBOX_DEFAULT_VARIANTS = {
  variant: "default",
  appearance: "default",
} as const;

export type KumoCheckboxVariant = keyof typeof KUMO_CHECKBOX_VARIANTS.variant;
export type KumoCheckboxAppearance =
  keyof typeof KUMO_CHECKBOX_VARIANTS.appearance;

export interface KumoCheckboxVariantsProps {
  readonly variant?: KumoCheckboxVariant | undefined;
  readonly appearance?: KumoCheckboxAppearance | undefined;
}

export function checkboxVariants({
  variant = KUMO_CHECKBOX_DEFAULT_VARIANTS.variant,
  appearance = KUMO_CHECKBOX_DEFAULT_VARIANTS.appearance,
}: KumoCheckboxVariantsProps = {}) {
  return cn(
    resolveVariant(
      KUMO_CHECKBOX_VARIANTS.variant,
      variant,
      KUMO_CHECKBOX_DEFAULT_VARIANTS.variant,
    ).classes,
    resolveVariant(
      KUMO_CHECKBOX_VARIANTS.appearance,
      appearance,
      KUMO_CHECKBOX_DEFAULT_VARIANTS.appearance,
    ).classes,
  );
}

export type CheckboxVariant = KumoCheckboxVariant;

// --- Base UI Checkbox.Root + Checkbox.Indicator -----------------------------

interface ControlState {
  readonly checked: boolean;
  readonly indeterminate: boolean;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly required: boolean;
}

const flag = (on: boolean) => (on ? "" : undefined);

const stateAttrs = (s: ControlState) => ({
  "data-checked": flag(s.checked && !s.indeterminate),
  "data-unchecked": flag(!s.checked && !s.indeterminate),
  "data-indeterminate": flag(s.indeterminate),
  "data-disabled": flag(s.disabled),
  "data-readonly": flag(s.readOnly),
  "data-required": flag(s.required),
});

interface ControlOptions<V> extends ControlState {
  readonly rootId: string;
  readonly inputId: string;
  readonly name?: string | undefined;
  /** The hidden input's `value` attribute, when it has one. */
  readonly inputValue?: string | undefined;
  readonly form?: string | undefined;
  readonly className: string;
  readonly attrs: Record<string, string | undefined>;
  readonly on: On;
  /** The next state value when toggled to `checked`. */
  readonly next: (checked: boolean, current: V) => V;
  /** Draw the hidden input inside the root (see the file header). */
  readonly inputInside?: boolean | undefined;
  /** Base UI's Field filled state, which a labeled checkbox gets after mount. */
  readonly filled?: boolean | undefined;
}

const checkboxControl = <M, V>(h: Html.H<M>, o: ControlOptions<V>) => {
  const state = stateAttrs(o);
  const interactive = !o.disabled && !o.readOnly;
  const toggle = (_: unknown, current: V) =>
    interactive ? o.next(!o.checked, current) : NoChange;
  let root: any = h.span.class(o.className).attrs({
    id: o.rootId,
    role: "checkbox",
    "aria-checked": o.indeterminate ? "mixed" : String(o.checked),
    "aria-readonly": o.readOnly ? "true" : undefined,
    "aria-required": o.required ? "true" : undefined,
    "aria-disabled": o.disabled ? "true" : undefined,
    tabindex: o.disabled ? "-1" : "0",
    ...o.attrs,
    ...state,
    "data-filled": flag(Boolean(o.filled)),
  } as Record<string, string | undefined>);
  root = o.on(root, "click", toggle, { preventDefault: "always" });
  // Base UI toggles on Space keyup; the kit host only prevents the page
  // scroll from a handler that returns a message, so this toggles on keydown.
  root = o.on(
    root,
    "keydown",
    (payload: Html.KeyPayload, current: V) =>
      payload.key === " " ? toggle(payload, current) : NoChange,
    { preventDefault: true },
  );
  const indicator = h.span
    .class(
      "flex items-center justify-center text-kumo-inverse data-[unchecked]:invisible",
    )
    .attrs({ ...state, "data-filled": flag(Boolean(o.filled)) })
    .children(
      Icon(h, o.indeterminate ? MinusIcon : CheckIcon, {
        weight: "bold",
        size: 12,
      }),
    );

  let input: any = h.input
    .attrs({
      type: "checkbox",
      "aria-hidden": "true",
      id: o.inputId,
      name: o.name,
      form: o.form,
      required: flag(o.required),
      tabindex: "-1",
      style: o.name ? visuallyHiddenInput : visuallyHidden,
      value: o.inputValue,
    })
    .checked(o.checked)
    .disabled(o.disabled);
  input = o.on(input, "input", (payload: Html.InputPayload, current: V) =>
    interactive ? o.next(payload.checked, current) : NoChange,
  );
  if (o.inputInside) return [root.children(indicator, input)];
  return [root.children(indicator), input];
};

// --- Checkbox ---------------------------------------------------------------

/** Checkbox props. Mirrors `@cloudflare/kumo`'s `CheckboxProps`. */
export interface CheckboxProps<M> extends PassThroughAttributes {
  /** Instance key, needed for uncontrolled checkboxes drawn side by side. */
  readonly key?: string | undefined;
  readonly variant?: CheckboxVariant | undefined;
  readonly label?: Children<M> | undefined;
  readonly labelTooltip?: string | number | undefined;
  /** @default true */
  readonly controlFirst?: boolean | undefined;
  readonly checked?: boolean | undefined;
  readonly defaultChecked?: boolean | undefined;
  readonly indeterminate?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly onCheckedChange?: ((checked: boolean) => M | undefined) | undefined;
  readonly name?: string | undefined;
  readonly value?: string | undefined;
  readonly form?: string | undefined;
  readonly required?: boolean | undefined;
  readonly className?: string | undefined;
  readonly id?: string | undefined;
}

const CheckboxBase = <M>(h: Html.H<M>, props: CheckboxProps<M>) => {
  const {
    className,
    indeterminate = false,
    disabled = false,
    readOnly = false,
    variant = "default",
    label,
    labelTooltip,
    controlFirst = true,
    required,
    name,
  } = props;
  const { id: _id, ...attrs } = passThrough(props);
  const hint = scopedHint(
    h,
    "checkbox",
    props.key,
    name,
    props.value,
    typeof label === "string" ? label : undefined,
    attrs["aria-label"],
  );
  const rootId = autoId(h, "checkbox", hint);
  const inputId = props.id ?? autoId(h, "checkbox-input", hint);
  const labelId = autoId(h, "field-label", hint);
  const tooltipId = autoId(h, "checkbox-tooltip-trigger", hint);
  const hasLabel = Boolean(label);

  return controllable<M, boolean>(h, {
    key: props.key ?? hintKey(hint),
    value: props.checked,
    defaultValue: props.defaultChecked ?? false,
    onChange: props.onCheckedChange,
    render: (checked, on) => {
      const control = checkboxControl<M, boolean>(h, {
        checked,
        indeterminate,
        disabled,
        readOnly,
        required: Boolean(required),
        rootId,
        inputId,
        name,
        inputValue: props.value,
        form: props.form,
        on,
        next: (next) => next,
        inputInside: !hasLabel && props.checked === undefined,
        filled: hasLabel && checked,
        attrs: {
          "data-kumo-component": "Checkbox",
          "aria-labelledby": hasLabel ? labelId : undefined,
          ...attrs,
        },
        className: cn(
          "relative flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-0 bg-kumo-base ring after:absolute after:-inset-x-3 after:-inset-y-2 focus:outline-hidden",
          hasLabel && "mt-0.5",
          variant === "error" ? "ring-kumo-danger" : "ring-kumo-hairline",
          !disabled &&
            "hover:ring-kumo-hairline focus:ring-2 focus:ring-kumo-focus focus-visible:ring-2 focus-visible:ring-kumo-brand",
          "data-[checked]:bg-kumo-contrast data-[checked]:ring-kumo-contrast data-[indeterminate]:bg-kumo-contrast data-[indeterminate]:ring-kumo-contrast",
          disabled && "cursor-not-allowed opacity-50",
          className,
        ),
      });
      if (!hasLabel) return control.length === 1 ? control[0] : control;
      const filled = flag(checked);
      return h.div
        .class("inline-flex")
        .attr("data-filled", filled)
        .children(
          h.label
            .class(
              cn(
                "!m-0 inline-flex !min-h-0 items-start gap-2 !text-base",
                controlFirst ? "flex-row" : "flex-row-reverse justify-end",
                disabled ? "cursor-not-allowed" : "cursor-pointer",
              ),
            )
            .attrs({ id: labelId, for: inputId, "data-filled": filled })
            .children(
              ...control,
              h.span.class("inline-flex items-center gap-1").children(
                ...labelContent(
                  h,
                  {
                    showOptional: required === false,
                    tooltip: labelTooltip,
                    children: label,
                  },
                  tooltipId,
                ),
              ),
            ),
        );
    },
  });
};

// --- Checkbox.Item ----------------------------------------------------------

/** Checkbox.Item props. Mirrors `@cloudflare/kumo`'s `CheckboxItemProps`. */
export interface CheckboxItemProps<M> {
  readonly key?: string | undefined;
  readonly variant?: CheckboxVariant | undefined;
  readonly appearance?: KumoCheckboxAppearance | undefined;
  readonly label: Children<M>;
  readonly description?: Children<M> | undefined;
  readonly value?: string | undefined;
  readonly className?: string | undefined;
  readonly checked?: boolean | undefined;
  readonly defaultChecked?: boolean | undefined;
  readonly indeterminate?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly onCheckedChange?: ((checked: boolean) => M | undefined) | undefined;
  readonly name?: string | undefined;
}

/**
 * Item props with the item's id hint, taken once by `Checkbox.Item` (see
 * `scopedHint`) and reused when `Checkbox.Group` draws it again.
 */
interface DrawnItemProps<M> extends CheckboxItemProps<M> {
  readonly idHint: string | number | undefined;
}

interface GroupContext<M> {
  readonly controlFirst: boolean | undefined;
  readonly appearance: KumoCheckboxAppearance;
  readonly orientation: "vertical" | "horizontal" | null;
  readonly value: ReadonlyArray<string>;
  readonly disabled: boolean;
  readonly on: On;
  readonly onValueChange?:
    | ((value: ReadonlyArray<string>) => M | undefined)
    | undefined;
}

const drawItem = <M, V>(
  h: Html.H<M>,
  props: DrawnItemProps<M>,
  group: GroupContext<M> | undefined,
  checked: boolean,
  on: On,
  next: (checked: boolean, current: V) => V,
) => {
  const {
    className,
    indeterminate = false,
    variant = "default",
    appearance: appearanceProp,
    label,
    description,
    value,
    name,
  } = props;
  const disabled = props.disabled;
  const groupAppearance = group?.appearance ?? "default";
  const orientation = group?.orientation ?? null;
  const appearance = appearanceProp ?? groupAppearance;
  const isCard = appearance === "card";
  const controlFirst = group?.controlFirst ?? !isCard;
  const isJoined = isCard && groupAppearance === "card" && orientation !== null;

  const hint = props.idHint;
  // Base UI points the checkbox's aria-labelledby at its wrapping label after mount.
  const labelId = autoId(h, "item-label", hint);
  const control = checkboxControl<M, V>(h, {
    checked,
    indeterminate,
    disabled: Boolean(disabled || group?.disabled),
    readOnly: false,
    required: false,
    rootId: autoId(h, "checkbox", hint),
    inputId: autoId(h, "checkbox-input", hint),
    name,
    inputValue:
      value === undefined
        ? undefined
        : group
          ? (checked && value) || ""
          : value,
    on,
    next,
    attrs: {
      "data-kumo-component": "Checkbox",
      "data-kumo-part": "item",
      "aria-labelledby": labelId,
    },
    className: isCard
      ? cn(
          "relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-0 bg-kumo-base ring focus:ring-kumo-focus focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand",
          variant === "error" ? "ring-kumo-danger" : "ring-kumo-line",
          !disabled && variant !== "error" && "group-hover:ring-kumo-hairline",
          "data-[checked]:bg-kumo-contrast data-[checked]:ring-kumo-contrast data-[indeterminate]:bg-kumo-contrast data-[indeterminate]:ring-kumo-contrast",
        )
      : cn(
          "peer relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-0 bg-kumo-base ring after:absolute after:-inset-x-3 after:-inset-y-2",
          variant === "error" ? "ring-kumo-danger" : "ring-kumo-hairline",
          !disabled &&
            "group-hover:ring-kumo-hairline hover:ring-kumo-hairline focus:ring-2 focus:ring-kumo-focus focus-visible:ring-2 focus-visible:ring-kumo-brand",
          "data-[checked]:bg-kumo-contrast data-[checked]:ring-kumo-contrast data-[indeterminate]:bg-kumo-contrast data-[indeterminate]:ring-kumo-contrast",
        ),
  });

  const labelAttrs = {
    id: labelId,
    "data-kumo-component": "Checkbox",
    "data-kumo-part": "item-label",
  };
  if (isCard) {
    return h.label
      .attrs(labelAttrs)
      .class(
        cn(
          "group relative m-0 flex items-start gap-3 bg-kumo-base p-3 has-[[data-checked]]:bg-kumo-tint",
          isJoined
            ? cn(
                "border-b border-kumo-line bg-clip-padding last:border-b-0",
                orientation === "horizontal" &&
                  "odd:border-r [&:last-child:nth-child(odd)]:border-r-0 [&:nth-last-child(2):nth-child(odd)]:border-b-0",
              )
            : "rounded-lg border border-kumo-hairline has-[[data-checked]]:border-kumo-interact",
          controlFirst && "flex-row-reverse",
          variant === "error" &&
            cn(
              "has-[[data-checked]]:bg-kumo-base",
              !isJoined &&
                "border-kumo-danger has-[[data-checked]]:border-kumo-danger",
            ),
          disabled
            ? "cursor-not-allowed opacity-50"
            : cn(
                "cursor-pointer has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-50",
                variant !== "error" &&
                  "hover:not-has-[[data-disabled]]:not-has-[[data-checked]]:bg-kumo-elevated",
              ),
          className,
        ),
      )
      .children(
        h.div
          .class("flex min-w-0 flex-1 flex-col gap-0.5")
          .children(
            h.span
              .class("text-base font-medium text-kumo-default")
              .children(label as any),
            description
              ? h.span
                  .class("text-sm leading-snug text-pretty text-kumo-subtle")
                  .children(description as any)
              : null,
          ),
        ...control,
      );
  }
  return h.label
    .attrs(labelAttrs)
    .class(
      cn(
        "relative m-0 inline-flex items-start gap-2",
        !controlFirst && "flex-row-reverse justify-end",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        className,
      ),
    )
    .children(
      ...control,
      h.span.class("text-base text-kumo-default").children(label as any),
    );
};

const CheckboxItem = <M>(h: Html.H<M>, props: CheckboxItemProps<M>) => {
  const idHint = scopedHint(
    h,
    "checkbox-item",
    props.value,
    props.name,
    typeof props.label === "string" ? props.label : undefined,
  );
  const drawn: DrawnItemProps<M> = { ...props, idHint };
  return tagCompound(
    controllable<M, boolean>(h, {
      key: props.key ?? hintKey(idHint),
      value: props.checked,
      defaultValue: props.defaultChecked ?? false,
      onChange: props.onCheckedChange,
      render: (checked, on) =>
        drawItem<M, boolean>(h, drawn, undefined, checked, on, (next) => next),
    }),
    "Checkbox.Item",
    drawn,
  );
};

const drawGroupItem = <M>(
  h: Html.H<M>,
  props: DrawnItemProps<M>,
  group: GroupContext<M>,
) => {
  const { value } = props;
  const checked =
    value !== undefined ? group.value.includes(value) : Boolean(props.checked);
  return drawItem<M, ReadonlyArray<string>>(
    h,
    props,
    group,
    checked,
    group.on,
    (next, current) => {
      if (value === undefined) return current;
      return next
        ? [...current.filter((v) => v !== value), value]
        : current.filter((v) => v !== value);
    },
  );
};

// --- Checkbox.Legend / Checkbox.Group ---------------------------------------

export interface CheckboxLegendProps<M> {
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
}

/** A legend's id hint, taken once per legend (see `scopedHint`). */
const legendHint = <M>(h: Html.H<M>, children: unknown) =>
  scopedHint(
    h,
    "checkbox-legend",
    typeof children === "string" ? children : undefined,
  );

const legendId = <M>(h: Html.H<M>, hint: string | number | undefined) =>
  autoId(h, "legend", hint);

const legend = <M>(
  h: Html.H<M>,
  className: string | undefined,
  children: unknown,
  hint: string | number | undefined,
) =>
  h.div
    .class(cn("text-base font-medium text-kumo-default", className))
    .id(legendId(h, hint))
    .children(children as any);

const CheckboxLegend = <M>(h: Html.H<M>, props: CheckboxLegendProps<M>) => {
  const hint = legendHint(h, props.children);
  return tagCompound(
    legend(h, props.className, props.children, hint),
    "Checkbox.Legend",
    { ...props, hint },
  );
};

/** Checkbox.Group props. Mirrors `@cloudflare/kumo`'s `CheckboxGroupProps`. */
export interface CheckboxGroupProps<M> {
  readonly key?: string | undefined;
  readonly legend?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly error?: string | undefined;
  readonly description?: Children<M> | undefined;
  readonly defaultValue?: ReadonlyArray<string> | undefined;
  readonly value?: ReadonlyArray<string> | undefined;
  readonly onValueChange?:
    | ((value: ReadonlyArray<string>) => M | undefined)
    | undefined;
  readonly allValues?: ReadonlyArray<string> | undefined;
  readonly disabled?: boolean | undefined;
  /** @default "vertical" */
  readonly orientation?: "vertical" | "horizontal" | undefined;
  /** @default "default" */
  readonly appearance?: KumoCheckboxAppearance | undefined;
  readonly controlFirst?: boolean | undefined;
  readonly className?: string | undefined;
}

const CheckboxGroup = <M>(h: Html.H<M>, props: CheckboxGroupProps<M>) => {
  const {
    legend: legendText,
    error,
    description,
    disabled = false,
    orientation = "vertical",
    appearance = "default",
    controlFirst,
    className,
  } = props;
  const children = flattenChildren(props.children);
  const legends = children.filter(
    (child) => compoundOf(child)?.kind === "Checkbox.Legend",
  );
  const items = children.filter(
    (child) => compoundOf(child)?.kind !== "Checkbox.Legend",
  );
  // Base UI's Fieldset points aria-labelledby at its legend after mount.
  const [firstLegend] = legends;
  const textHint = legendText ? legendHint(h, legendText) : undefined;
  const labelledBy = legendText
    ? legendId(h, textHint)
    : firstLegend
      ? legendId(h, compoundOf(firstLegend)!.props.hint)
      : undefined;

  return controllable<M, ReadonlyArray<string>>(h, {
    key: props.key ?? hintKey(scopedHint(h, "checkbox-group", legendText)),
    value: props.value,
    defaultValue: props.defaultValue ?? [],
    onChange: props.onValueChange,
    render: (value, on) => {
      const group: GroupContext<M> = {
        controlFirst,
        appearance,
        orientation,
        value,
        disabled,
        on,
      };
      return h.div.attr("role", "group").children(
        h.fieldset
          .attr("aria-labelledby", labelledBy)
          .class(
            cn(
              "flex flex-col p-0",
              appearance === "card" ? "gap-2" : "gap-4",
              className,
            ),
          )
          .children(
            legendText ? legend(h, undefined, legendText, textHint) : null,
            ...legends.map((child) => {
              const { props: legendProps } = compoundOf(child)!;
              return legend(
                h,
                legendProps.className,
                legendProps.children,
                legendProps.hint,
              );
            }),
            h.div
              .attrs({
                "data-kumo-component": "Checkbox",
                "data-kumo-part": "items",
              })
              .class(
                cn(
                  orientation === "vertical"
                    ? appearance === "card"
                      ? "flex flex-col overflow-hidden rounded-lg ring ring-kumo-line"
                      : "flex flex-col gap-2"
                    : appearance === "card"
                      ? "grid grid-cols-2 overflow-hidden rounded-lg bg-kumo-base ring ring-kumo-line"
                      : "flex flex-row flex-wrap gap-2",
                ),
              )
              .children(
                ...items.map((child) => {
                  const compound = compoundOf(child);
                  return compound?.kind === "Checkbox.Item"
                    ? drawGroupItem(h, compound.props, group)
                    : (child as any);
                }),
              ),
            error
              ? h.p.class("text-sm text-kumo-danger").children(error)
              : null,
            description
              ? h.p
                  .class("text-sm leading-snug text-pretty text-kumo-subtle")
                  .children(description as any)
              : null,
          ),
      );
    },
  });
};

/**
 * Checkbox with optional label, plus `Checkbox.Item`, `Checkbox.Group` and
 * `Checkbox.Legend`.
 *
 * ```ts
 * Checkbox(h, { label: "Accept terms", checked: model.terms, onCheckedChange: (checked) => Msg.ToggledTerms({ checked }) })
 * ```
 */
export const Checkbox = Object.assign(CheckboxBase, {
  Item: CheckboxItem,
  Group: CheckboxGroup,
  Legend: CheckboxLegend,
});
