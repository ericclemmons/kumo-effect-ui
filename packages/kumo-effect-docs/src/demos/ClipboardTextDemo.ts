import { ClipboardText } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const ClipboardTextBasicDemo = <M>(h: Html.H<M>) =>
  ClipboardText(h, { text: "0c239dd2" });

export const ClipboardTextShortDemo = <M>(h: Html.H<M>) =>
  ClipboardText(h, { text: "abc123" });

export const ClipboardTextApiKeyDemo = <M>(h: Html.H<M>) =>
  ClipboardText(h, { text: "sk_live_51H8..." });

/** Masks a sensitive value until the reveal button is pressed. */
export const ClipboardTextMaskedDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-full max-w-xs").children(
    ClipboardText(h, {
      className: "w-full",
      text: "sk_live_51H8_abc123",
      masked: true,
    }),
  );

export const ClipboardTextAlternateTextToCopyDemo = <M>(h: Html.H<M>) =>
  ClipboardText(h, {
    text: "sk_live_***********",
    textToCopy: "sk_live_51H8_abc123",
  });

export const ClipboardTextLongDemo = <M>(h: Html.H<M>) =>
  ClipboardText(h, { text: "https://example.com/very/long/url/path" });

/** With tooltip on hover showing "Copy", and anchored toast on click showing "Copied" */
export const ClipboardTextWithTooltipDemo = <M>(h: Html.H<M>) =>
  ClipboardText(h, {
    text: "npx kumo add button",
    tooltip: { text: "Copy", copiedText: "Copied!", side: "top" },
  });
