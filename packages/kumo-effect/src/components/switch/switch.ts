// Switch reproduces Base UI's Switch with `nativeButton` (a
// `<button role="switch">` followed by a visually hidden checkbox). State
// works like Checkbox (see checkbox.ts): `checked` makes it a view function,
// otherwise `primitives/state.ts` keeps the value, and an uncontrolled switch
// without a label (and outside a Field) draws its hidden input inside the button.
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  compoundOf,
  flattenChildren,
  tagCompound,
} from "../../utils/compound.ts";
import { autoId } from "../../utils/id.ts";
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
import { Field, isDrawingFieldControl } from "../field/field.ts";

export const KUMO_SWITCH_VARIANTS = {
  size: {
    sm: { classes: "h-5.5 w-8.5", description: "Small switch for compact UIs" },
    base: { classes: "h-6.5 w-10.5", description: "Default switch size" },
    lg: {
      classes: "h-7.5 w-12.5",
      description: "Large switch for prominent toggles",
    },
  },
  variant: {
    default: {
      classes: "",
      description: "Default switch with squircle shape and brand blue color",
    },
    neutral: {
      classes: "",
      description: "Monochrome switch with squircle shape for subtle toggles",
    },
  },
} as const;

export const KUMO_SWITCH_DEFAULT_VARIANTS = {
  size: "base",
  variant: "default",
} as const;

export type KumoSwitchSize = keyof typeof KUMO_SWITCH_VARIANTS.size;
export type KumoSwitchVariant = keyof typeof KUMO_SWITCH_VARIANTS.variant;

export interface KumoSwitchVariantsProps {
  readonly size?: KumoSwitchSize | undefined;
  readonly variant?: KumoSwitchVariant | undefined;
}

export function switchVariants({
  size = KUMO_SWITCH_DEFAULT_VARIANTS.size,
  variant = KUMO_SWITCH_DEFAULT_VARIANTS.variant,
}: KumoSwitchVariantsProps = {}) {
  const sizeConfig = resolveVariant(
    KUMO_SWITCH_VARIANTS.size,
    size,
    KUMO_SWITCH_DEFAULT_VARIANTS.size,
  );
  const variantConfig = resolveVariant(
    KUMO_SWITCH_VARIANTS.variant,
    variant,
    KUMO_SWITCH_DEFAULT_VARIANTS.variant,
  );
  return cn(sizeConfig.classes, variantConfig.classes);
}

export type SwitchSize = KumoSwitchSize;
export type SwitchVariant = KumoSwitchVariant;

const squircleRadius =
  "rounded-[5px] supports-[corner-shape:squircle]:rounded-[10px] [corner-shape:squircle]";

const sizeStyles = {
  sm: { track: "h-4 w-8", thumb: "w-4", slide: "left-4" },
  base: { track: "h-4.5 w-9", thumb: "w-4.5", slide: "left-4.5" },
  lg: { track: "h-5 w-10", thumb: "w-5", slide: "left-5" },
};

// Copied verbatim from Kumo's Switch, which uses these `dark:` classes too.
/* oxlint-disable kumo/no-tailwind-dark-variant */
const colors = (variant: SwitchVariant, checked: boolean) => {
  const isNeutral = variant === "neutral";
  return {
    track: isNeutral
      ? checked
        ? "bg-neutral-500 dark:bg-kumo-base ring-neutral-600 dark:ring-neutral-700"
        : "bg-neutral-150 dark:bg-kumo-base ring-kumo-hairline"
      : checked
        ? "bg-blue-500 dark:bg-blue-600 ring-blue-600 dark:ring-blue-500"
        : "bg-neutral-200 dark:bg-neutral-700 ring-neutral-300 dark:ring-neutral-600",
    thumb: isNeutral
      ? checked
        ? "bg-kumo-base dark:bg-neutral-400"
        : "bg-kumo-base dark:bg-neutral-850"
      : checked
        ? "bg-kumo-base dark:bg-blue-300"
        : "bg-kumo-base dark:bg-neutral-850",
  };
};
/* oxlint-enable kumo/no-tailwind-dark-variant */

