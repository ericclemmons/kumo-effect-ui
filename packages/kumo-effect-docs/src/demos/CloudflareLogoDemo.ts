import { CloudflareLogo, PoweredByCloudflare } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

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

export const CloudflareLogoCopyDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex items-center gap-4").children(
    // TODO(dropdown-menu): wrap the button in DropdownMenu.Trigger and add DropdownMenu.Content with
    // items: CloudIcon "Copy logo as SVG" (generateCloudflareLogoSvg({ variant: "glyph" })),
    // CodeIcon "Copy full logo as SVG" (generateCloudflareLogoSvg({ variant: "full" })), each showing
    // "Copied!" for 2s after a copy; DownloadSimpleIcon "Download brand assets"
    // (https://www.cloudflare.com/press-kit/); separator; ArrowSquareOutIcon "Visit brand guidelines"
    // (https://www.cloudflare.com/brand-assets/). The copy needs the CopyText/Wait Commands, which
    // `@kumo-effect/kumo` doesn't export yet.
    h.button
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
    h.span
      .class("text-sm text-kumo-subtle")
      .children("Click to open the brand assets menu"),
  );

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
