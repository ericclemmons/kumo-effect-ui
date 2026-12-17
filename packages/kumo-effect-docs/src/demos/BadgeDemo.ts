import { Badge, Link } from "@kumo-effect/kumo";
import { CheckCircleIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const BadgeSemanticVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-2")
    .children(
      Badge(h, { variant: "primary", children: "Primary" }),
      Badge(h, { variant: "secondary", children: "Secondary" }),
      Badge(h, { variant: "error", children: "Error" }),
      Badge(h, { variant: "success", children: "Success" }),
      Badge(h, { variant: "warning", children: "Warning" }),
      Badge(h, { variant: "info", children: "Info" }),
      Badge(h, { variant: "outline", children: "Outline" }),
      Badge(h, { variant: "beta", children: "Beta" }),
    );

export const BadgeColorVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-2")
    .children(
      Badge(h, { variant: "neutral", children: "Neutral" }),
      Badge(h, { variant: "red", children: "Red" }),
      Badge(h, { variant: "green", children: "Green" }),
      Badge(h, { variant: "orange", children: "Orange" }),
      Badge(h, { variant: "teal", children: "Teal" }),
      Badge(h, { variant: "blue", children: "Blue" }),
      Badge(h, { variant: "purple", children: "Purple" }),
    );

export const BadgeInSentenceDemo = <M>(h: Html.H<M>) =>
  h.p
    .class("flex items-center gap-2")
    .children("Workers", Badge(h, { variant: "secondary", children: "New" }));

export const BadgeIconDemo = <M>(h: Html.H<M>) =>
  Badge(h, { icon: CheckCircleIcon, variant: "success", children: "Verified" });

export const BadgeLinkDemo = <M>(h: Html.H<M>) =>
  Link(h, {
    href: "/changelog",
    variant: "plain",
    children: Badge(h, { variant: "outline", children: "View changelog" }),
  });

export const BadgeDotDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-2")
    .children(
      Badge(h, { variant: "success", appearance: "dot", children: "Healthy" }),
      Badge(h, { variant: "warning", appearance: "dot", children: "Warning" }),
      Badge(h, { variant: "error", appearance: "dot", children: "Error" }),
      Badge(h, { variant: "neutral", appearance: "dot", children: "Neutral" }),
    );
