import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** Native form-control attributes, with React's prop names. */
export interface NativeControlProps {
  readonly name?: string | undefined;
  readonly value?: string | number | undefined;
  readonly defaultValue?: string | number | undefined;
  readonly placeholder?: string | undefined;
  readonly type?: string | undefined;
  readonly required?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly autoFocus?: boolean | undefined;
  readonly autoComplete?: string | undefined;
  readonly inputMode?: string | undefined;
  readonly pattern?: string | undefined;
  readonly min?: string | number | undefined;
  readonly max?: string | number | undefined;
  readonly step?: string | number | undefined;
  readonly minLength?: number | undefined;
  readonly maxLength?: number | undefined;
  readonly form?: string | undefined;
  readonly list?: string | undefined;
  readonly spellCheck?: boolean | undefined;
  readonly title?: string | undefined;
  readonly role?: string | undefined;
}

/** Event props shared by Kumo's text controls. */
export interface ControlEventProps<M> {
  /** Message sent with the new value on every edit (Base UI's `onValueChange`). */
  readonly onValueChange?: ((value: string) => M) | undefined;
  readonly onChange?: View.Handler<M, Html.InputPayload> | undefined;
  readonly onInput?: View.Handler<M, Html.InputPayload> | undefined;
  readonly onFocus?: View.Handler<M, Html.FocusPayload> | undefined;
  readonly onBlur?: View.Handler<M, Html.BlurPayload> | undefined;
  readonly onKeyDown?: View.Handler<M, Html.KeyPayload> | undefined;
}

const boolAttr = (value: boolean | undefined) => (value ? "" : undefined);
const str = (value: string | number | undefined) =>
  value === undefined ? undefined : String(value);

/** `props`' native attributes, as HTML attributes (`value` excluded). */
export const nativeControlAttrs = (
  props: NativeControlProps,
): Record<string, string | undefined> => ({
  name: props.name,
  placeholder: props.placeholder,
  type: props.type,
  required: boolAttr(props.required),
  readonly: boolAttr(props.readOnly),
  autofocus: boolAttr(props.autoFocus),
  autocomplete: props.autoComplete,
  inputmode: props.inputMode,
  pattern: props.pattern,
  min: str(props.min),
  max: str(props.max),
  step: str(props.step),
  minlength: str(props.minLength),
  maxlength: str(props.maxLength),
  form: props.form,
  list: props.list,
  spellcheck:
    props.spellCheck === undefined ? undefined : String(props.spellCheck),
  title: props.title,
  role: props.role,
});

interface EventTarget<M, B> {
  on(event: string, handler: unknown): B;
}

/** Wires `ControlEventProps` onto an input or textarea builder. */
export const withControlEvents = <M, B extends EventTarget<M, B>>(
  builder: B,
  props: ControlEventProps<M>,
): B => {
  let b = builder;
  const { onValueChange, onChange, onInput } = props;
  if (onValueChange || onChange || onInput) {
    b = b.on("input", (payload: Html.InputPayload) => {
      if (onValueChange) return onValueChange(payload.value);
      const handler = (onChange ?? onInput)!;
      return typeof handler === "function"
        ? (handler as (p: Html.InputPayload) => M)(payload)
        : handler;
    });
  }
  if (props.onFocus !== undefined) b = b.on("focus", props.onFocus);
  if (props.onBlur !== undefined) b = b.on("blur", props.onBlur);
  if (props.onKeyDown !== undefined) b = b.on("keydown", props.onKeyDown);
  return b;
};
