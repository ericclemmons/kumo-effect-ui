import { Button, cn, Icon } from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons/CaretDown";
import { CheckIcon } from "@kumo-effect/kumo/icons/Check";
import { CopySimpleIcon } from "@kumo-effect/kumo/icons/CopySimple";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const COPIED_FEEDBACK_MS = 2000;

/** `/components/badge/` → `/components/badge.md`; paginated changelog pages share one `.md`. */
const getMarkdownUrl = () => {
  const url = new URL(window.location.href);
  const path = url.pathname
    .replace(/\/+$/, "")
    .replace(/^\/changelog\/.*/, "/changelog");
  return `${url.origin}${path}.md`;
};

export const CopyPageButtonMessage = UiSchema.TaggedEnum({
  ClickedCopyPage: {},
  SucceededCopyPage: { attempt: Schema.Number },
  FailedCopyPage: { attempt: Schema.Number },
  ElapsedCopiedFeedback: { attempt: Schema.Number },
});

const CopyPageMarkdown = Command.make(
  "CopyPageMarkdown",
  { args: { attempt: Schema.Number } },
  ({ attempt }) =>
    Effect.tryPromise(async () => {
      const response = await fetch(getMarkdownUrl());
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await navigator.clipboard.writeText(await response.text());
    }).pipe(
      Effect.match({
        onSuccess: () => CopyPageButtonMessage.SucceededCopyPage({ attempt }),
        onFailure: (error) => {
          console.error("Failed to copy page as Markdown:", error.cause);
          return CopyPageButtonMessage.FailedCopyPage({ attempt });
        },
      }),
    ),
);

const WaitCopiedFeedback = Command.make(
  "WaitCopiedFeedback",
  { args: { attempt: Schema.Number } },
  ({ attempt }) =>
    Effect.sleep(COPIED_FEEDBACK_MS).pipe(
      Effect.as(CopyPageButtonMessage.ElapsedCopiedFeedback({ attempt })),
    ),
);

/**
 * Port of `CopyPageButton.tsx`: "Copy page" copies the page's Markdown.
 *
 * TODO(overlays): open the copy-link / Markdown / Claude / ChatGPT menu from
 * the caret once DropdownMenu is ported. It renders Base UI's closed
 * `Menu.Trigger` attributes until then.
 */
export const CopyPageButton = Html.component({
  name: "CopyPageButton",
  props: Schema.Struct({
    align: Schema.optional(Schema.Literals(["start", "center", "end"])),
  }),
  model: Schema.Struct({ copied: Schema.Boolean, attempt: Schema.Number }),
  message: CopyPageButtonMessage,
}).make({
  init: () => ({ copied: false, attempt: 0 }),
  update: {
    ClickedCopyPage: ($) => {
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(CopyPageMarkdown.make({ attempt }));
    },
    SucceededCopyPage: ($, { attempt }) =>
      attempt === $.model.attempt
        ? $.evolve({ copied: true }).run(WaitCopiedFeedback.make({ attempt }))
        : $.model,
    FailedCopyPage: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $.model,
    ElapsedCopiedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $.model,
  },
  view: (h, { copied }) =>
    h.div
      .class("flex items-center")
      .attr("data-copy-ignore", "true")
      .children(
        Button(h, {
          className: "gap-1.5 rounded-r-none border-r-0",
          icon: (h) =>
            Icon(h, copied ? CheckIcon : CopySimpleIcon, { size: 16 }),
          onClick: CopyPageButtonMessage.ClickedCopyPage(),
          size: "sm",
          variant: "secondary",
          children: h.span("Copy page"),
        }),
        Button(h, {
          variant: "secondary",
          size: "sm",
          shape: "square",
          "aria-label": "Copy page options",
          className: cn("rounded-l-none"),
          tabIndex: 0,
          "aria-haspopup": "menu",
          "aria-expanded": "false",
          id: h.id("copy-page-menu-trigger"),
          children: Icon(h, CaretDownIcon, { size: 12 }),
        }),
      ),
});
