import { Text } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

const cardClass =
  "flex flex-col justify-end gap-1 rounded-lg border border-kumo-hairline bg-kumo-base p-4";

export const TextVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("grid w-full grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3")
    .children(
      h.div
        .class(cardClass)
        .children(
          Text(h, { variant: "heading", children: "Heading" }),
          Text(h, { variant: "mono-secondary", children: "text-lg (16px)" }),
        ),
      h.div.class(cardClass).children(
        Text(h, {
          variant: "heading",
          size: "lg",
          as: "h2",
          children: "Heading large",
        }),
        Text(h, { variant: "mono-secondary", children: "text-xl (20px)" }),
      ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { children: "Body" }),
          Text(h, { variant: "mono-secondary", children: "text-base (14px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { bold: true, children: "Body bold" }),
          Text(h, { variant: "mono-secondary", children: "text-base (14px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { size: "lg", children: "Body lg" }),
          Text(h, { variant: "mono-secondary", children: "text-lg (16px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { size: "sm", children: "Body sm" }),
          Text(h, { variant: "mono-secondary", children: "text-sm (13px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { size: "xs", children: "Body xs" }),
          Text(h, { variant: "mono-secondary", children: "text-xs (12px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { variant: "secondary", children: "Body secondary" }),
          Text(h, { variant: "mono-secondary", children: "text-base (14px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { variant: "mono", children: "Monospace" }),
          Text(h, { variant: "mono-secondary", children: "text-sm (13px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { variant: "mono", size: "lg", children: "Monospace lg" }),
          Text(h, { variant: "mono-secondary", children: "text-base (14px)" }),
        ),
      h.div.class(cardClass).children(
        Text(h, {
          variant: "mono-secondary",
          children: "Monospace secondary",
        }),
        Text(h, { variant: "mono-secondary", children: "text-sm (13px)" }),
      ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { variant: "success", children: "Success" }),
          Text(h, { variant: "mono-secondary", children: "text-base (14px)" }),
        ),
      h.div
        .class(cardClass)
        .children(
          Text(h, { variant: "error", children: "Error" }),
          Text(h, { variant: "mono-secondary", children: "text-base (14px)" }),
        ),
    );

export const TextTruncateDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-64 rounded-lg border border-kumo-hairline bg-kumo-base p-4")
    .children(
      Text(h, {
        truncate: true,
        children:
          "This is a long piece of text that will be truncated with an ellipsis when it overflows its container.",
      }),
    );
