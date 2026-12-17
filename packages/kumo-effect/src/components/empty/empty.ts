import { Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { CopyIcon } from "../../icons/phosphor/Copy.ts";
import { Icon } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { CopyText, Wait } from "../../utils/copy.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { Button } from "../button/button.ts";
import { Text } from "../text/text.ts";

/** Empty state size variant definitions mapping sizes to their Tailwind classes. */
export const KUMO_EMPTY_VARIANTS = {
  size: {
    sm: {
      classes: "px-6 py-8 gap-4",
      description: "Compact empty state for smaller containers",
    },
    base: {
      classes: "px-10 py-16 gap-6",
      description: "Default empty state size",
    },
    lg: {
      classes: "px-12 py-20 gap-8",
      description: "Large empty state for prominent placement",
    },
  },
} as const;

export const KUMO_EMPTY_DEFAULT_VARIANTS = { size: "base" } as const;

export type KumoEmptySize = keyof typeof KUMO_EMPTY_VARIANTS.size;

export interface KumoEmptyVariantsProps {
  /** @default "base" */
  readonly size?: KumoEmptySize | undefined;
}

export function emptyVariants({
  size = KUMO_EMPTY_DEFAULT_VARIANTS.size,
}: KumoEmptyVariantsProps = {}) {
  return cn(
    "flex w-full flex-col items-center rounded-xl border border-kumo-fill bg-kumo-control text-kumo-default",
    resolveVariant(
      KUMO_EMPTY_VARIANTS.size,
      size,
      KUMO_EMPTY_DEFAULT_VARIANTS.size,
    ).classes,
  );
}

const Message = UiSchema.TaggedEnum({
  ClickedCopy: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
});

/** The copyable shell command of an `Empty`, with its copied feedback. */
export const EmptyCommandLine = Html.component({
  name: "EmptyCommandLine",
  props: Schema.Struct({ commandLine: Schema.String }),
  model: Schema.Struct({ copied: Schema.Boolean, attempt: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ copied: false, attempt: 0 }),
  update: {
    ClickedCopy: ($) => {
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(
        Command.map(CopyText.make({ text: $.props.commandLine }), (ok) =>
          Message.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    CompletedCopy: ($, { ok, attempt }) => {
      if (attempt !== $.model.attempt) return $;
      if (!ok) return $.evolve({ copied: false });
      return $.evolve({ copied: true }).run(
        Command.map(Wait.make({ ms: 1000 }), () =>
          Message.ElapsedFeedback({ attempt }),
        ),
      );
    },
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $,
  },
  view: (h, { copied }) =>
    h.div
      .class(
        cn(
          "relative inline-flex h-10 max-w-8/10 transform-gpu items-center gap-2 rounded-lg border border-white bg-kumo-overlay pr-2 pl-3 font-mono shadow-xs ring ring-kumo-line",
        ),
      )
      .children(
        h.span
          .class("inline-flex min-w-0 items-baseline gap-2")
          .children(
            h.span.class("text-kumo-subtle select-none").children("$"),
            h.span
              .class("no-scrollbar overflow-scroll text-base whitespace-nowrap")
              .children(h.props.commandLine),
          ),
        Button(h, {
          className: "text-kumo-subtle",
          size: "sm",
          variant: "ghost",
          shape: "square",
          "aria-label": "Copy command",
          onClick: Message.ClickedCopy(),
          children: copied
            ? Icon(h, CheckIcon, {
                size: 16,
                className: "animate-bounce-in text-kumo-success",
              })
            : Icon(h, CopyIcon, { size: 16 }),
        }),
      ),
});

/** Empty props. Mirrors `@cloudflare/kumo`'s `EmptyProps`. */
export interface EmptyProps<M> extends KumoEmptyVariantsProps {
  /** Decorative icon displayed above the title. */
  readonly icon?: Children<M> | undefined;
  readonly title: string;
  readonly description?: string | undefined;
  /** Shell command displayed in a copyable code block. */
  readonly commandLine?: string | undefined;
  /** Additional content (buttons, links) rendered below the description. */
  readonly contents?: Children<M> | undefined;
  readonly className?: string | undefined;
}

/** Placeholder shown when a list, table, or page has no content to display. */
export const Empty = <M>(h: Html.H<M>, props: EmptyProps<M>) => {
  const {
    icon,
    title,
    description,
    commandLine,
    contents,
    size = "base",
    className,
  } = props;
  return h.div.class(cn(emptyVariants({ size }), className)).children(
    (icon ?? null) as any,
    h.div.class("flex flex-col items-center gap-2.5").children(
      description
        ? Text(h, { variant: "heading", size: "lg", as: "h2", children: title })
        : Text(h, {
            variant: "secondary",
            size: "base",
            as: "h2",
            children: title,
          }),
      description
        ? Text(h, {
            variant: "secondary",
            size: "base",
            DANGEROUS_className:
              "max-w-140 text-center text-balance leading-normal",
            children: description,
          })
        : null,
    ),
    commandLine
      ? EmptyCommandLine(h, { key: commandLine, props: { commandLine } })
      : null,
    (contents ?? null) as any,
  );
};
