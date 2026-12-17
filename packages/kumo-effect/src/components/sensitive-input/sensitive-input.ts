// SensitiveInput keeps its mode (masked, revealed, empty), its uncontrolled
// value and the copy feedback in a keyed `KumoSensitiveInput` instance; the
// view function around it adds the Field. The click-position check React
// does on the masked container is left out: clicks only reach it from inside.
import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { EyeIcon } from "../../icons/phosphor/Eye.ts";
import { EyeSlashIcon } from "../../icons/phosphor/EyeSlash.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { hintKey, scopedHint } from "../../utils/scoped-key.ts";
import {
  type Children,
  passThrough,
  type PassThroughAttributes,
} from "../../utils/props.ts";
import {
  Field,
  type FieldControlAria,
  type FieldError,
  normalizeFieldError,
} from "../field/field.ts";
import {
  inputVariants,
  KUMO_INPUT_VARIANTS,
  type KumoInputSize,
  type KumoInputVariant,
} from "../input/input.ts";

export const KUMO_SENSITIVE_INPUT_VARIANTS = KUMO_INPUT_VARIANTS;

export const KUMO_SENSITIVE_INPUT_DEFAULT_VARIANTS = {
  size: "base",
  variant: "default",
} as const;

const Mode = Schema.Literals(["masked", "revealed", "empty"]);

const Message = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  BlurredInput: {},
  LeftContainer: {},
  ClickedContainer: {},
  PressedContainerKey: { key: Schema.String },
  PressedInputKey: { key: Schema.String },
  ClickedToggle: {},
  ClickedCopy: {},
  SucceededCopy: { attempt: Schema.Number },
  FailedCopy: {},
  ExpiredCopied: { attempt: Schema.Number },
  Ignored: {},
});
const Events = UiSchema.TaggedEnum({
  ValueChanged: { value: Schema.String },
  Copied: {},
});

const CopyText = Command.make(
  "KumoSensitiveInput.copy",
  { args: { text: Schema.String, attempt: Schema.Number } },
  ({ text, attempt }) =>
    Effect.tryPromise(async () => {
      try {
        if (
          typeof navigator !== "undefined" &&
          typeof navigator.clipboard?.writeText === "function"
        ) {
          await navigator.clipboard.writeText(text);
          return;
        }
      } catch {
        // Fall through to manual fallback.
      }
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      const selection = document.getSelection();
      const previousRange = selection?.rangeCount
        ? selection.getRangeAt(0)
        : null;
      textarea.select();
      try {
        if (!document.execCommand("copy")) {
          throw new Error("Copy command was not accepted");
        }
      } finally {
        document.body.removeChild(textarea);
        if (previousRange) {
          selection?.removeAllRanges();
          selection?.addRange(previousRange);
        }
      }
    }).pipe(
      Effect.match({
        onSuccess: () => Message.SucceededCopy({ attempt }),
        onFailure: () => Message.FailedCopy(),
      }),
    ),
);

const ExpireCopied = Command.make(
  "KumoSensitiveInput.expireCopied",
  { args: { attempt: Schema.Number } },
  ({ attempt }) =>
    Effect.sleep("2 seconds").pipe(
      Effect.as(Message.ExpiredCopied({ attempt })),
    ),
);

// React masks on the input's blur unless focus went to a button inside the
// container. Focus lands after focusout, so the check waits a task.
const CheckFocus = Command.make(
  "KumoSensitiveInput.checkFocus",
  { args: { inputId: Schema.String } },
  ({ inputId }) =>
    Effect.sleep(0).pipe(
      Effect.map(() => {
        const container = document.getElementById(inputId)?.parentElement;
        return container && container.contains(document.activeElement)
          ? Message.Ignored()
          : Message.LeftContainer();
      }),
    ),
);

const InputRef = Html.ref("KumoSensitiveInput.input", "input");
const ContainerRef = Html.ref("KumoSensitiveInput.container", "div");
const silent = () => Component.noop;

const SensitiveProps = Schema.Struct({
  controlled: Schema.Boolean,
  value: Schema.String,
  size: Schema.Literals(["xs", "sm", "base", "lg"]),
  variant: Schema.Literals(["default", "error"]),
  disabled: Schema.Boolean,
  readOnly: Schema.Boolean,
  required: Schema.Boolean,
  inputId: Schema.String,
  autoComplete: Schema.String,
  className: Schema.optional(Schema.String),
  ariaLabel: Schema.String,
  attrs: Schema.Record(Schema.String, Schema.String),
});

