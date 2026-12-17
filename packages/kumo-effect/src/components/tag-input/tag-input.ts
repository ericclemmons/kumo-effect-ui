// TagInput keeps its tags (when uncontrolled), the draft text and the
// validation message in a keyed `KumoTagInput` instance, which also draws the
// Field, since the message becomes the Field's error. Label, tooltip,
// description and error are strings here, so they fit the instance's props.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { XIcon } from "../../icons/phosphor/X.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { hintKey, scopedHint } from "../../utils/scoped-key.ts";
import { passThrough, type PassThroughAttributes } from "../../utils/props.ts";
import { Button } from "../button/button.ts";
import {
  Field,
  type FieldControlAria,
  type FieldErrorMatch,
} from "../field/field.ts";
import { inputVariants, type KumoInputVariant } from "../input/input.ts";

export const KUMO_TAG_INPUT_VARIANTS = {
  variant: {
    default: { classes: "", description: "Default tag input appearance." },
    error: { classes: "", description: "Error state for validation failures." },
  },
} as const;

export const KUMO_TAG_INPUT_DEFAULT_VARIANTS = {
  variant: "default",
} as const;

export const KUMO_TAG_INPUT_STYLING = {
  baseClasses: "flex flex-wrap items-center",
} as const;

export interface TagInputLabels {
  readonly input?: string | undefined;
  readonly removeValue?: ((value: string) => string) | undefined;
  readonly invalidValue?: ((value: string) => string) | undefined;
  readonly maxValuesReached?: ((maxValues: number) => string) | undefined;
}

const DEFAULT_LABELS: Required<{
  [K in keyof TagInputLabels]: NonNullable<TagInputLabels[K]>;
}> = {
  input: "Add tag",
  removeValue: (value) => `Remove ${value}`,
  invalidValue: (value) => `"${value}" is not valid.`,
  maxValuesReached: (maxValues) => `Limit of ${maxValues} tags reached.`,
};

const resolveLabels = (labels: unknown) => {
  const given = (labels ?? {}) as TagInputLabels;
  return {
    input: given.input ?? DEFAULT_LABELS.input,
    removeValue: given.removeValue ?? DEFAULT_LABELS.removeValue,
    invalidValue: given.invalidValue ?? DEFAULT_LABELS.invalidValue,
    maxValuesReached: given.maxValuesReached ?? DEFAULT_LABELS.maxValuesReached,
  };
};

const splitValues = (value: string) =>
  value
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);

const Tags = Schema.Array(Schema.String);

const Message = UiSchema.TaggedEnum({
  Typed: { value: Schema.String },
  Selected: {
    start: Schema.NullOr(Schema.Number),
    end: Schema.NullOr(Schema.Number),
  },
  PressedKey: { key: Schema.String },
  Pasted: { text: Schema.String },
  Blurred: {},
  Removed: { item: Schema.String },
});
const Events = UiSchema.TaggedEnum({ ValueChanged: { value: Tags } });

