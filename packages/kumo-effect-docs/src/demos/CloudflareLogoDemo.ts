import {
  CloudflareLogo,
  DropdownMenu,
  generateCloudflareLogoSvg,
  PoweredByCloudflare,
} from "@kumo-effect/kumo";
import {
  ArrowSquareOutIcon,
  CloudIcon,
  CodeIcon,
  DownloadSimpleIcon,
} from "@kumo-effect/kumo/icons";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

export const CloudflareLogoBasicDemo = <M>(h: Html.H<M>) =>
  CloudflareLogo(h, { className: "w-72" });

export const CloudflareLogoGlyphDemo = <M>(h: Html.H<M>) =>
  CloudflareLogo(h, { variant: "glyph", className: "w-24" });

export const CloudflareLogoColorVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-8")
    .children(
      CloudflareLogo(h, { className: "w-28", color: "color" }),
      h.div
        .class("rounded-lg bg-white p-4")
        .children(CloudflareLogo(h, { className: "w-28", color: "black" })),
      h.div
        .class("rounded-lg bg-black p-4")
        .children(CloudflareLogo(h, { className: "w-28", color: "white" })),
    );

export const CloudflareLogoGlyphVariantsDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-center gap-8").children(
    CloudflareLogo(h, {
      variant: "glyph",
      className: "w-12",
      color: "color",
    }),
    h.div.class("rounded-lg bg-white p-4").children(
      CloudflareLogo(h, {
        variant: "glyph",
        className: "w-12",
        color: "black",
      }),
    ),
    h.div.class("rounded-lg bg-black p-4").children(
      CloudflareLogo(h, {
        variant: "glyph",
        className: "w-12",
        color: "white",
      }),
    ),
  );

export const CloudflareLogoSizesDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-end gap-6")
    .children(
      CloudflareLogo(h, { className: "w-20" }),
      CloudflareLogo(h, { className: "w-28" }),
      CloudflareLogo(h, { className: "w-44" }),
    );

const CloudflareLogoCopyMessage = UiSchema.TaggedEnum({
  ClickedCopy: { variant: Schema.Literals(["glyph", "full"]) },
  SucceededCopy: { attempt: Schema.Number },
  FailedCopy: { attempt: Schema.Number },
  ElapsedCopiedFeedback: { attempt: Schema.Number },
  ClickedOpen: { url: Schema.String },
});

const CopyLogoSvg = Command.make(
  "CopyLogoSvg",
  {
    args: {
      variant: Schema.Literals(["glyph", "full"]),
      attempt: Schema.Number,
    },
  },
  ({ variant, attempt }) =>
    Effect.tryPromise(() =>
      navigator.clipboard.writeText(generateCloudflareLogoSvg({ variant })),
    ).pipe(
      Effect.match({
        onSuccess: () => CloudflareLogoCopyMessage.SucceededCopy({ attempt }),
        onFailure: (error) => {
          console.error("Failed to copy logo SVG:", error.cause);
          return CloudflareLogoCopyMessage.FailedCopy({ attempt });
        },
      }),
    ),
);

const WaitCopiedFeedback = Command.make(
  "WaitLogoCopiedFeedback",
  { args: { attempt: Schema.Number } },
  ({ attempt }) =>
    Effect.sleep(2000).pipe(
      Effect.as(CloudflareLogoCopyMessage.ElapsedCopiedFeedback({ attempt })),
    ),
);

const OpenUrl = Command.make(
  "OpenBrandUrl",
  { args: { url: Schema.String } },
  ({ url }) => Effect.sync(() => window.open(url, "_blank", "noopener")),
);

const CloudflareLogoCopy = Html.component({
  name: "CloudflareLogoCopyDemo",
  model: Schema.Struct({
    copied: Schema.NullOr(Schema.Literals(["glyph", "full"])),
    pending: Schema.NullOr(Schema.Literals(["glyph", "full"])),
    attempt: Schema.Number,
  }),
  message: CloudflareLogoCopyMessage,
}).make({
  init: () => ({ copied: null, pending: null, attempt: 0 }),
  update: {
    ClickedCopy: ($, { variant }) => {
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt, pending: variant }).run(
        CopyLogoSvg.make({ variant, attempt }),
      );
    },
    SucceededCopy: ($, { attempt }) =>
      attempt === $.model.attempt
        ? $.evolve({ copied: $.model.pending }).run(
            WaitCopiedFeedback.make({ attempt }),
          )
        : $.model,
    FailedCopy: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: null }) : $.model,
    ElapsedCopiedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: null }) : $.model,
    ClickedOpen: ($, { url }) =>
      $.run(OpenUrl.make({ url }).pipe(Command.asNoop)),
  },
  view: (h, { copied }) =>
    h.div.class("flex items-center gap-4").children(
      DropdownMenu.Root(h, {
        children: (menu) => [
          DropdownMenu.Trigger(h, menu, {
            render: h.button
              .attr("type", "button")
              .class(
                "flex items-center gap-2 rounded-lg bg-black px-4 py-3 text-white transition-opacity hover:opacity-80",
              )
              .children(
                CloudflareLogo(h, {
                  variant: "glyph",
                  color: "white",
                  className: "w-8",
                }),
                h.span.class("font-medium").children("Logo"),
              ),
          }),
          DropdownMenu.Content(h, menu, {
            children: [
              DropdownMenu.Item(h, menu, {
                icon: CloudIcon,
                onClick: CloudflareLogoCopyMessage.ClickedCopy({
                  variant: "glyph",
                }),
                children: copied === "glyph" ? "Copied!" : "Copy logo as SVG",
              }),
              DropdownMenu.Item(h, menu, {
                icon: CodeIcon,
                onClick: CloudflareLogoCopyMessage.ClickedCopy({
                  variant: "full",
                }),
                children:
                  copied === "full" ? "Copied!" : "Copy full logo as SVG",
              }),
              DropdownMenu.Item(h, menu, {
                icon: DownloadSimpleIcon,
                onClick: CloudflareLogoCopyMessage.ClickedOpen({
                  url: "https://www.cloudflare.com/press-kit/",
                }),
                children: "Download brand assets",
              }),
              DropdownMenu.Separator(h, menu),
              DropdownMenu.Item(h, menu, {
                icon: ArrowSquareOutIcon,
                onClick: CloudflareLogoCopyMessage.ClickedOpen({
                  url: "https://www.cloudflare.com/brand-assets/",
                }),
                children: "Visit brand guidelines",
              }),
            ],
          }),
        ],
      }),
      h.span
        .class("text-sm text-kumo-subtle")
        .children("Click to open the brand assets menu"),
    ),
});

export const CloudflareLogoCopyDemo = <M>(h: Html.H<M>) =>
  CloudflareLogoCopy(h, {});

// =============================================================================
// PoweredByCloudflare Demos
// =============================================================================

export const PoweredByCloudflareBasicDemo = <M>(h: Html.H<M>) =>
  PoweredByCloudflare(h);

export const PoweredByCloudflareVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-4")
    .children(
      PoweredByCloudflare(h),
      PoweredByCloudflare(h, { color: "black" }),
      h.div
        .class("rounded-lg bg-black p-3")
        .children(PoweredByCloudflare(h, { color: "white" })),
    );

export const PoweredByCloudflareFooterDemo = <M>(h: Html.H<M>) =>
  h.footer
    .class(
      "flex w-full items-center justify-between rounded-lg border border-kumo-hairline bg-kumo-elevated px-6 py-4",
    )
    .children(
      h.span
        .class("text-sm text-kumo-subtle")
        .children("© 2026 Your Company. All rights reserved."),
      PoweredByCloudflare(h),
    );