interface ControlOptions {
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly required: boolean;
  readonly size: KumoSwitchSize;
  readonly variant: SwitchVariant;
  readonly id: string;
  readonly name?: string | undefined;
  readonly value?: string | undefined;
  readonly form?: string | undefined;
  readonly transitioning?: boolean | undefined;
  readonly item: boolean;
  readonly className?: string | undefined;
  readonly attrs: Record<string, string | undefined>;
  readonly on: On;
  readonly inputInside?: boolean | undefined;
}

const flag = (on: boolean) => (on ? "" : undefined);

const switchControl = <M>(h: Html.H<M>, o: ControlOptions) => {
  const s = sizeStyles[o.size];
  const c = colors(o.variant, o.checked);
  const interactive = !o.disabled && !o.readOnly;
  const state = {
    "data-checked": flag(o.checked),
    "data-unchecked": flag(!o.checked),
    "data-disabled": flag(o.disabled),
    "data-readonly": flag(o.readOnly),
    "data-required": flag(o.required),
  };
  const role = o.attrs.role ?? "switch";
  let button: any = h.button
    .attrs({
      id: o.id,
      tabindex: "0",
      "aria-readonly": o.readOnly ? "true" : undefined,
      "aria-required": o.required ? "true" : undefined,
      ...state,
      ...o.attrs,
      "data-kumo-component": "Switch",
      "data-kumo-part": o.item ? "item" : undefined,
      type: "button",
      role,
      [role === "switch" ? "aria-checked" : "aria-pressed"]: String(o.checked),
      "aria-busy": o.transitioning ? "true" : undefined,
    } as Record<string, string | undefined>)
    .disabled(o.disabled)
    .class(
      cn(
        "relative inline-flex cursor-pointer items-center border-none p-0 ring",
        o.item
          ? "focus:ring-kumo-focus/50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand"
          : "focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand",
        "transition-colors duration-150 ease-out motion-reduce:transition-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
        s.track,
        squircleRadius,
        c.track,
        o.className,
      ),
    );
  button = o.on(button, "click", () => (interactive ? !o.checked : NoChange));
  const thumb = h.div.class(
    cn(
      "absolute top-0 bottom-0 shadow-[0_0_1px_0.5px_var(--color-kumo-shadow-edge),0_1px_2px_var(--color-kumo-shadow-drop)]",
      s.thumb,
      squircleRadius,
      c.thumb,
      "transition-all duration-150 ease-out motion-reduce:transition-none",
      o.checked ? s.slide : "left-0",
    ),
  );
  const input = h.input
    .attrs({
      type: "checkbox",
      "aria-hidden": "true",
      // Base UI's hidden input also carries the Field's description.
      "aria-describedby": o.attrs["aria-describedby"],
      name: o.name,
      form: o.form,
      required: flag(o.required),
      tabindex: "-1",
      style: o.name ? visuallyHiddenInput : visuallyHidden,
      value: o.value,
    })
    .checked(o.checked)
    .disabled(o.disabled);
  if (o.inputInside) return [button.children(thumb, input)];
  return [button.children(thumb), input];
};

/** Switch props. Mirrors `@cloudflare/kumo`'s `SwitchProps`. */
export interface SwitchProps<M> extends PassThroughAttributes {
  /** Instance key, needed for uncontrolled switches drawn side by side. */
  readonly key?: string | undefined;
  readonly variant?: SwitchVariant | undefined;
  readonly label?: Children<M> | undefined;
  readonly labelTooltip?: string | number | undefined;
  readonly required?: boolean | undefined;
  /** @default true */
  readonly controlFirst?: boolean | undefined;
  /** @default "base" */
  readonly size?: KumoSwitchSize | undefined;
  readonly checked?: boolean | undefined;
  readonly defaultChecked?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly onCheckedChange?: ((checked: boolean) => M | undefined) | undefined;
  /** Shows `aria-busy` while an async toggle settles. */
  readonly transitioning?: boolean | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly value?: string | undefined;
  readonly form?: string | undefined;
  readonly role?: string | undefined;
  readonly className?: string | undefined;
}