const KumoSensitiveInput = Html.component({
  name: "KumoSensitiveInput",
  props: SensitiveProps,
  model: Schema.Struct({
    value: Schema.String,
    mode: Mode,
    copied: Schema.Boolean,
    attempt: Schema.Number,
  }),
  message: Message,
  events: Events,
}).make({
  init: ($) => ({
    value: $.props.value,
    mode: $.props.value.length > 0 ? "masked" : "empty",
    copied: false,
    attempt: 0,
  }),
  update: ($, message) => {
    const value = $.props.controlled ? $.props.value : $.model.value;
    const hasValue = value.length > 0;
    const mode =
      !hasValue && $.model.mode === "masked" ? "empty" : $.model.mode;
    const reveal = () => {
      const step = $.evolve({ mode: "revealed" });
      return $.props.readOnly
        ? step
        : step.run(HtmlCommand.focus(InputRef, silent));
    };
    return Message.match(message, {
      UpdatedValue: ({ value: next }) =>
        $.evolve({
          value: $.props.controlled ? $.model.value : next,
          mode: mode === "empty" && next.length > 0 ? "revealed" : mode,
        }).emit(Events.ValueChanged({ value: next })),
      BlurredInput: () =>
        $.set($.model).run(CheckFocus.make({ inputId: $.props.inputId })),
      LeftContainer: () =>
        hasValue ? $.evolve({ mode: "masked" }) : $.set($.model),
      ClickedContainer: () =>
        !$.props.disabled && mode === "masked" && hasValue
          ? reveal()
          : $.set($.model),
      PressedContainerKey: () =>
        !$.props.disabled && mode === "masked" && hasValue
          ? reveal()
          : $.set($.model),
      PressedInputKey: ({ key }) =>
        mode === "revealed" && key === "Escape"
          ? $.evolve({ mode: "masked" }).run(
              HtmlCommand.focus(ContainerRef, silent),
            )
          : $.set($.model),
      ClickedToggle: () =>
        mode === "revealed"
          ? $.evolve({ mode: "masked" })
          : mode === "empty" && hasValue
            ? $.evolve({ mode: "revealed" })
            : $.set($.model),
      ClickedCopy: () => {
        const attempt = $.model.attempt + 1;
        return $.evolve({ attempt }).run(
          CopyText.make({ text: value, attempt }),
        );
      },
      SucceededCopy: ({ attempt }) =>
        attempt === $.model.attempt
          ? $.evolve({ copied: true })
              .emit(Events.Copied())
              .run(ExpireCopied.make({ attempt }))
          : $.set($.model),
      FailedCopy: () => $.evolve({ copied: false }),
      ExpiredCopied: ({ attempt }) =>
        attempt === $.model.attempt
          ? $.evolve({ copied: false })
          : $.set($.model),
      Ignored: () => $.set($.model),
    });
  },
  view: (h, model) => {
    const p = h.props;
    const { size, disabled } = p;
    const value = p.controlled ? p.value : model.value;
    const hasValue = value.length > 0;
    const mode = !hasValue && model.mode === "masked" ? "empty" : model.mode;
    const isMaskedWithValue = mode === "masked" && hasValue;
    const showEyeButton =
      !disabled && (mode === "revealed" || (mode === "empty" && hasValue));
    const iconSize = size === "xs" || size === "sm" ? "size-3" : "size-4";
    const liveRegionId = h.id("live-region");
    const maskedInstructionId = h.id("masked-instruction");

    const containerClassName = cn(
      inputVariants({ size, variant: p.variant, parentFocusIndicator: true }),
      "group/container relative flex w-full items-center",
      "focus-within:outline-2 focus-within:outline-kumo-focus",
      isMaskedWithValue && !disabled && "cursor-pointer",
      disabled && "cursor-not-allowed",
      p.className,
    );

    const input = h.input
      .ref(InputRef)
      .attrs({
        id: p.inputId,
        type: mode === "revealed" ? "text" : "password",
        readonly: p.readOnly || isMaskedWithValue ? "" : undefined,
        required: p.required ? "" : undefined,
        autocomplete: p.autoComplete,
        tabindex: isMaskedWithValue ? "-1" : "0",
        "aria-hidden": String(isMaskedWithValue),
        "data-disabled": disabled ? "" : undefined,
        ...p.attrs,
      } as Record<string, string | undefined>)
      .class(
        cn(
          "kumo-input-placeholder w-full border-0 bg-transparent p-0 text-kumo-default ring-0 outline-none disabled:cursor-not-allowed disabled:text-kumo-subtle",
          size === "xs" && "pr-5",
          size === "sm" && "pr-6",
          size === "base" && "pr-8",
          size === "lg" && "pr-10",
          isMaskedWithValue && "pointer-events-none text-transparent",
        ),
      )
      .value(value)
      .disabled(disabled)
      .on("input", ({ value: next }) => Message.UpdatedValue({ value: next }))
      .on("keydown", ({ key }) =>
        key === "Escape" ? Message.PressedInputKey({ key }) : undefined,
      )
      .on("focusout", () => Message.BlurredInput());

    const mask = h.span
      .attr("aria-hidden", "true")
      .class(
        cn(
          "pointer-events-none absolute inset-y-0 left-0 flex items-center overflow-hidden select-none",
          size === "xs" && "right-5",
          size === "sm" && "right-6",
          size === "base" && "right-8",
          size === "lg" && "right-10",
          size === "xs" && "px-1.5",
          size === "sm" && "px-2",
          size === "base" && "px-3",
          size === "lg" && "px-4",
          !isMaskedWithValue && "invisible",
          isMaskedWithValue && "pointer-events-auto",
          "text-kumo-default",
          "group/mask",
        ),
      )
      .children(
        h.span
          .class("relative")
          .children(
            h.span
              .attr(
                "class",
                cn(
                  isMaskedWithValue &&
                    !disabled &&
                    "group-focus-within/container:invisible group-hover/mask:invisible",
                ),
              )
              .children("••••••••"),
            isMaskedWithValue && !disabled
              ? h.span
                  .class(
                    "invisible absolute top-0 left-0 whitespace-nowrap text-kumo-subtle group-focus-within/container:visible group-hover/mask:visible",
                  )
                  .children("Click to reveal")
              : null,
          ),
      );

    const eye = h.button
      .attrs({
        type: "button",
        "data-kumo-component": "SensitiveInput",
        "data-kumo-part": "toggle-visibility",
        "aria-label": mode === "revealed" ? "Hide value" : "Reveal value",
        tabindex: showEyeButton ? "0" : "-1",
      })
      .class(
        cn(
          "absolute top-1/2 right-0 -translate-y-1/2 cursor-pointer text-kumo-subtle hover:text-kumo-default focus:text-kumo-default focus:ring-kumo-focus/50 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-kumo-brand",
          "m-0 inline-flex h-auto min-h-0 items-center justify-center border-none bg-transparent p-0 shadow-none",
          size === "xs" && "right-1.5",
          size === "sm" && "right-2",
          size === "base" && "right-3",
          size === "lg" && "right-4",
          iconSize,
          !showEyeButton && "pointer-events-none opacity-0",
        ),
      )
      .on("click", Message.ClickedToggle())
      .on("keydown", () => Message.Ignored())
      .children(
        Icon(h, mode === "revealed" ? EyeSlashIcon : EyeIcon, {
          className: "size-full",
        }),
      );

    const copy =
      hasValue && !disabled
        ? h.button
            .attrs({
              type: "button",
              "data-kumo-component": "SensitiveInput",
              "data-kumo-part": "copy",
              "aria-label": model.copied ? "Copied" : "Copy to clipboard",
            })
            .class(
              cn(
                "absolute -top-px right-2 -translate-y-full cursor-pointer rounded-t-md bg-kumo-brand px-2 py-0.5 text-xs text-white opacity-0 transition-opacity group-focus-within/container:opacity-100 group-hover/container:opacity-100 hover:brightness-120 focus:ring-kumo-focus/50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand",
                "m-0 h-auto min-h-0 border-none shadow-none",
              ),
            )
            .on("click", Message.ClickedCopy())
            .on("keydown", () => Message.Ignored())
            .children(model.copied ? "Copied" : "Copy")
        : null;

    const content = [input, mask, eye, copy] as const;
    // One element in both modes, so focus stays put when the mask lifts.
    const container = h.div
      .ref(ContainerRef)
      .attrs({
        role: isMaskedWithValue ? "button" : undefined,
        "data-kumo-component": isMaskedWithValue ? "SensitiveInput" : undefined,
        "data-kumo-part": isMaskedWithValue ? "masked-container" : undefined,
        tabindex: isMaskedWithValue ? (disabled ? "-1" : "0") : undefined,
        "aria-label": isMaskedWithValue ? `${p.ariaLabel}, masked.` : undefined,
        "aria-describedby": isMaskedWithValue
          ? `${maskedInstructionId} ${liveRegionId}`
          : undefined,
        "aria-disabled": isMaskedWithValue ? String(disabled) : undefined,
      } as Record<string, string | undefined>)
      .class(containerClassName)
      .on("click", () =>
        isMaskedWithValue ? Message.ClickedContainer() : undefined,
      )
      .on(
        "keydown",
        ({ key }) =>
          isMaskedWithValue && (key === "Enter" || key === " ")
            ? Message.PressedContainerKey({ key })
            : undefined,
        { preventDefault: true },
      )
      .children(...content);

    return h.div.children(
      container,
      isMaskedWithValue
        ? h.span
            .id(maskedInstructionId)
            .class("sr-only")
            .children("Click or press Enter to reveal.")
        : null,
      h.span
        .id(liveRegionId)
        .attrs({ class: "sr-only", "aria-live": "polite" })
        .children(
          mode === "masked" && hasValue ? "Value hidden" : null,
          model.copied ? "Copied to clipboard" : null,
        ),
    );
  },
});

