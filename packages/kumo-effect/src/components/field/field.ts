// Field is a view function, not kit `Field`: Kumo styles none of Base UI's
// field state attributes, so plain markup matches. The control is the first
// form control among the children (Base UI's `Field.Control` registration):
// Field gives it an id when it has none, points the label's `for` at it, and
// adds the aria-labelledby and aria-describedby Base UI sets after mount. A
// control drawn by a child component gets them through `children` as a
// function of `FieldControlAria`, with `controlId`.
//
// TODO: errors whose `match` is a ValidityState key render nothing, like
// Base UI on the server; they don't yet appear after native validation.
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import type { Children } from "../../utils/props.ts";
import { restartScopedKeys, scopedHint } from "../../utils/scoped-key.ts";
import { labelContent } from "../label/label.ts";
import { fragment } from "../../utils/overlay.ts";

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

export function fieldVariants({
  controlFirst = false,
}: KumoFieldVariantsProps = {}) {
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
  readonly children?:
    | Children<M>
    | ((aria: FieldControlAria) => Children<M>)
    | undefined;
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
  /** Base UI's filled state (a value, or a checked switch), set after mount. */
  readonly filled?: boolean | undefined;
}

/** What Field adds to its control after mount, in Base UI. */
export interface FieldControlAria {
  readonly "aria-labelledby"?: string | undefined;
  readonly "aria-describedby"?: string | undefined;
  readonly "data-filled"?: string | undefined;
}

const rendersNothing = (node: unknown) =>
  node == null || typeof node === "boolean" || node === "";

interface Builder {
  readonly tag?: string;
  readonly elementAttrs?: Record<string, unknown>;
  readonly content?: unknown;
  attr(name: string, value: string | undefined): Builder;
}

const isBuilder = (value: unknown): value is Builder =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Builder).attr === "function" &&
  "tag" in value;

const isStatefulChild = (
  value: unknown,
): value is { readonly view: (parts: unknown) => unknown } =>
  typeof value === "object" &&
  value !== null &&
  (value as { _tag?: unknown })._tag === "Child" &&
  typeof (value as { view?: unknown }).view === "function";

const controlRoles = new Set([
  "switch",
  "checkbox",
  "combobox",
  "slider",
  "radiogroup",
]);

const isControl = (b: Builder) => {
  const attrs = b.elementAttrs ?? {};
  if (attrs["aria-hidden"] === "true") return false;
  if (typeof attrs.role === "string" && controlRoles.has(attrs.role))
    return true;
  return b.tag === "input" || b.tag === "textarea" || b.tag === "select";
};

let drawingFieldControl = false;
/** True while a Field draws a stateful child control's view (Base UI's `useFieldRootContext`). */
export const isDrawingFieldControl = () => drawingFieldControl;

/**
 * Draws a stateful child control (an uncontrolled Switch) as the field's
 * control, so its hidden input is the control's sibling, as in Base UI.
 */
const drawAsFieldControl = <M>(h: Html.H<M>, node: unknown): unknown => {
  if (Array.isArray(node))
    return node.map((item) => drawAsFieldControl(h, item));
  if (!isStatefulChild(node)) return node;
  const { view } = node;
  return {
    ...node,
    view: restartScopedKeys(h, (parts: unknown) => {
      const previous = drawingFieldControl;
      drawingFieldControl = true;
      try {
        const drawn = view(parts);
        return Array.isArray(drawn) ? fragment(h, ...drawn) : drawn;
      } finally {
        drawingFieldControl = previous;
      }
    }),
  };
};

/**
 * Finds the field's control among `children` (depth-first through builders
 * and arrays) and returns its id, giving it `fallbackId` when it has none.
 */
