// Field is a view function, not kit `Field`: Kumo styles none of Base UI's
// field state attributes, and the server markup has no aria-labelledby or
// aria-describedby on the control (Base UI adds them after mount), so plain
// markup matches. The control's id comes from the first form control among
// the children (Base UI's `Field.Control` registration); Field gives it one
// when it has none, and points the label's `for` at it.
//
// TODO: errors whose `match` is a ValidityState key render nothing, like
// Base UI on the server; they don't yet appear after native validation.
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import type { Children } from "../../utils/props.ts";
import { labelContent } from "../label/label.ts";

export type FieldErrorMatch =
  | boolean
  | "badInput"
  | "customError"
  | "patternMismatch"
  | "rangeOverflow"
  | "rangeUnderflow"
  | "stepMismatch"
  | "tooLong"
  | "tooShort"
  | "typeMismatch"
  | "valid"
  | "valueMissing";

export interface FieldError<M> {
  readonly message: Children<M>;
  readonly match: FieldErrorMatch;
}

/** Normalizes a string or `{ message, match }` error into `{ message, match }`. */
export function normalizeFieldError<M>(
  error: string | FieldError<M> | undefined,
): FieldError<M> | undefined {
  if (!error) return undefined;
  if (typeof error === "string") return { message: error, match: true };
  return error;
}

/** Field variant definitions (currently empty, reserved for future additions). */
export const KUMO_FIELD_VARIANTS = {} as const;

export const KUMO_FIELD_DEFAULT_VARIANTS = {} as const;

export interface KumoFieldVariantsProps {
  /** Places the control (checkbox/switch) before the label. */
  readonly controlFirst?: boolean | undefined;
}

export function fieldVariants({ controlFirst = false }: KumoFieldVariantsProps = {}) {
  return cn(
    "grid gap-2",
    "has-[input[type=checkbox]]:grid-cols-[auto_1fr] has-[input[type=checkbox]]:items-center",
    "has-[[role=switch]]:grid-cols-[auto_1fr] has-[[role=switch]]:items-center",
    controlFirst && [
      "has-[input[type=checkbox]]:flex has-[input[type=checkbox]]:flex-row-reverse has-[input[type=checkbox]]:flex-wrap has-[input[type=checkbox]]:items-center has-[input[type=checkbox]]:justify-end",
      "has-[[role=switch]]:flex has-[[role=switch]]:flex-row-reverse has-[[role=switch]]:flex-wrap has-[[role=switch]]:items-center has-[[role=switch]]:justify-end",
      "[&>label]:max-w-fit [&>label]:flex-1",
    ],
  );
}

/** Field props. Mirrors `@cloudflare/kumo`'s `FieldProps`. */
export interface FieldProps<M> extends KumoFieldVariantsProps {
  readonly children?: Children<M> | undefined;
  readonly label?: Children<M> | undefined;
  /** When explicitly `false`, shows "(optional)" after the label. */
  readonly required?: boolean | undefined;
  readonly labelTooltip?: string | number | undefined;
  readonly error?: FieldError<M> | undefined;
  /** Helper text below the control (hidden when `error` is present). */
  readonly description?: Children<M> | undefined;
  /** Skips the `<label>` when the child labels itself. */
  readonly hideLabel?: boolean | undefined;
  /**
   * The control's id, when it isn't among `children` (a control inside a
   * child component). By default Field finds it among `children`.
   */
  readonly controlId?: string | undefined;
}

const rendersNothing = (node: unknown) => node == null || typeof node === "boolean" || node === "";

interface Builder {
  readonly tag?: string;
  readonly elementAttrs?: Record<string, unknown>;
  readonly content?: unknown;
  attr(name: string, value: string | undefined): Builder;
}

const isBuilder = (value: unknown): value is Builder =>
  typeof value === "object" && value !== null && typeof (value as Builder).attr === "function" && "tag" in value;

const controlRoles = new Set(["switch", "checkbox", "combobox", "slider", "radiogroup"]);

const isControl = (b: Builder) => {
  const attrs = b.elementAttrs ?? {};
  if (attrs["aria-hidden"] === "true") return false;
  if (typeof attrs.role === "string" && controlRoles.has(attrs.role)) return true;
  return b.tag === "input" || b.tag === "textarea" || b.tag === "select";
};

/**
 * Finds the field's control among `children` (depth-first through builders
 * and arrays) and returns its id, giving it `fallbackId` when it has none.
 */
export const registerFieldControl = (
  children: unknown,
  fallbackId: string,
): { readonly children: unknown; readonly controlId: string | undefined } => {
  let controlId: string | undefined;
  const visit = (node: unknown): unknown => {
    if (controlId !== undefined) return node;
    if (Array.isArray(node)) return node.map(visit);
    if (!isBuilder(node)) return node;
    if (isControl(node)) {
      const existing = node.elementAttrs?.id;
      if (typeof existing === "string") {
        controlId = existing;
        return node;
      }
      controlId = fallbackId;
      return node.attr("id", fallbackId);
    }
    return node;
  };
  return { children: visit(children), controlId };
};

/**
 * Wraps a form control with a label, description and error message.
 *
 * ```ts
 * Field(h, { label: "Email", children: Input(h, { placeholder: "you@example.com" }) })
 * ```
 */
export const Field = <M>(h: Html.H<M>, props: FieldProps<M>) => {
  const {
    label,
    required,
    labelTooltip,
    error,
    description,
    controlFirst = false,
    hideLabel = false,
  } = props;
  const showOptional = required === false;
  const hasLabelContent = !rendersNothing(label) || showOptional || !rendersNothing(labelTooltip);
  const hint = typeof label === "string" || typeof label === "number" ? label : undefined;
  const labelId = autoId(h, "field-label", hint);
  const registered =
    props.controlId !== undefined
      ? { children: props.children, controlId: props.controlId }
      : registerFieldControl(props.children, autoId(h, "field-control", hint));
  const showError = error !== undefined && error.match === true;

  return h.div.class(fieldVariants({ controlFirst })).children(
    !hideLabel && hasLabelContent
      ? h.label
          .class("m-0 text-base font-medium text-kumo-default select-none")
          .attrs({ id: labelId, for: registered.controlId })
          .children(
            h.span
              .class("inline-flex items-center gap-1")
              .children(...labelContent(h, { showOptional, tooltip: labelTooltip, children: label })),
          )
      : null,
    registered.children as any,
    error
      ? showError
        ? h.div
            .class(cn("text-sm leading-snug text-kumo-danger", "col-span-full basis-full"))
            .id(autoId(h, "field-error", hint))
            .children(error.message as any)
        : null
      : !rendersNothing(description)
        ? h.p
            .class(cn("text-sm leading-snug text-kumo-subtle", "col-span-full basis-full"))
            .id(autoId(h, "field-description", hint))
            .children(description as any)
        : null,
  );
};