const SwitchBase = <M>(h: Html.H<M>, props: SwitchProps<M>) => {
  const {
    className,
    disabled = false,
    readOnly = false,
    size = "base",
    variant = "default",
    label,
    labelTooltip,
    required,
    controlFirst = true,
    transitioning,
    name,
    value,
  } = props;
  const { id: _id, ...attrs } = passThrough(props);
  const labelHint = typeof label === "string" ? label : undefined;
  const hint = scopedHint(h, "switch", name, labelHint, attrs["aria-label"]);
  const id = props.id ?? autoId(h, "switch", hint);
  const hasLabel = Boolean(label);

  return controllable<M, boolean>(h, {
    key: props.key ?? hintKey(hint),
    value: props.checked,
    defaultValue: props.defaultChecked ?? false,
    onChange: props.onCheckedChange,
    render: (checked, on) => {
      const control = (aria: Record<string, string | undefined> = {}) =>
        switchControl(h, {
          checked,
          disabled,
          readOnly,
          required: Boolean(required),
          size,
          variant,
          id,
          name,
          value,
          form: props.form,
          transitioning,
          item: false,
          className,
          attrs: {
            ...attrs,
            role: props.role,
            "aria-label": attrs["aria-label"] ?? labelHint ?? "Switch",
            ...aria,
            "data-filled": hasLabel && checked ? "" : undefined,
          },
          on,
          // Inside a Field, Base UI draws the hidden input after the button.
          inputInside:
            !hasLabel &&
            props.checked === undefined &&
            !isDrawingFieldControl(),
        });
      if (!hasLabel) {
        const drawn = control();
        return drawn.length === 1 ? drawn[0] : drawn;
      }
      return Field(h, {
        label,
        required,
        labelTooltip,
        controlFirst,
        controlId: id,
        filled: checked,
        children: (aria) => control({ ...aria }),
      });
    },
  });
};

/** Switch.Item props. Mirrors `@cloudflare/kumo`'s `SwitchItemProps`. */
export interface SwitchItemProps<M> {
  readonly key?: string | undefined;
  readonly variant?: SwitchVariant | undefined;
  readonly label: Children<M>;
  readonly className?: string | undefined;
  readonly checked?: boolean | undefined;
  readonly defaultChecked?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly required?: boolean | undefined;
  readonly onCheckedChange?: ((checked: boolean) => M | undefined) | undefined;
  readonly size?: KumoSwitchSize | undefined;
  readonly transitioning?: boolean | undefined;
  readonly name?: string | undefined;
  readonly value?: string | undefined;
}

/**
 * Item props with the item's id hint, taken once by `Switch.Item` (see
 * `scopedHint`) and reused when `Switch.Group` draws it again.
 */
interface DrawnItemProps<M> extends SwitchItemProps<M> {
  readonly idHint: string | number | undefined;
}

const drawItem = <M>(
  h: Html.H<M>,
  props: DrawnItemProps<M>,
  controlFirst: boolean,
  groupDisabled: boolean,
) => {
  const {
    className,
    disabled,
    size = "base",
    variant = "default",
    label,
    name,
    required,
    value,
  } = props;
  const { idHint } = props;
  const id = autoId(h, "switch-item", idHint);
  return controllable<M, boolean>(h, {
    key: props.key ?? hintKey(idHint),
    value: props.checked,
    defaultValue: props.defaultChecked ?? false,
    onChange: props.onCheckedChange,
    render: (checked, on) =>
      h.label
        .attrs({
          "data-kumo-component": "Switch",
          "data-kumo-part": "item-label",
        })
        .class(
          cn(
            "relative m-0 inline-flex items-center gap-2",
            !controlFirst && "flex-row-reverse justify-end",
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
            className,
          ),
        )
        .children(
          ...switchControl(h, {
            checked,
            disabled: Boolean(disabled),
            readOnly: groupDisabled,
            required: Boolean(required),
            size,
            variant,
            id,
            name,
            value,
            transitioning: props.transitioning,
            item: true,
            attrs: {},
            on,
          }),
          h.span
            .class("text-base font-medium text-kumo-default")
            .children(label as any),
        ),
  });
};

const SwitchItem = <M>(h: Html.H<M>, props: SwitchItemProps<M>) => {
  const drawn: DrawnItemProps<M> = {
    ...props,
    idHint: scopedHint(
      h,
      "switch-item",
      props.name,
      props.value,
      typeof props.label === "string" ? props.label : undefined,
    ),
  };
  return tagCompound(drawItem(h, drawn, true, false), "Switch.Item", drawn);
};

