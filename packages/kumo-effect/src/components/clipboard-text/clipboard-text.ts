import { Schema } from "effect";
import { Command, Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Positioning } from "effect/ui/kit";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { CopyIcon } from "../../icons/phosphor/Copy.ts";
import { EyeIcon } from "../../icons/phosphor/Eye.ts";
import { EyeSlashIcon } from "../../icons/phosphor/EyeSlash.ts";
import { Icon } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { CopyText, Wait } from "../../utils/copy.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { fragment } from "../../utils/overlay.ts";
import { Button } from "../button/button.ts";
import { TooltipRoot, TooltipSide } from "../tooltip/tooltip.ts";
import { restartScopedKeys } from "../../utils/scoped-key.ts";

const COPIED_FEEDBACK_MS = 1500;

/** ClipboardText size variant definitions mapping sizes to their Tailwind classes. */
export const KUMO_CLIPBOARD_TEXT_VARIANTS = {
  size: {
    sm: {
      classes: "text-xs",
      buttonSize: "sm" as const,
      description: "Small clipboard text for compact UIs",
    },
    base: {
      classes: "text-sm",
      buttonSize: "base" as const,
      description: "Default clipboard text size",
    },
    lg: {
      classes: "text-sm",
      buttonSize: "lg" as const,
      description: "Large clipboard text for prominent display",
    },
  },
} as const;

export const KUMO_CLIPBOARD_TEXT_DEFAULT_VARIANTS = { size: "lg" } as const;

const clipboardTextAnimations = {
  slide: {
    initial:
      "pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 translate-y-full",
    animate: "translate-y-0 opacity-100",
    end: "pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 -translate-y-full",
  },
} as const;

export type KumoClipboardTextSize =
  keyof typeof KUMO_CLIPBOARD_TEXT_VARIANTS.size;
export type ClipboardTextSize = KumoClipboardTextSize;

export interface KumoClipboardTextVariantsProps {
  /** @default "lg" */
  readonly size?: KumoClipboardTextSize | undefined;
}

export function clipboardTextVariants({
  size = KUMO_CLIPBOARD_TEXT_DEFAULT_VARIANTS.size,
}: KumoClipboardTextVariantsProps = {}) {
  return cn(
    "flex items-center gap-0 overflow-hidden bg-kumo-base px-0 font-mono",
    resolveVariant(
      KUMO_CLIPBOARD_TEXT_VARIANTS.size,
      size,
      KUMO_CLIPBOARD_TEXT_DEFAULT_VARIANTS.size,
    ).classes,
  );
}

// Kumo's `inputVariants({ size })` with the default variant, as ClipboardText
// calls it. TODO(forms): import from the Input port once it lands.
const INPUT_SIZE_CLASSES = {
  xs: "h-5 gap-1 rounded-sm px-1.5 text-xs",
  sm: "h-6.5 gap-1 rounded-md px-2 text-xs",
  base: "h-9 gap-1.5 rounded-lg px-3 text-base",
  lg: "h-10 gap-2 rounded-lg px-4 text-base",
} as const;
const inputVariants = (size: keyof typeof INPUT_SIZE_CLASSES) =>
  cn(
    "border-0 bg-kumo-control text-kumo-default ring ring-kumo-line outline-none focus:outline-hidden",
    "kumo-input-placeholder disabled:text-kumo-inactive",
    INPUT_SIZE_CLASSES[size],
    // Kept apart so the formatter's class sort can't reorder them: Kumo's
    // order is color, then width.
    "focus:ring-kumo-focus/50",
    "focus:ring-[1.5px]",
  );

const Message = UiSchema.TaggedEnum({
  ClickedCopy: {},
  ClickedReveal: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
  ChangedPlacement: { placement: Positioning.Placement },
});
const Events = UiSchema.TaggedEnum({ Copied: {} });

const Props = Schema.Struct({
  text: Schema.String,
  textToCopy: Schema.optional(Schema.String),
  masked: Schema.Boolean,
  className: Schema.optional(Schema.String),
  size: Schema.String,
  tooltip: Schema.optional(
    Schema.Struct({
      text: Schema.optional(Schema.String),
      copiedText: Schema.optional(Schema.String),
      side: Schema.optional(TooltipSide),
    }),
  ),
  copyAction: Schema.String,
  revealAction: Schema.String,
  hideAction: Schema.String,
});

