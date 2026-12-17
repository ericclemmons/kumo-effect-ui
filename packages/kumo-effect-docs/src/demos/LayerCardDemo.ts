import { Button, Icon, LayerCard } from "@kumo-effect/kumo";
import { ArrowRightIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const LayerCardDemo = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    children: [
      LayerCard.Secondary(h, {
        className: "flex items-center justify-between",
        children: [
          h.div.children("Next Steps"),
          Button(h, {
            variant: "ghost",
            size: "sm",
            shape: "square",
            "aria-label": "Go to next steps",
            children: Icon(h, ArrowRightIcon, { size: 16 }),
          }),
        ],
      }),
      LayerCard.Primary(h, { children: "Get started with Kumo" }),
    ],
  });

export const LayerCardBasicDemo = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "w-[250px]",
    children: [
      LayerCard.Secondary(h, { children: "Getting Started" }),
      LayerCard.Primary(h, {
        children: h.p
          .class("text-sm text-kumo-subtle")
          .children("Quick start guide for new users"),
      }),
    ],
  });

export const LayerCardSurfaceDemo = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "w-[250px] p-4",
    children: h.p
      .class("text-sm text-kumo-subtle")
      .children("Quick start guide for new users"),
  });

/** Pass HTML attributes like `data-testid` to `Primary` and `Secondary` for testing. */
export const LayerCardTestIdDemo = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "w-[250px]",
    children: [
      LayerCard.Secondary(h, {
        "data-testid": "card-header",
        children: "Getting Started",
      }),
      LayerCard.Primary(h, {
        "data-testid": "card-body",
        children: h.p
          .class("text-sm text-kumo-subtle")
          .children("Quick start guide for new users"),
      }),
    ],
  });

export const LayerCardMultipleDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex gap-4").children(
    LayerCard(h, {
      className: "w-[200px]",
      children: [
        LayerCard.Secondary(h, { children: "Components" }),
        LayerCard.Primary(h, {
          children: h.p.class("text-sm").children("Browse all components"),
        }),
      ],
    }),
    LayerCard(h, {
      className: "w-[200px]",
      children: [
        LayerCard.Secondary(h, { children: "Examples" }),
        LayerCard.Primary(h, {
          children: h.p.class("text-sm").children("View code examples"),
        }),
      ],
    }),
  );