const KumoTagInput = Html.component({
  name: "KumoTagInput",
  props: Schema.Struct({
    controlled: Schema.Boolean,
    value: Tags,
    maxValues: Schema.optional(Schema.Number),
    // `validateValue` and `labels` hold functions.
    validateValue: Schema.optional(Schema.Unknown),
    labels: Schema.optional(Schema.Unknown),
    label: Schema.optional(Schema.String),
    labelTooltip: Schema.optional(Schema.String),
    description: Schema.optional(Schema.String),
    error: Schema.optional(
      Schema.Struct({ message: Schema.String, match: Schema.Unknown }),
    ),
    variant: Schema.optional(Schema.Literals(["default", "error"])),
    disabled: Schema.Boolean,
    readOnly: Schema.Boolean,
    required: Schema.Boolean,
    name: Schema.optional(Schema.String),
    form: Schema.optional(Schema.String),
    className: Schema.optional(Schema.String),
    inputId: Schema.String,
    attrs: Schema.Record(Schema.String, Schema.String),
  }),
  model: Schema.Struct({
    value: Tags,
    draft: Schema.String,
    message: Schema.optional(Schema.String),
    start: Schema.NullOr(Schema.Number),
    end: Schema.NullOr(Schema.Number),
  }),
  message: Message,
  events: Events,
}).make({
  init: ($) => ({ value: $.props.value, draft: "", start: null, end: null }),
  update: ($, message) => {
    const p = $.props;
    const labels = resolveLabels(p.labels);
    const validateValue = p.validateValue as
      | ((value: string, accepted: Array<string>) => boolean)
      | undefined;
    const values = p.controlled ? p.value : $.model.value;
    const setValues = (
      next: ReadonlyArray<string>,
      patch: { draft?: string; message?: string | undefined } = {},
    ) =>
      $.set({
        ...$.model,
        ...patch,
        value: p.controlled ? $.model.value : next,
      }).emit(Events.ValueChanged({ value: next }));
    // React's `commit`: adds each entry until one is over the limit or
    // invalid, which stays in the draft with a message.
    const commit = (raw: string) => {
      const entries = splitValues(raw);
      const next = [...values];
      for (let index = 0; index < entries.length; index += 1) {
        const entry = entries[index]!;
        if (next.includes(entry)) continue;
        if (p.maxValues !== undefined && next.length >= p.maxValues) {
          return setValues(next, {
            draft: entries.slice(index).join(", "),
            message: labels.maxValuesReached(p.maxValues),
          });
        }
        if (validateValue && !validateValue(entry, next)) {
          return setValues(next, {
            draft: entries.slice(index).join(", "),
            message: labels.invalidValue(entry),
          });
        }
        next.push(entry);
      }
      return setValues(next, { draft: "", message: undefined });
    };
    return Message.match(message, {
      Typed: ({ value }) =>
        $.set({ ...$.model, draft: value, message: undefined }),
      Selected: ({ start, end }) => $.evolve({ start, end }),
      PressedKey: ({ key }) => {
        if (p.readOnly) return $.set($.model);
        if (!$.model.draft && key === "Backspace")
          return setValues(values.slice(0, -1));
        return commit($.model.draft);
      },
      Pasted: ({ text }) => {
        const { draft } = $.model;
        const start = $.model.start ?? draft.length;
        const end = $.model.end ?? start;
        return commit(draft.slice(0, start) + text + draft.slice(end));
      },
      Blurred: () => (p.readOnly ? $.set($.model) : commit($.model.draft)),
      Removed: ({ item }) =>
        setValues(values.filter((value) => value !== item)),
    });
  },
  view: (h, model) => {
    const p = h.props;
    const labels = resolveLabels(p.labels);
    const values = p.controlled ? p.value : model.value;
    const fieldError =
      p.error ??
      (model.message !== undefined
        ? { message: model.message, match: true }
        : undefined);
    const inputVariant = p.variant ?? (fieldError ? "error" : "default");
    const hasField = Boolean(p.label || p.description || fieldError);
    const chipClassName = cn(
      "flex w-fit max-w-full shrink-0 items-center gap-2.5 rounded-sm bg-kumo-overlay ring-1 ring-kumo-hairline",
      "h-6 py-0 pr-[3px] pl-2 text-sm",
    );
    const draft = model.draft;
    const drawControl = (aria: FieldControlAria = {}) => {
      const input = h.input
        .attrs({
          ...aria,
          "aria-invalid": String(Boolean(fieldError)),
          "aria-label": p.attrs["aria-label"] ?? p.label ?? labels.input,
          ...p.attrs,
          id: p.inputId,
          readonly: p.readOnly ? "" : undefined,
          form: p.form,
          required: p.required && values.length === 0 ? "" : undefined,
        } as Record<string, string | undefined>)
        .class(
          cn(
            "min-w-32 flex-1 border-0 bg-transparent outline-none",
            "px-1 py-0.5",
          ),
        )
        .disabled(p.disabled)
        .value(draft)
        .on("input", ({ value }) => Message.Typed({ value }))
        .on("selectionchange", ({ selectionStart, selectionEnd }) =>
          Message.Selected({ start: selectionStart, end: selectionEnd }),
        )
        .on(
          "keydown",
          ({ key, composing }) => {
            if (p.readOnly || composing) return undefined;
            if (!draft && key === "Backspace")
              return Message.PressedKey({ key });
            if (!draft || !["Enter", ",", "Tab"].includes(key))
              return undefined;
            // A Tab that can't add its entry keeps focus here, like React.
            return Message.PressedKey({ key });
          },
          { preventDefault: true },
        )
        .on(
          "paste",
          ({ text }) =>
            p.readOnly || !/[\n,]/.test(text)
              ? undefined
              : Message.Pasted({ text }),
          {
            preventDefault: true,
          },
        )
        .on("blur", () => Message.Blurred());

      const control = h.div
        .class(
          cn(
            inputVariants({
              variant: inputVariant,
              parentFocusIndicator: true,
            }),
            "flex h-auto min-h-9 flex-wrap items-center gap-x-2 gap-y-1.5 px-2 py-1.5",
            p.className,
          ),
        )
        .children(
          ...values.map((item) =>
            h.span.class(cn(chipClassName, "text-kumo-default")).children(
              h.span.class("truncate").children(item),
              // `Button` without a `title` is always the builder.
              (
                Button(h, {
                  "aria-label": labels.removeValue(item),
                  icon: (hh) => Icon(hh, XIcon, { size: 10 }),
                  shape: "square",
                  size: "xs",
                  variant: "ghost",
                  disabled: p.disabled || p.readOnly,
                  onClick: () => Message.Removed({ item }),
                }) as typeof h.button
              ).on("mousedown", () => undefined, { preventDefault: "always" }),
              p.name
                ? h.input
                    .attrs({ type: "hidden", name: p.name, form: p.form })
                    .disabled(p.disabled)
                    .value(item)
                : null,
            ),
          ),
          input,
        );
      return control;
    };

    if (!hasField) return drawControl();
    return Field(h, {
      label: p.label,
      labelTooltip: p.labelTooltip,
      description: p.description,
      error: fieldError && {
        message: fieldError.message,
        match: fieldError.match as FieldErrorMatch,
      },
      filled: draft !== "",
      controlId: p.inputId,
      children: drawControl,
    });
  },
});