export const registerFieldControl = <M>(
  h: Html.H<M>,
  children: unknown,
  fallbackId: string,
  aria: FieldControlAria = {},
): { readonly children: unknown; readonly controlId: string | undefined } => {
  let controlId: string | undefined;
  let found = false;
  const visit = (node: unknown, inChild = false): unknown => {
    if (found || (!inChild && controlId !== undefined)) return node;
    if (Array.isArray(node)) return node.map((item) => visit(item, inChild));
    // A stateful control (an uncontrolled Switch) draws in its own view, after
    // the label: it takes the field's id, as Base UI's Field.Control does.
    if (isStatefulChild(node)) {
      if (controlId !== undefined) return node;
      controlId = fallbackId;
      const { view } = node;
      return {
        ...node,
        view: restartScopedKeys(h, (parts: unknown) => {
          found = false;
          const previous = drawingFieldControl;
          drawingFieldControl = true;
          try {
            const drawn = visit(view(parts), true);
            // A view draws one root; Base UI's control and hidden input are siblings.
            return Array.isArray(drawn) ? fragment(h, ...drawn) : drawn;
          } finally {
            drawingFieldControl = previous;
          }
        }),
      };
    }
    if (!isBuilder(node)) return node;
    if (isControl(node)) {
      found = true;
      const existing = node.elementAttrs?.id;
      if (!inChild)
        controlId = typeof existing === "string" ? existing : fallbackId;
      let control =
        typeof existing === "string" && !inChild
          ? node
          : node.attr("id", fallbackId);
      for (const [name, value] of Object.entries(aria)) {
        if (value !== undefined && node.elementAttrs?.[name] === undefined)
          control = control.attr(name, value);
      }
      return control;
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
  const hasLabelContent =
    !rendersNothing(label) || showOptional || !rendersNothing(labelTooltip);
  // A caller that owns the control id (Switch, Select…) already made it
  // unique, and may draw the field from a render closure, where `scopedHint`
  // would count from 1 again.
  const hint =
    props.controlId ??
    scopedHint(
      h,
      "field",
      typeof label === "string" || typeof label === "number"
        ? label
        : undefined,
    );
  const labelId = autoId(h, "field-label", hint);
  const showError = error !== undefined && error.match === true;
  const showLabel = !hideLabel && hasLabelContent;
  const showDescription = !error && !rendersNothing(description);
  const errorId = autoId(h, "field-error", hint);
  const descriptionId = autoId(h, "field-description", hint);
  const filled = props.filled ? "" : undefined;
  const aria: FieldControlAria = {
    "aria-labelledby": showLabel ? labelId : undefined,
    "aria-describedby": showError
      ? errorId
      : showDescription
        ? descriptionId
        : undefined,
    "data-filled": filled,
  };
  const children =
    typeof props.children === "function"
      ? props.children(aria)
      : props.children;
  const registered =
    props.controlId !== undefined
      ? {
          children: drawAsFieldControl(h, children),
          controlId: props.controlId,
        }
      : registerFieldControl(
          h,
          children,
          autoId(h, "field-control", hint),
          aria,
        );

  return h.div
    .class(fieldVariants({ controlFirst }))
    .attr("data-filled", filled)
    .children(
      showLabel
        ? h.label
            .class("m-0 text-base font-medium text-kumo-default select-none")
            .attrs({
              id: labelId,
              for: registered.controlId,
              "data-filled": filled,
            })
            .children(
              h.span.class("inline-flex items-center gap-1").children(
                ...labelContent(
                  h,
                  {
                    showOptional,
                    tooltip: labelTooltip,
                    children: label,
                  },
                  autoId(h, "field-tooltip-trigger", hint),
                ),
              ),
            )
        : null,
      registered.children as any,
      error
        ? showError
          ? h.div
              .class(
                cn(
                  "text-sm leading-snug text-kumo-danger",
                  "col-span-full basis-full",
                ),
              )
              .id(errorId)
              .attr("data-filled", filled)
              .children(error.message as any)
          : null
        : showDescription
          ? h.p
              .class(
                cn(
                  "text-sm leading-snug text-kumo-subtle",
                  "col-span-full basis-full",
                ),
              )
              .id(descriptionId)
              .attr("data-filled", filled)
              .children(description as any)
          : null,
    );
};
