// Port of kumo-docs-astro/src/components/demos/ButtonDemo.tsx.
import { Button, LinkButton } from "@kumo-effect/kumo";
import { ArrowSquareOutIcon } from "@kumo-effect/kumo/icons/ArrowSquareOut";
import { PlusIcon } from "@kumo-effect/kumo/icons/Plus";
import type { Html } from "effect/ui/html";

export const ButtonBasicDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-2")
    .children(
      Button(h, { variant: "secondary", children: "Button" }),
      Button(h, {
        variant: "secondary",
        shape: "square",
        icon: PlusIcon,
        "aria-label": "Add",
      }),
    );

export const ButtonPrimaryDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "primary", children: "Primary" });

export const ButtonSecondaryDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "secondary", children: "Secondary" });

export const ButtonGhostDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "ghost", children: "Ghost" });

export const ButtonDestructiveDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "destructive", children: "Destructive" });

export const ButtonOutlineDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "outline", children: "Outline" });

export const ButtonSecondaryDestructiveDemo = <M>(h: Html.H<M>) =>
  Button(h, {
    variant: "secondary-destructive",
    children: "Secondary Destructive",
  });

export const ButtonSizesDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-3")
    .children(
      Button(h, { size: "xs", variant: "secondary", children: "Extra Small" }),
      Button(h, { size: "sm", variant: "secondary", children: "Small" }),
      Button(h, { size: "base", variant: "secondary", children: "Base" }),
      Button(h, { size: "lg", variant: "secondary", children: "Large" }),
    );

export const ButtonWithIconDemo = <M>(h: Html.H<M>) =>
  Button(h, {
    variant: "secondary",
    icon: PlusIcon,
    children: "Create Worker",
  });

export const ButtonIconOnlyDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap items-center gap-3")
    .children(
      Button(h, {
        variant: "secondary",
        shape: "square",
        icon: PlusIcon,
        "aria-label": "Add item",
      }),
      Button(h, {
        variant: "secondary",
        shape: "circle",
        icon: PlusIcon,
        "aria-label": "Add item",
      }),
    );

export const ButtonLoadingDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "primary", loading: true, children: "Loading..." });

export const ButtonDisabledDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "secondary", disabled: true, children: "Disabled" });

export const ButtonUsageDemo = <M>(h: Html.H<M>) =>
  Button(h, { variant: "secondary", children: "Click me" });

/** Title tooltips on enabled, icon-only, and disabled buttons. */
export const ButtonTitleDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-center gap-3").children(
    Button(h, {
      variant: "secondary",
      title: "Create a new Worker",
      children: "Create Worker",
    }),
    Button(h, {
      variant: "secondary",
      shape: "square",
      icon: PlusIcon,
      "aria-label": "Add item",
      title: "Add item",
    }),
    Button(h, {
      variant: "secondary",
      title: "You need edit access to create a Worker",
      disabled: true,
      children: "Create Worker",
    }),
  );

/** LinkButton for navigation actions that should look like buttons. */
export const ButtonLinkAsButtonDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-center gap-3").children(
    LinkButton(h, {
      href: "/components/link",
      variant: "secondary",
      children: "Read Link docs",
    }),
    LinkButton(h, {
      href: "https://developers.cloudflare.com",
      variant: "ghost",
      icon: ArrowSquareOutIcon,
      external: true,
      children: "Cloudflare Docs",
    }),
  );

/** A title tooltip on an enabled LinkButton. */
export const ButtonLinkTooltipDemo = <M>(h: Html.H<M>) =>
  LinkButton(h, {
    href: "/components/link",
    variant: "secondary",
    title: "Opens the Link component docs",
    children: "Read Link docs",
  });

/** The disabled LinkButton, including a title tooltip explaining why. */
export const ButtonDisabledLinkDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-center gap-3").children(
    LinkButton(h, {
      href: "/components/link",
      variant: "secondary",
      disabled: true,
      children: "Disabled link",
    }),
    LinkButton(h, {
      href: "/components/link",
      variant: "secondary",
      disabled: true,
      title: "You need edit access to continue",
      children: "Disabled with tooltip",
    }),
  );