/** TagInput props. Mirrors `@cloudflare/kumo`'s `TagInputProps`. */
export interface TagInputProps<M> extends PassThroughAttributes {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly value?: ReadonlyArray<string> | undefined;
  readonly defaultValue?: ReadonlyArray<string> | undefined;
  readonly onValueChange?:
    | ((value: ReadonlyArray<string>) => M | undefined)
    | undefined;
  readonly validateValue?:
    | ((value: string, acceptedValues: Array<string>) => boolean)
    | undefined;
  readonly maxValues?: number | undefined;
  readonly labels?: TagInputLabels | undefined;
  readonly label?: string | undefined;
  readonly labelTooltip?: string | undefined;
  readonly description?: string | undefined;
  readonly error?:
    | string
    | { readonly message: string; readonly match: FieldErrorMatch }
    | undefined;
  readonly variant?: KumoInputVariant | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly required?: boolean | undefined;
  readonly name?: string | undefined;
  readonly form?: string | undefined;
  readonly placeholder?: string | undefined;
  /** @default "off" */
  readonly autoComplete?: string | undefined;
  readonly className?: string | undefined;
  readonly id?: string | undefined;
}

/**
 * Text input that turns entries into removable tags on Enter, comma, Tab,
 * paste or blur.
 *
 * ```ts
 * TagInput(h, { label: "Domains", value: model.domains, onValueChange: (value) => Msg.SetDomains({ value }) })
 * ```
 */
export const TagInput = <M>(h: Html.H<M>, props: TagInputProps<M>) => {
  const { id: _id, ...rest } = passThrough(props);
  const hint = scopedHint(
    h,
    "tag-input",
    props.name,
    props.label,
    rest["aria-label"],
  );
  const key = props.key ?? hintKey(hint);
  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries({
    ...rest,
    placeholder: props.placeholder,
    autocomplete: props.autoComplete ?? "off",
  })) {
    if (v !== undefined) attrs[k] = v;
  }
  const error =
    typeof props.error === "string"
      ? { message: props.error, match: true }
      : props.error;
  return (KumoTagInput as any)(h, {
    key,
    props: {
      controlled: props.value !== undefined,
      value: [...(props.value ?? props.defaultValue ?? [])],
      ...(props.maxValues !== undefined ? { maxValues: props.maxValues } : {}),
      ...(props.validateValue !== undefined
        ? { validateValue: props.validateValue }
        : {}),
      ...(props.labels !== undefined ? { labels: props.labels } : {}),
      ...(props.label !== undefined ? { label: props.label } : {}),
      ...(props.labelTooltip !== undefined
        ? { labelTooltip: props.labelTooltip }
        : {}),
      ...(props.description !== undefined
        ? { description: props.description }
        : {}),
      ...(error !== undefined ? { error } : {}),
      ...(props.variant !== undefined ? { variant: props.variant } : {}),
      disabled: Boolean(props.disabled),
      readOnly: Boolean(props.readOnly),
      required: Boolean(props.required),
      ...(props.name !== undefined ? { name: props.name } : {}),
      ...(props.form !== undefined ? { form: props.form } : {}),
      ...(props.className !== undefined ? { className: props.className } : {}),
      inputId: props.id ?? autoId(h, "tag-input", hint),
      attrs,
    },
    onEmit: {
      ValueChanged: ({ value }: { value: ReadonlyArray<string> }) =>
        props.onValueChange?.(value),
    },
  });
};
