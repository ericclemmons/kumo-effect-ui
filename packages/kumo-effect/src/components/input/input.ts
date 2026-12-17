import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import {
  type ControlEventProps,
  type NativeControlProps,
  nativeControlAttrs,
  withControlEvents,
} from "../../utils/form.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { scopedHint } from "../../utils/scoped-key.ts";
import { Field, type FieldError, normalizeFieldError } from "../field/field.ts";

/** Input size and variant definitions mapping names to their Tailwind classes. */
export const KUMO_INPUT_VARIANTS = {
  size: {
    xs: {
      classes: "h-5 gap-1 rounded-sm px-1.5 text-xs",
      description: "Extra small input for compact UIs",
    },
    sm: {
      classes: "h-6.5 gap-1 rounded-md px-2 text-xs",
      description: "Small input for secondary fields",
    },
    base: {
      classes: "h-9 gap-1.5 rounded-lg px-3 text-base",
      description: "Default input size",
    },
    lg: {
      classes: "h-10 gap-2 rounded-lg px-4 text-base",
      description: "Large input for prominent fields",
    },
  },
  variant: {
    default: {
      classes: "focus:ring-kumo-focus/50 focus:ring-[1.5px]",
      description: "Default input appearance",
    },
    error: {
      classes: "!ring-kumo-danger focus:ring-kumo-danger/50 focus:ring-[1.5px]",
      description: "Error state for validation failures",
    },
  },
} as const;

export const KUMO_INPUT_DEFAULT_VARIANTS = {
  size: "base",
  variant: "default",
} as const;

export type KumoInputSize = keyof typeof KUMO_INPUT_VARIANTS.size;
export type KumoInputVariant = keyof typeof KUMO_INPUT_VARIANTS.variant;

export interface KumoInputVariantsProps {
  /** @default "base" */
  readonly size?: KumoInputSize | undefined;
  /** @default "default" */
  readonly variant?: KumoInputVariant | undefined;
  readonly parentFocusIndicator?: boolean | undefined;
  readonly focusIndicator?: boolean | undefined;
}

export function inputVariants({
  variant = KUMO_INPUT_DEFAULT_VARIANTS.variant,
  size = KUMO_INPUT_DEFAULT_VARIANTS.size,
  parentFocusIndicator = false,
  focusIndicator = false,
}: KumoInputVariantsProps = {}) {
  return cn(
    "border-0 bg-kumo-control text-kumo-default ring ring-kumo-line outline-none focus:outline-hidden",
    "kumo-input-placeholder disabled:text-kumo-inactive",
    resolveVariant(
      KUMO_INPUT_VARIANTS.size,
      size,
      KUMO_INPUT_DEFAULT_VARIANTS.size,
    ).classes,
    resolveVariant(
      KUMO_INPUT_VARIANTS.variant,
      variant,
      KUMO_INPUT_DEFAULT_VARIANTS.variant,
    ).classes,
    parentFocusIndicator && "has-focus-visible:outline-hidden",
    parentFocusIndicator &&
      (variant === "error"
        ? "focus-within:ring-[1.5px] focus-within:ring-kumo-danger/50"
        : "focus-within:ring-[1.5px] focus-within:ring-kumo-focus/50"),
    focusIndicator &&
      (variant === "error"
        ? "focus:ring-[1.5px] focus:ring-kumo-danger/50"
        : "focus:ring-[1.5px] focus:ring-kumo-focus/50"),
  );
}

/** Input props. Mirrors `@cloudflare/kumo`'s `InputProps`. */
export interface InputProps<M>
  extends
    CommonProps,
    NativeControlProps,
    ControlEventProps<M>,
    Pick<KumoInputVariantsProps, "size" | "variant"> {
  /** Label content (enables the Field wrapper). */
  readonly label?: Children<M> | undefined;
  readonly labelTooltip?: string | number | undefined;
  readonly description?: Children<M> | undefined;
  readonly error?: string | FieldError<M> | undefined;
  /** Suppress password manager overlays on non-credential inputs. */
  readonly passwordManagerIgnore?: boolean | undefined;
}

/** Base UI `Input`'s `<input>`: an auto id, `data-disabled`, the value. */
export const baseInput = <M>(
  h: Html.H<M>,
  props: NativeControlProps &
    ControlEventProps<M> & { readonly id?: string | undefined },
) => {
  let input = h.input
    .attrs({
      id:
        props.id ??
        autoId(
          h,
          "input",
          scopedHint(
            h,
            "input",
            props.name,
            (props as any)["aria-label"],
            (props as any).label,
            props.placeholder,
          ),
        ),
      ...nativeControlAttrs(props),
      "data-disabled": props.disabled ? "" : undefined,
    })
    .disabled(Boolean(props.disabled));
  const value = props.value ?? props.defaultValue;
  if (value !== undefined) input = input.value(String(value));
  return withControlEvents(input, props);
};

/**
 * Text input, optionally wrapped in a Field with label, description and
 * error.
 *
 * ```ts
 * Input(h, { label: "Email", placeholder: "you@example.com" })
 * Input(h, { "aria-label": "Search", onValueChange: (q) => Msg.UpdatedQuery({ q }) })
 * ```
 */
export const Input = <M>(h: Html.H<M>, props: InputProps<M>) => {
  const {
    className,
    size = "base",
    variant: variantProp,
    label,
    labelTooltip,
    description,
    error,
    passwordManagerIgnore = false,
    style,
  } = props;
  const variant = variantProp ?? (error ? "error" : "default");
  const { id, ...attrs } = passThrough(props);

  let input = baseInput(h, { ...props, id })
    .class(
      cn(
        inputVariants({ size, variant, focusIndicator: true }),
        passwordManagerIgnore && "keeper-ignore",
        className,
      ),
    )
    .attrs({
      ...(passwordManagerIgnore
        ? {
            "data-1p-ignore": "true",
            "data-bwignore": "true",
            "data-form-type": "other",
            "data-lpignore": "true",
          }
        : {}),
      ...attrs,
    });
  if (style) input = input.style(style);

  if (label || error || description) {
    return Field(h, {
      label,
      required: props.required,
      labelTooltip,
      description,
      error: normalizeFieldError(error),
      filled: String(props.value ?? props.defaultValue ?? "") !== "",
      children: input,
    });
  }
  return input;
};
