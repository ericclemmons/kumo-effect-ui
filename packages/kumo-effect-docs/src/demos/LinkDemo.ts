import { Link } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const LinkBasicDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("grid gap-x-6 gap-y-4 text-base md:grid-cols-3")
    .children(
      Link(h, { href: "#", children: "Default inline link" }),
      Link(h, { href: "#", variant: "current", children: "Current color link" }),
      Link(h, { href: "#", variant: "plain", children: "Plain inline link" }),
    );

export const LinkInParagraphDemo = <M>(h: Html.H<M>) =>
  h.p
    .class("mx-auto max-w-md text-base leading-relaxed text-kumo-default")
    .children(
      "This is a paragraph with an ",
      Link(h, { href: "#", children: "inline link" }),
      " that flows naturally with the surrounding text. Links maintain proper underline offset for readability.",
    );

export const LinkExternalDemo = <M>(h: Html.H<M>) =>
  Link(h, {
    href: "https://cloudflare.com",
    target: "_blank",
    rel: "noopener noreferrer",
    className: "text-base",
    children: ["Visit Cloudflare ", Link.ExternalIcon(h)],
  });

export const LinkCurrentVariantDemo = <M>(h: Html.H<M>) =>
  h.p
    .class("text-base text-kumo-danger")
    .children(
      "This error message contains a ",
      Link(h, { href: "#", variant: "current", children: "link" }),
      " that inherits the red color from its parent.",
    );

export const LinkRenderDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col gap-x-6 gap-y-4 text-base md:flex-row")
    .children(
      Link(h, {
        render: h.a.attr("data-custom-router-link", "").attr("href", "/dashboard"),
        variant: "inline",
        children: "Dashboard (via render)",
      }),
      Link(h, {
        render: h.a.attrs({
          "data-custom-router-link": "",
          href: "https://developers.cloudflare.com",
          target: "_blank",
          rel: "noopener noreferrer",
        }),
        variant: "inline",
        children: ["Cloudflare Docs ", Link.ExternalIcon(h)],
      }),
    );