const definedOnly = (record: object): Record<string, string> =>
  Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined));

/** SensitiveInput props. Mirrors `@cloudflare/kumo`'s `SensitiveInputProps`. */
export interface SensitiveInputProps<M> extends PassThroughAttributes {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  readonly onCopy?: (() => M | undefined) | undefined;
  readonly size?: KumoInputSize | undefined;
  readonly variant?: KumoInputVariant | undefined;
  readonly label?: Children<M> | undefined;
  readonly labelTooltip?: string | number | undefined;
  readonly description?: Children<M> | undefined;
  readonly error?: string | FieldError<M> | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly required?: boolean | undefined;
  readonly id?: string | undefined;
  /** @default "off" */
  readonly autoComplete?: string | undefined;
  readonly name?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Masked input for secrets, with reveal and copy.
 *
 * ```ts
 * SensitiveInput(h, { label: "API key", defaultValue: token, onCopy: () => Msg.CopiedToken() })
 * ```
 */
export const SensitiveInput = <M>(
  h: Html.H<M>,
  props: SensitiveInputProps<M>,
) => {
  const {
    label,
    labelTooltip,
    description,
    error,
    required,
    variant: variantProp,
    size = "base",
  } = props;
  const { id: _id, ...rest } = passThrough(props);
  const labelHint = typeof label === "string" ? label : undefined;
  const hint = scopedHint(
    h,
    "sensitive-input",
    props.name,
    labelHint,
    rest["aria-label"],
  );
  const inputId = props.id ?? autoId(h, "sensitive-input", hint);
  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries({
    ...rest,
    name: props.name,
    placeholder: props.placeholder,
  })) {
    if (v !== undefined) attrs[k] = v;
  }
  const key = props.key ?? hintKey(hint);
  const control = (aria: FieldControlAria = {}) =>
    (KumoSensitiveInput as any)(h, {
      key,
      props: {
        controlled: props.value !== undefined,
        value: props.value ?? props.defaultValue ?? "",
        size,
        variant: variantProp ?? (error ? "error" : "default"),
        disabled: Boolean(props.disabled),
        readOnly: Boolean(props.readOnly),
        required: Boolean(required),
        inputId,
        autoComplete: props.autoComplete ?? "off",
        ...(props.className !== undefined
          ? { className: props.className }
          : {}),
        ariaLabel: labelHint ?? "Sensitive value",
        attrs: { ...attrs, ...definedOnly(aria) },
      },
      onEmit: {
        ValueChanged: ({ value }: { value: string }) =>
          props.onValueChange?.(value),
        Copied: () => props.onCopy?.(),
      },
    });
  if (label) {
    return Field(h, {
      label,
      required,
      labelTooltip,
      description,
      error: normalizeFieldError(error),
      controlId: inputId,
      filled: (props.value ?? props.defaultValue ?? "") !== "",
      children: control,
    });
  }
  return control();
};
