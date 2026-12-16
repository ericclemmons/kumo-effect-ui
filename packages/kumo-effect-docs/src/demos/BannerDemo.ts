import { Banner, Icon, Link, Text } from "@kumo-effect/kumo";
import { InfoIcon, WarningCircleIcon, WarningIcon, XIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

/** Shows all banner variants with structured title and description. */
export const BannerVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-full space-y-3")
    .children(
      Banner(h, {
        icon: Icon(h, InfoIcon, { weight: "fill" }),
        title: "Update available",
        description: "A new version is ready to install.",
      }),
      Banner(h, {
        icon: Icon(h, WarningIcon, { weight: "fill" }),
        variant: "alert",
        title: "Session expiring",
        description: "Your session will expire in 5 minutes.",
      }),
      Banner(h, {
        icon: Icon(h, WarningCircleIcon, { weight: "fill" }),
        variant: "error",
        title: "Save failed",
        description: "We couldn't save your changes. Please try again.",
      }),
      Banner(h, {
        icon: Icon(h, InfoIcon, { weight: "fill" }),
        variant: "secondary",
        title: "Maintenance scheduled",
        description: "This service will be unavailable for 10 minutes.",
      }),
    );

/** Default informational banner with title and description. */
export const BannerDefaultDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, InfoIcon, { weight: "fill" }),
    title: "Update available",
    description: "A new version is ready to install.",
  });

/** Alert banner for warnings that need attention. */
export const BannerAlertDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, WarningIcon, { weight: "fill" }),
    variant: "alert",
    title: "Session expiring",
    description: "Your session will expire in 5 minutes.",
  });

/** Error banner for critical issues. */
export const BannerErrorDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, WarningCircleIcon, { weight: "fill" }),
    variant: "error",
    title: "Save failed",
    description: "We couldn't save your changes. Please try again.",
  });

/** Neutral secondary banner for contextual messages. */
export const BannerSecondaryDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, InfoIcon, { weight: "fill" }),
    variant: "secondary",
    title: "Maintenance scheduled",
    description: "This service will be unavailable for 10 minutes.",
  });

/** Banner with title only (no description). */
export const BannerTitleOnlyDemo = <M>(h: Html.H<M>) =>
  Banner(h, { icon: Icon(h, InfoIcon, { weight: "fill" }), title: "Your changes have been saved." });

/** Banner with custom icon and structured content. */
export const BannerWithIconDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, WarningIcon, { weight: "fill" }),
    variant: "alert",
    title: "Review required",
    description: "Please review your billing information before proceeding.",
  });

/** Banner with custom content in description. */
export const BannerCustomContentDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, InfoIcon, { weight: "fill" }),
    title: "Custom content supported",
    description: Text(h, {
      DANGEROUS_className: "text-inherit",
      children: ["This banner supports ", h.strong.children("custom content"), " with Text."],
    }),
  });

const dismissAction = <M>(h: Html.H<M>) =>
  Banner.Action(h, { variant: "ghost", icon: XIcon, "aria-label": "Dismiss" });

/** Banner with action buttons: CTA and dismissable. */
export const BannerWithActionDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-full space-y-3")
    .children(
      Banner(h, {
        icon: Icon(h, InfoIcon, { weight: "fill" }),
        title: "Update available",
        description: "A new version is ready to install.",
        action: [Banner.Action(h, { children: "Update" }), dismissAction(h)],
      }),
      Banner(h, {
        variant: "error",
        icon: Icon(h, WarningCircleIcon, { weight: "fill" }),
        title: "Save failed",
        description: "We couldn't save your changes. Please try again.",
        action: [Banner.Action(h, { children: "Retry" }), dismissAction(h)],
      }),
      Banner(h, {
        variant: "alert",
        icon: Icon(h, WarningCircleIcon, { weight: "fill" }),
        title: "Save failed",
        description: "We couldn't save your changes. Please try again.",
        action: [Banner.Action(h, { children: "Retry" }), dismissAction(h)],
      }),
      Banner(h, {
        variant: "secondary",
        icon: Icon(h, WarningCircleIcon, { weight: "fill" }),
        title: "Save failed",
        description: "We couldn't save your changes. Please try again.",
        action: [Banner.Action(h, { children: "Retry" }), dismissAction(h)],
      }),
    );

/** Banner with multiple action buttons. */
export const BannerWithActionsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-full space-y-3")
    .children(
      Banner(h, {
        icon: Icon(h, WarningIcon, { weight: "fill" }),
        variant: "error",
        title: "Your account is 90 days past due.",
        description: "Pay now to avoid interruption.",
        action: [
          Banner.Action(h, { children: "Pay now" }),
          Banner.Action(h, { variant: "secondary", children: "Go to billing" }),
        ],
      }),
    );

/** Banner actions rendered as links. */
export const BannerWithLinksDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, WarningIcon, { weight: "fill" }),
    variant: "alert",
    title: "Review your payment method",
    description: "Add a credit or debit card directly in Billing to continue.",
    action: [
      Banner.Action(h, {
        variant: "secondary",
        href: "https://developers.cloudflare.com/billing/",
        external: true,
        children: "View docs",
      }),
      Banner.Action(h, { href: "https://dash.cloudflare.com/", children: "Manage payments" }),
    ],
  });

/* Accent-aware CTAs via the `Banner.Action` compound. */
export const BannerActionCompoundDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-full space-y-3")
    .children(
      Banner(h, {
        icon: Icon(h, InfoIcon, { weight: "fill" }),
        title: "Update available",
        description: "A new version is ready to install.",
        action: [Banner.Action(h, { children: "Update" }), dismissAction(h)],
      }),
      Banner(h, {
        variant: "alert",
        icon: Icon(h, WarningIcon, { weight: "fill" }),
        title: "Session expiring",
        description: "Your session will expire in 5 minutes.",
        action: [Banner.Action(h, { children: "Extend" }), dismissAction(h)],
      }),
      Banner(h, {
        variant: "error",
        icon: Icon(h, WarningCircleIcon, { weight: "fill" }),
        title: "Save failed",
        description: "We couldn't save your changes. Please try again.",
        action: [Banner.Action(h, { children: "Retry" }), dismissAction(h)],
      }),
      Banner(h, {
        variant: "secondary",
        icon: Icon(h, InfoIcon, { weight: "fill" }),
        title: "Heads up",
        description: "This is a secondary informational banner.",
        action: [Banner.Action(h, { children: "Got it" }), dismissAction(h)],
      }),
    );

/** Compact `size="sm"` banner for dialogs and other tight spaces. */
export const BannerCompactDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    size: "sm",
    description: "A DNS record for puppies.cloudflare.dev already exists in this zone.",
    action: Link(h, { href: "#", children: "Manage DNS for puppies.cloudflare.dev" }),
  });

/** Compact banner with a trailing CTA. */
export const BannerCompactWithCtaDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    size: "sm",
    description: "A DNS record for puppies.cloudflare.dev already exists in this zone.",
    action: [Banner.Action(h, { children: "Manage DNS" }), Banner.Action(h, { variant: "ghost", children: Icon(h, XIcon) })],
  });

/** Compact banner without an action. */
export const BannerCompactWithoutActionDemo = <M>(h: Html.H<M>) =>
  Banner(h, {
    size: "sm",
    description: "A DNS record for puppies.cloudflare.dev already exists in this zone.",
  });

/** Legacy banner using children prop (backwards compatible). */
export const BannerLegacyDemo = <M>(h: Html.H<M>) =>
  Banner(h, { icon: Icon(h, InfoIcon), children: "This is a simple banner using children." });