export interface SwitchLegendProps<M> {
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
}

/** A legend's id hint, taken once per legend (see `scopedHint`). */
const legendHint = <M>(h: Html.H<M>, children: unknown) =>
  scopedHint(
    h,
    "switch-legend",
    typeof children === "string" ? children : undefined,
  );

const legendId = <M>(h: Html.H<M>, hint: string | number | undefined) =>
  autoId(h, "legend", hint);

const legend = <M>(
  h: Html.H<M>,
  className: string | undefined,
  children: unknown,
  disabled: boolean,
  hint: string | number | undefined,
) =>
  h.div
    .class(cn("text-base font-medium text-kumo-default", className))
    .attrs({
      id: legendId(h, hint),
      "data-disabled": flag(disabled),
    })
    .children(children as any);

const SwitchLegend = <M>(h: Html.H<M>, props: SwitchLegendProps<M>) => {
  const hint = legendHint(h, props.children);
  return tagCompound(
    legend(h, props.className, props.children, false, hint),
    "Switch.Legend",
    { ...props, hint },
  );
};

/** Switch.Group props. Mirrors `@cloudflare/kumo`'s `SwitchGroupProps`. */
export interface SwitchGroupProps<M> {
  readonly legend?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly error?: string | undefined;
  readonly description?: Children<M> | undefined;
  readonly disabled?: boolean | undefined;
  /** @default true */
  readonly controlFirst?: boolean | undefined;
  readonly className?: string | undefined;
}

const SwitchGroup = <M>(h: Html.H<M>, props: SwitchGroupProps<M>) => {
  const {
    legend: legendText,
    error,
    description,
    disabled = false,
    controlFirst = true,
    className,
  } = props;
  const children = flattenChildren(props.children);
  const legendChild = children.find(
    (child) => compoundOf(child)?.kind === "Switch.Legend",
  );
  // Base UI's Fieldset points aria-labelledby at its legend after mount.
  const textHint = legendText ? legendHint(h, legendText) : undefined;
  const labelledBy = legendText
    ? legendId(h, textHint)
    : legendChild
      ? legendId(h, compoundOf(legendChild)!.props.hint)
      : undefined;
  return h.fieldset
    .class(cn("flex flex-col gap-4", className))
    .attrs({ "aria-labelledby": labelledBy, "data-disabled": flag(disabled) })
    .disabled(disabled)
    .children(
      legendText ? legend(h, undefined, legendText, disabled, textHint) : null,
      ...children
        .filter((child) => compoundOf(child)?.kind === "Switch.Legend")
        .map((child) => {
          const { props: legendProps } = compoundOf(child)!;
          return legend(
            h,
            legendProps.className,
            legendProps.children,
            disabled,
            legendProps.hint,
          );
        }),
      h.div
        .attrs({ "data-kumo-component": "Switch", "data-kumo-part": "items" })
        .class("flex flex-col gap-2")
        .children(
          ...children
            .filter((child) => compoundOf(child)?.kind !== "Switch.Legend")
            .map((child) => {
              const compound = compoundOf(child);
              // A disabled fieldset disables its buttons natively; the items
              // stay interactive in the Model, as in Base UI's server render.
              return compound?.kind === "Switch.Item"
                ? drawItem(h, compound.props, controlFirst, false)
                : (child as any);
            }),
        ),
      error ? h.p.class("text-sm text-kumo-danger").children(error) : null,
      description
        ? h.p
            .class("text-sm leading-snug text-pretty text-kumo-subtle")
            .children(description as any)
        : null,
    );
};

/**
 * Toggle switch with optional label, plus `Switch.Item`, `Switch.Group` and
 * `Switch.Legend`.
 *
 * ```ts
 * Switch(h, { label: "Wi-Fi", checked: model.wifi, onCheckedChange: (on) => Msg.ToggledWifi({ on }) })
 * ```
 */
export const Switch = Object.assign(SwitchBase, {
  Item: SwitchItem,
  Group: SwitchGroup,
  Legend: SwitchLegend,
});
