import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { Icon, isIconData } from "../../icons/icon.ts";
import { isLink } from "../link/link.ts";
import {
  BannerAction,
  type BannerActionSize,
  resolveBannerAction,
} from "./banner-action.ts";

export type {
  BannerActionProps,
  BannerActionSize,
  BannerActionVariant,
} from "./banner-action.ts";

/** Structural base styles applied to all banners; size-specific spacing/alignment lives in `KUMO_BANNER_VARIANTS.size`. */
export const KUMO_BANNER_BASE_STYLES = "flex w-full";

/** Banner variant definitions mapping style options to their Tailwind classes and descriptions. */
export const KUMO_BANNER_VARIANTS = {
  variant: {
    default: {
      classes: "bg-kumo-info-tint text-kumo-info",
      iconClasses: "fill-kumo-info",
      description: "Informational banner for general messages",
    },
    alert: {
      classes: "bg-kumo-warning-tint text-kumo-warning",
      iconClasses: "fill-kumo-warning",
      description: "Warning banner for cautionary messages",
    },
    error: {
      classes: "bg-kumo-danger-tint text-kumo-danger",
      iconClasses: "fill-kumo-danger",
      description: "Error banner for critical issues",
    },
    secondary: {
      classes: "bg-kumo-contrast/5 text-kumo-default/70",
      iconClasses: "fill-kumo-interact",
      description: "Neutral banner for secondary messages",
    },
  },
  size: {
    base: {
      classes: "items-start gap-3 rounded-lg px-4 py-3 text-base",
      description: "Default banner size",
    },
    sm: {
      classes: "items-center gap-2 rounded-md px-3 py-2 text-sm",
      description: "Compact banner for dialogs and tight spaces",
    },
  },
} as const;

export const KUMO_BANNER_DEFAULT_VARIANTS = {
  variant: "default",
  size: "base",
} as const;

export type KumoBannerVariant = keyof typeof KUMO_BANNER_VARIANTS.variant;
export type KumoBannerSize = keyof typeof KUMO_BANNER_VARIANTS.size;

const BANNER_SIZE_PARTS: Record<
  KumoBannerSize,
  { row: string; icon: string; description: string; action: BannerActionSize }
> = {
  base: {
    row: "gap-3",
    icon: "h-[1.375em]",
    description: "text-sm",
    action: "sm",
  },
  sm: {
    row: "gap-2",
    icon: "h-[1.25em]",
    description: "text-sm",
    action: "xs",
  },
};

export interface KumoBannerVariantsProps {
  /** @default "default" */
  readonly variant?: KumoBannerVariant | undefined;
  /** @default "base" */
  readonly size?: KumoBannerSize | undefined;
}

export function bannerVariants({
  variant = KUMO_BANNER_DEFAULT_VARIANTS.variant,
  size = KUMO_BANNER_DEFAULT_VARIANTS.size,
}: KumoBannerVariantsProps = {}) {
  return cn(
    KUMO_BANNER_BASE_STYLES,
    resolveVariant(
      KUMO_BANNER_VARIANTS.variant,
      variant,
      KUMO_BANNER_DEFAULT_VARIANTS.variant,
    ).classes,
    resolveVariant(
      KUMO_BANNER_VARIANTS.size,
      size,
      KUMO_BANNER_DEFAULT_VARIANTS.size,
    ).classes,
  );
}

/** Banner props. Mirrors `@cloudflare/kumo`'s `BannerProps`. */
export interface BannerProps<M> extends CommonProps, KumoBannerVariantsProps {
  readonly icon?: Children<M> | undefined;
  readonly title?: string | undefined;
  readonly description?: Children<M> | undefined;
  /**
   * CTA slot. Compact banners render a Kumo `Link` inline with the
   * description; other actions render at the trailing end. `Banner.Action`s
   * take the banner's variant and size.
   */
  readonly action?: Children<M> | undefined;
  /** @deprecated Use `title` and `description` instead. */
  readonly text?: string | undefined;
  /** @deprecated Use `title` and `description` instead. */
  readonly children?: Children<M> | undefined;
}

// React's `isValidElement`: one element, not text or a list.
const isElement = (value: unknown) =>
  (typeof value === "object" || typeof value === "function") &&
  value !== null &&
  !Array.isArray(value);

/** Full-width message bar for informational, warning, or error notices. */
const BannerRoot = <M>(h: Html.H<M>, props: BannerProps<M>) => {
  const {
    title,
    description,
    children,
    text,
    variant = KUMO_BANNER_DEFAULT_VARIANTS.variant,
    size = KUMO_BANNER_DEFAULT_VARIANTS.size,
    className,
    style,
  } = props;
  const variantConfig = resolveVariant(
    KUMO_BANNER_VARIANTS.variant,
    variant,
    KUMO_BANNER_DEFAULT_VARIANTS.variant,
  );
  const sizeParts = BANNER_SIZE_PARTS[size];
  const icon = isIconData(props.icon) ? Icon(h, props.icon) : props.icon;
  const action = resolveBannerAction(h, props.action, {
    variant,
    size: sizeParts.action,
  }) as any;
  const isCompact = size === "sm";
  const hasInlineLinkAction = isCompact && isLink(action);

  let root = h.div
    .class(cn(bannerVariants({ variant, size }), className))
    .attrs(passThrough(props));
  if (style) root = root.style(style);

  if (title || description) {
    const inlineAction = () =>
      h.span
        .class("ml-1.5 [&_[data-kumo-component=Link]]:inline")
        .children(action);
    return root.children(
      icon
        ? h.span
            .class(
              cn(
                "flex shrink-0 items-center",
                sizeParts.icon,
                variantConfig.iconClasses,
              ),
            )
            .children(icon as any)
        : null,
      h.div
        .class(
          cn(
            "flex min-w-0 flex-1 items-center justify-between",
            sizeParts.row,
            !title && "pt-px",
          ),
        )
        .children(
          isCompact
            ? h.div
                .class("flex min-w-0 flex-wrap items-baseline gap-x-1.5")
                .children(
                  title
                    ? h.span
                        .class("leading-snug font-medium")
                        .children(
                          title,
                          !description && hasInlineLinkAction
                            ? inlineAction()
                            : null,
                        )
                    : null,
                  description
                    ? h.span
                        .class(cn(sizeParts.description, "leading-snug"))
                        .children(
                          description as any,
                          hasInlineLinkAction ? inlineAction() : null,
                        )
                    : null,
                )
            : h.div
                .class("flex flex-col gap-0.5")
                .children(
                  title
                    ? h.p.class("leading-snug font-medium").children(title)
                    : null,
                  description
                    ? h.div
                        .class(cn(sizeParts.description, "leading-snug"))
                        .children(
                          isElement(description)
                            ? (description as any)
                            : h.p.children(description as any),
                        )
                    : null,
                ),
          !hasInlineLinkAction && action != null
            ? h.div.class("flex shrink-0 items-center gap-2").children(action)
            : null,
        ),
    );
  }

  const value = children ?? text;
  return root.children(
    icon
      ? h.span
          .class(cn("shrink-0", variantConfig.iconClasses))
          .children(icon as any)
      : null,
    isElement(value) ? (value as any) : h.p.children((value ?? null) as any),
  );
};

/** Full-width message bar with an optional trailing CTA slot (`Banner.Action`). */
export const Banner = Object.assign(BannerRoot, { Action: BannerAction });
