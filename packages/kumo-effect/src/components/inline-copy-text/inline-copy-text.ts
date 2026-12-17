import { Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { CopySimpleIcon } from "../../icons/phosphor/CopySimple.ts";
import { Icon } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { CopyText, Wait } from "../../utils/copy.ts";
import {
  type Children,
  type PassThroughAttributes,
  passThrough,
} from "../../utils/props.ts";
import {
  type KumoTextSize,
  type KumoTextVariant,
  Text,
  type TextElement,
} from "../text/text.ts";

const COPIED_FEEDBACK_MS = 1500;

/** InlineCopyText has no visual variants. The exports are kept for the Kumo variant standard. */
export const KUMO_INLINE_COPY_TEXT_VARIANTS = {} as const;
export const KUMO_INLINE_COPY_TEXT_DEFAULT_VARIANTS = {} as const;

/** Base classes shared by every InlineCopyText. */
export const KUMO_INLINE_COPY_TEXT_STYLING = {
  baseClasses:
    "group/inline-copy flex min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-xs border-0 bg-transparent p-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand",
} as const;

export interface InlineCopyTextLabels {
  /** @default "Copy to clipboard" */
  readonly copyAction?: string | undefined;
  /** @default "Copied" */
  readonly copied?: string | undefined;
}

const Message = UiSchema.TaggedEnum({
  ClickedCopy: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
});
const Events = UiSchema.TaggedEnum({ Copied: {} });

const Props = Schema.Struct({
  value: Schema.String,
  variant: Schema.String,
  size: Schema.optional(Schema.String),
  bold: Schema.optional(Schema.Boolean),
  truncate: Schema.Boolean,
  as: Schema.String,
  className: Schema.optional(Schema.String),
  copyAction: Schema.String,
  copiedLabel: Schema.String,
  disabled: Schema.optional(Schema.Boolean),
  attrs: Schema.Record(Schema.String, Schema.UndefinedOr(Schema.String)),
});

/** The stateful part: copied feedback and the clipboard write. */
export const InlineCopyTextComponent = Html.component({
  name: "InlineCopyText",
  props: Props,
  model: Schema.Struct({ copied: Schema.Boolean, attempt: Schema.Number }),
  message: Message,
  events: Events,
  slots: ["text"],
}).make({
  init: () => ({ copied: false, attempt: 0 }),
  update: {
    ClickedCopy: ($) => {
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(
        Command.map(CopyText.make({ text: $.props.value }), (ok) =>
          Message.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    CompletedCopy: ($, { ok, attempt }) => {
      if (attempt !== $.model.attempt) return $;
      if (!ok) return $.evolve({ copied: false });
      return $.evolve({ copied: true })
        .run(
          Command.map(Wait.make({ ms: COPIED_FEEDBACK_MS }), () =>
            Message.ElapsedFeedback({ attempt }),
          ),
        )
        .emit(Events.Copied());
    },
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $,
  },
  view: (h, { copied }) => {
    const p = h.props;
    const variant = p.variant as KumoTextVariant;
    const isMono = variant === "mono" || variant === "mono-secondary";
    const textHoverClasses =
      variant === "mono-secondary"
        ? "group-hover/inline-copy:text-kumo-default group-focus-visible/inline-copy:text-kumo-default"
        : undefined;
    return h.button
      .attrs({
        ...p.attrs,
        disabled: p.disabled ? "" : undefined,
        type: "button",
        "data-kumo-component": "InlineCopyText",
      })
      .class(cn(KUMO_INLINE_COPY_TEXT_STYLING.baseClasses, p.className))
      .attr("aria-label", copied ? p.copiedLabel : p.copyAction)
      .on("click", Message.ClickedCopy())
      .children(
        Text(h, {
          as: p.as as TextElement,
          size: (isMono ? (p.size === "lg" ? "lg" : undefined) : p.size) as
            | KumoTextSize
            | undefined,
          bold: isMono ? undefined : p.bold,
          truncate: p.truncate,
          variant,
          DANGEROUS_className: textHoverClasses,
          children: h.slots.text,
        }),
        copied
          ? Icon(h, CheckIcon, { size: 14, className: "shrink-0" }).attr(
              "aria-hidden",
              "true",
            )
          : Icon(h, CopySimpleIcon, {
              size: 14,
              className: cn(
                "shrink-0 opacity-0 transition-opacity motion-reduce:transition-none",
                "group-hover/inline-copy:opacity-100 group-focus-visible/inline-copy:opacity-100",
                "group-focus-within:opacity-100 group-hover:opacity-100",
              ),
            }).attr("aria-hidden", "true"),
        h.span
          .class("sr-only")
          .attr("aria-live", "polite")
          .children(copied ? p.copiedLabel : ""),
      );
  },
});

/** InlineCopyText props. Mirrors `@cloudflare/kumo`'s `InlineCopyTextProps`. */
export interface InlineCopyTextProps<M> extends PassThroughAttributes {
  /** Text to display. Copied unless `value` is set. */
  readonly children: Children<M>;
  /** The value to copy. Required when `children` isn't a string. */
  readonly value?: string | undefined;
  /** @default "mono-secondary" */
  readonly variant?: Exclude<KumoTextVariant, `heading${string}`> | undefined;
  readonly size?: KumoTextSize | undefined;
  readonly bold?: boolean | undefined;
  /** @default true */
  readonly truncate?: boolean | undefined;
  /** @default "span" */
  readonly as?: TextElement | undefined;
  readonly className?: string | undefined;
  readonly id?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
  /** Message sent after a successful copy. */
  readonly onCopy?: M | undefined;
  readonly labels?: InlineCopyTextLabels | undefined;
  /** Identity among sibling InlineCopyTexts. Defaults to the copied value. */
  readonly key?: string | undefined;
}

/**
 * Compact, borderless copy control for IDs and other short values displayed
 * inline or inside dense table cells. The copy icon appears on hover or focus
 * (or when an enclosing unnamed `group` is hovered); after a copy it turns
 * into a checkmark and the copied message is announced.
 */
export const InlineCopyText = <M>(
  h: Html.H<M>,
  props: InlineCopyTextProps<M>,
) => {
  const { children, value } = props;
  if (value === undefined && typeof children !== "string") {
    throw new Error(
      "InlineCopyText requires a value prop when children is not a string.",
    );
  }
  const valueToCopy = value ?? (children as string);
  return InlineCopyTextComponent(h, {
    key: props.key ?? valueToCopy,
    props: {
      value: valueToCopy,
      variant: props.variant ?? "mono-secondary",
      ...(props.size !== undefined ? { size: props.size } : {}),
      ...(props.bold !== undefined ? { bold: props.bold } : {}),
      truncate: props.truncate ?? true,
      as: props.as ?? "span",
      ...(props.className !== undefined ? { className: props.className } : {}),
      copyAction: props.labels?.copyAction ?? "Copy to clipboard",
      copiedLabel: props.labels?.copied ?? "Copied",
      ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
      attrs: passThrough(props),
    },
    slots: { text: children as any },
    onEmit: { Copied: () => props.onCopy },
  });
};