const TOOLTIP_POPUP_CLASSES = cn(
  "flex origin-[var(--transform-origin)] flex-col rounded-md bg-kumo-base px-3 py-1.5 text-xs text-kumo-default",
  "shadow-md outline outline-kumo-line",
);
const TOAST_CLASSES = cn(
  "flex origin-[var(--transform-origin)] flex-col rounded-md bg-kumo-base px-3 py-1.5 font-sans text-xs text-kumo-default",
  "shadow-lg outline outline-kumo-line",
);

/**
 * The stateful ClipboardText.
 *
 * With `tooltip`, Kumo shows a Base UI tooltip on hover and a "Copied" toast
 * anchored to the button on click. The kit's toasts can't be anchored (see
 * `effect/ui/kit/Toast`), so this draws Base UI's toast viewport, positioner
 * and root itself, placed with `Positioning.TrackPosition`. Copying again
 * while it shows restarts its timer and plays the bump animation.
 */
export const ClipboardTextComponent = Html.component({
  name: "ClipboardText",
  props: Props,
  model: Schema.Struct({
    copied: Schema.Boolean,
    revealed: Schema.Boolean,
    attempt: Schema.Number,
    /** Copies while the toast showed, as Base UI's `updateKey`. */
    bump: Schema.Number,
    placement: Schema.NullOr(Positioning.Placement),
  }),
  message: Message,
  events: Events,
}).make({
  init: () => ({
    copied: false,
    revealed: false,
    attempt: 0,
    bump: 0,
    placement: null,
  }),
  update: {
    ClickedCopy: ($) => {
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(
        Command.map(
          CopyText.make({ text: $.props.textToCopy ?? $.props.text }),
          (ok) => Message.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    ClickedReveal: ($) => $.evolve({ revealed: !$.model.revealed }),
    CompletedCopy: ($, { ok, attempt }) => {
      if (!ok || attempt !== $.model.attempt) return $;
      const bump = $.props.tooltip && $.model.copied ? $.model.bump + 1 : 0;
      return $.evolve({ copied: true, bump })
        .run(
          Command.map(Wait.make({ ms: COPIED_FEEDBACK_MS }), () =>
            Message.ElapsedFeedback({ attempt }),
          ),
        )
        .emit(Events.Copied());
    },
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt
        ? $.evolve({ copied: false, placement: null })
        : $,
    ChangedPlacement: ($, { placement }) => $.evolve({ placement }),
  },
  view: (h, { copied, revealed, bump, placement }) => {
    const p = h.props;
    const size = p.size as KumoClipboardTextSize;
    const sizeConfig = resolveVariant(
      KUMO_CLIPBOARD_TEXT_VARIANTS.size,
      size,
      KUMO_CLIPBOARD_TEXT_DEFAULT_VARIANTS.size,
    );
    const copiedText = p.tooltip?.copiedText ?? "Copied";

    const button = Button(h, {
      size: sizeConfig.buttonSize,
      variant: "ghost",
      className: cn(
        "relative isolate overflow-hidden rounded-l-none rounded-r-[inherit] border-l! border-kumo-line! px-3 transition-all duration-200",
        "focus:ring-kumo-focus/50 focus:ring-inset",
        "focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset",
      ),
      onClick: Message.ClickedCopy(),
      "aria-label": p.copyAction,
      children: [
        h.span
          .class(
            cn(
              "flex items-center gap-1 transition-all duration-200",
              copied
                ? clipboardTextAnimations.slide.animate
                : clipboardTextAnimations.slide.initial,
            ),
          )
          .children(Icon(h, CheckIcon)),
        h.span
          .class(
            cn(
              "flex items-center justify-center transition-all duration-200",
              copied
                ? clipboardTextAnimations.slide.end
                : clipboardTextAnimations.slide.animate,
            ),
          )
          .children(Icon(h, CopyIcon)),
      ],
    });
    const tooltip = p.tooltip;
    const side = tooltip?.side ?? "top";
    const buttonId = h.id("copy");
    const toastArgs = Positioning.trackArgs(
      { side, sideOffset: 8, topLayer: false },
      { side, anchorSelector: `[id="${buttonId}"]` },
    );
    const toastRoot = h.div
      .key(`toast-${bump}`)
      .attrs({
        role: "dialog",
        tabindex: "0",
        "aria-modal": "false",
        "aria-describedby": h.id("toast-description"),
      })
      .class(cn(TOAST_CLASSES, bump > 0 && "animate-clipboard-toast-bump"))
      .attr(
        "style",
        "--toast-swipe-movement-x:0px;--toast-swipe-movement-y:0px;--toast-index:0;--toast-offset-y:0px",
      )
      .children(h.p.attr("id", h.id("toast-description")).children(copiedText));
    const toasts = h.div
      .attrs({
        tabindex: "-1",
        role: "region",
        "aria-live": "polite",
        "aria-atomic": "false",
        "aria-relevant": "additions text",
        "aria-label": "Notifications",
      })
      .class("pointer-events-none fixed inset-0 isolate")
      .children(
        copied
          ? h.div
              .attrs({
                "data-side": placement?.side ?? side,
                "data-align": placement?.align ?? "center",
                role: "presentation",
                style: Positioning.positionerStyle(toastArgs.positionMethod),
              })
              .class("absolute")
              .onMount(
                Positioning.TrackPosition(toastArgs).pipe(
                  Mount.map((placement) =>
                    Message.ChangedPlacement({ placement }),
                  ),
                ),
              )
              .children(toastRoot)
          : null,
      );
    const copyButton = tooltip
      ? [
          toasts,
          TooltipRoot(h, {
            key: "copy-tooltip",
            props: {
              disabled: copied,
              side,
              sideOffset: 8,
              closeOnClick: false,
              triggerId: buttonId,
            },
            onEmit: { ChangedOpen: () => undefined },
            view: restartScopedKeys(h, (t) =>
              fragment(
                h,
                t.trigger(button as any),
                t.rendered
                  ? t
                      .portal(h.div)
                      .children(
                        t
                          .positioner(h.div)
                          .children(
                            t
                              .popup(h.div.class(TOOLTIP_POPUP_CLASSES))
                              .children(tooltip.text ?? "Copy"),
                          ),
                      )
                  : null,
              )),
          }),
        ]
      : [button];

    return h.div
      .class(
        cn(
          inputVariants(sizeConfig.buttonSize),
          clipboardTextVariants({ size }),
          p.className,
        ),
      )
      .children(
        h.span
          .class("grow truncate ps-4 pe-2")
          .children(p.masked && !revealed ? "••••••••" : p.text),
        p.masked
          ? Button(h, {
              size: sizeConfig.buttonSize,
              variant: "ghost",
              className: cn(
                "rounded-none border-l! border-kumo-line! px-3",
                "focus:ring-kumo-focus/50 focus:ring-inset",
                "focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset",
              ),
              onClick: Message.ClickedReveal(),
              "aria-label": revealed ? p.hideAction : p.revealAction,
              "aria-pressed": revealed,
              children: Icon(h, revealed ? EyeSlashIcon : EyeIcon),
            })
          : null,
        ...copyButton,
        h.span
          .class("sr-only")
          .attr("aria-live", "polite")
          .children(copied ? copiedText : ""),
      );
  },
});

/** ClipboardText props. Mirrors `@cloudflare/kumo`'s `ClipboardTextProps`. */
export interface ClipboardTextProps<M> extends KumoClipboardTextVariantsProps {
  readonly text: string;
  /** Copied instead of `text` when set. */
  readonly textToCopy?: string | undefined;
  /** Masks the text and adds a reveal/hide control. @default false */
  readonly masked?: boolean | undefined;
  readonly className?: string | undefined;
  /** Message sent after the text is copied. */
  readonly onCopy?: M | undefined;
  readonly tooltip?:
    | {
        readonly text?: string | undefined;
        readonly copiedText?: string | undefined;
        readonly side?: "top" | "bottom" | "left" | "right" | undefined;
      }
    | undefined;
  readonly labels?:
    | {
        readonly copyAction?: string | undefined;
        readonly revealAction?: string | undefined;
        readonly hideAction?: string | undefined;
      }
    | undefined;
  /** Identity among sibling ClipboardTexts. Defaults to `text`. */
  readonly key?: string | undefined;
}

const defined = <T extends object>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;

/** Read-only text field with a one-click copy-to-clipboard button. */
export const ClipboardText = <M>(h: Html.H<M>, props: ClipboardTextProps<M>) =>
  ClipboardTextComponent(h, {
    key: props.key ?? props.text,
    props: defined({
      text: props.text,
      textToCopy: props.textToCopy,
      masked: props.masked ?? false,
      className: props.className,
      size: props.size ?? KUMO_CLIPBOARD_TEXT_DEFAULT_VARIANTS.size,
      tooltip: props.tooltip ? defined({ ...props.tooltip }) : undefined,
      copyAction: props.labels?.copyAction ?? "Copy to clipboard",
      revealAction: props.labels?.revealAction ?? "Reveal value",
      hideAction: props.labels?.hideAction ?? "Hide value",
    }) as never,
    onEmit: { Copied: () => props.onCopy },
  });
