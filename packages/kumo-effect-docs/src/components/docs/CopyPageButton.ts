import { Button, cn, DropdownMenu, Icon } from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons/CaretDown";
import { CheckIcon } from "@kumo-effect/kumo/icons/Check";
import { CopySimpleIcon } from "@kumo-effect/kumo/icons/CopySimple";
import { FileMdIcon } from "@kumo-effect/kumo/icons/FileMd";
import { LinkSimpleIcon } from "@kumo-effect/kumo/icons/LinkSimple";
import { OpenAiLogoIcon } from "@kumo-effect/kumo/icons/OpenAiLogo";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { untitled } from "../../lib/untitled.ts";
import { ClaudeIcon } from "./icons.ts";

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
  ClickedCopyPageLink: {},
  ClickedViewMarkdown: {},
  ClickedOpenInClaude: {},
  ClickedOpenInChatGPT: {},
});

const getAIPromptUrl = (baseUrl: string) => {
  const prompt = encodeURIComponent(
    `Read through this Kumo documentation: ${getMarkdownUrl()}. I'll need your help to understand it, so be prepared to explain concepts, share examples, and assist with debugging.`,
  );
  return `${baseUrl}?q=${prompt}`;
};

const CopyPageLink = Command.make("CopyPageLink", { args: {} }, () =>
  Effect.tryPromise(() =>
    navigator.clipboard.writeText(window.location.href),
  ).pipe(
    Effect.catch((error) =>
      Effect.sync(() =>
        console.error("Failed to copy page link:", error.cause),
      ),
    ),
  ),
);

/** Opens the page's Markdown, or a chat that reads it, in a new tab. */
const OpenPageUrl = Command.make(
  "OpenPageUrl",
  { args: { target: Schema.Literals(["markdown", "claude", "chatgpt"]) } },
  ({ target }) =>
    Effect.sync(() => {
      const url =
        target === "markdown"
          ? getMarkdownUrl()
          : getAIPromptUrl(
              target === "claude"
                ? "https://claude.ai/new"
                : "https://chatgpt.com",
            );
      window.open(url, "_blank");
    }),
);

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
 * The caret opens the copy-link / Markdown / Claude / ChatGPT menu.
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
    ClickedCopyPageLink: ($) =>
      $.run(CopyPageLink.make({}).pipe(Command.asNoop)),
    ClickedViewMarkdown: ($) =>
      $.run(OpenPageUrl.make({ target: "markdown" }).pipe(Command.asNoop)),
    ClickedOpenInClaude: ($) =>
      $.run(OpenPageUrl.make({ target: "claude" }).pipe(Command.asNoop)),
    ClickedOpenInChatGPT: ($) =>
      $.run(OpenPageUrl.make({ target: "chatgpt" }).pipe(Command.asNoop)),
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
        DropdownMenu.Root(h, {
          children: (menu) => [
            DropdownMenu.Trigger(h, menu, {
              render: untitled(
                Button(h, {
                  variant: "secondary",
                  size: "sm",
                  shape: "square",
                  "aria-label": "Copy page options",
                  className: cn("rounded-l-none"),
                  children: Icon(h, CaretDownIcon, { size: 12 }),
                }),
              ),
            }),
            DropdownMenu.Content(h, menu, {
              align: h.props.align ?? "end",
              children: [
                DropdownMenu.Item(h, menu, {
                  icon: LinkSimpleIcon,
                  onClick: CopyPageButtonMessage.ClickedCopyPageLink(),
                  children: "Copy page link",
                }),
                DropdownMenu.Item(h, menu, {
                  icon: FileMdIcon,
                  onClick: CopyPageButtonMessage.ClickedViewMarkdown(),
                  children: "View Page as Markdown",
                }),
                DropdownMenu.Separator(h, menu),
                DropdownMenu.Item(h, menu, {
                  // Kumo's DropdownMenu clones an element icon with
                  // `cn("h-4 w-4", className)`, and ClaudeIcon prefixes "h-4 w-4".
                  icon: ClaudeIcon(h, { className: "h-4 w-4 mr-2" }),
                  onClick: CopyPageButtonMessage.ClickedOpenInClaude(),
                  children: "Open in Claude",
                }),
                DropdownMenu.Item(h, menu, {
                  icon: OpenAiLogoIcon,
                  onClick: CopyPageButtonMessage.ClickedOpenInChatGPT(),
                  children: "Open in ChatGPT",
                }),
              ],
            }),
          ],
        }),
      ),
});
