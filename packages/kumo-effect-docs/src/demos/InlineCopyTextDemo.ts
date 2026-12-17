import { InlineCopyText } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

/** Compact copy control for a short identifier. */
export const InlineCopyTextBasicDemo = <M>(h: Html.H<M>) =>
  InlineCopyText(h, {
    labels: { copyAction: "Copy database ID", copied: "Database ID copied" },
    children: "f86b3f10-32e9-4db7-ae95-84a1b2c3d4e5",
  });

/** Inline copy text inside a dense, hoverable resource row. */
export const InlineCopyTextResourceRowDemo = <M>(h: Html.H<M>) =>
  h.div
    .class(
      "group flex w-full max-w-xl items-center justify-between gap-4 rounded-lg bg-kumo-base px-4 py-3 ring ring-kumo-line",
    )
    .children(
      h.span
        .class("min-w-0 truncate text-sm text-kumo-default")
        .children("Production database"),
      InlineCopyText(h, {
        labels: {
          copyAction: "Copy database ID",
          copied: "Database ID copied",
        },
        children: "f86b3f10-32e9-4db7-ae95-84a1b2c3d4e5",
      }),
    );

/** Display rich content while copying its underlying value. */
export const InlineCopyTextRichContentDemo = <M>(h: Html.H<M>) =>
  InlineCopyText(h, {
    value: "f86b3f10-32e9-4db7-ae95-84a1b2c3d4e5",
    variant: "body",
    labels: { copyAction: "Copy database ID", copied: "Database ID copied" },
    children: h.span.children("Database ID: ", h.strong.children("f86b3f10…")),
  });
