// TODO: `autoResize` relies on `field-sizing-content`; React also measures
// the textarea and writes an inline height clamped to `minRows`/`maxRows`.
import { Effect, Schema } from "effect";
import { Component, Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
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
import { Field, type FieldError, normalizeFieldError } from "../field/field.ts";
import { inputVariants } from "./input.ts";

/** InputArea props. Mirrors `@cloudflare/kumo`'s `InputAreaProps`. */
export interface InputAreaProps<M>
  extends CommonProps, NativeControlProps, ControlEventProps<M> {
  readonly variant?: "default" | "error" | undefined;
  readonly size?: "xs" | "sm" | "base" | "lg" | undefined;
  readonly label?: Children<M> | undefined;
  readonly labelTooltip?: string | number | undefined;
  readonly description?: Children<M> | undefined;
  readonly error?: string | FieldError<M> | undefined;
  /** Grow with the content. */
  readonly autoResize?: boolean | undefined;
  /** @default 1 */
  readonly minRows?: number | undefined;
  readonly maxRows?: number | undefined;
  readonly rows?: number | undefined;
  readonly cols?: number | undefined;
  readonly wrap?: string | undefined;
}

// React writes the value as the textarea's text too, its default value.
const DefaultValue = Mount.make(
  "kumo/InputAreaDefaultValue",
  { args: { text: Schema.String } },
  (node: unknown, { text }) =>
    Effect.sync(() => {
      (node as HTMLTextAreaElement).defaultValue = text;
    }).pipe(Effect.andThen(Effect.never), Effect.as(Component.noop)),
);

/**
 * Multi-line text input, optionally wrapped in a Field.
 *
 * ```ts
 * InputArea(h, { label: "Notes", autoResize: true })
 * ```
 */
export const InputArea = <M>(h: Html.H<M>, props: InputAreaProps<M>) => {
  const {
    className,
    size = "base",
    variant: variantProp,
    label,
    labelTooltip,
    description,
    error,
    autoResize = false,
    minRows = 1,
    rows,
    style,
  } = props;
  const variant = variantProp ?? (error ? "error" : "default");
  const rowsValue = autoResize ? minRows : rows;

  let textarea = h.textarea
    .class(
      cn(
        inputVariants({ size, variant, focusIndicator: true }),
        "h-auto py-2",
        autoResize &&
          "field-sizing-content w-full resize-none scroll-pb-2 [scrollbar-width:thin] [scrollbar-color:var(--color-kumo-line)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar]:bg-transparent [&::-webkit-scrollbar-corner]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-kumo-line [&::-webkit-scrollbar-track]:my-2",
        className,
      ),
    )
    .attrs({
      ...nativeControlAttrs(props),
      rows: rowsValue === undefined ? undefined : String(rowsValue),
      cols: props.cols === undefined ? undefined : String(props.cols),
      wrap: props.wrap,
      ...passThrough(props),
    })
    .disabled(Boolean(props.disabled));
  const value = props.value ?? props.defaultValue;
  if (value !== undefined)
    textarea = textarea
      .value(String(value))
      .onMount(DefaultValue({ text: String(value) }));
  if (style) textarea = textarea.style(style);
  textarea = withControlEvents(textarea, props);

  if (label || error || description) {
    return Field(h, {
      label,
      required: props.required,
      labelTooltip,
      description,
      error: normalizeFieldError(error),
      // Never filled: Kumo's FieldBase.Control gets no value, and the
      // textarea's own onChange replaces the one that would track it.
      children: textarea,
    });
  }
  return textarea;
};

/** Alias for InputArea. */
export const Textarea = InputArea;
