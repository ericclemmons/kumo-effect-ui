import type { Html } from "effect/ui/html";
import { type IconProp, renderIconProp } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

/** Base styles applied to all badge variants. */
export const KUMO_BADGE_BASE_STYLES =
  "inline-flex w-fit flex-none shrink-0 items-center justify-self-start gap-1 rounded-full px-2 py-0.5 text-xs/4 font-medium whitespace-nowrap [a:hover_&]:ring [a:hover_&]:ring-current";

/** Badge variant definitions mapping variant names to their Tailwind classes and descriptions. */
export const KUMO_BADGE_VARIANTS = {
  variant: {
    primary: {
      classes: "bg-kumo-badge-inverted text-kumo-badge-inverted",
      description: "Primary badge",
    },
    secondary: {
      classes: "bg-kumo-badge-secondary text-kumo-badge-neutral-subtle",
      description: "Secondary badge",
    },
    error: {
      classes: "bg-kumo-danger-tint text-kumo-danger",
      description: "Error badge",
    },
    warning: {
      classes: "bg-kumo-warning-tint text-kumo-warning",
      description: "Warning badge",
    },
    success: {
      classes: "bg-kumo-success-tint text-kumo-success",
      description: "Success badge",
    },
    destructive: {
      classes: "bg-kumo-badge-red text-white",
      description: "Deprecated. Use red instead.",
    },
    info: {
      classes: "bg-kumo-info-tint text-kumo-info",
      description: "Info badge",
    },
    beta: {
      classes:
        "border border-dashed border-kumo-brand bg-transparent text-kumo-link",
      description: "Indicates beta or experimental features",
    },
    outline: {
      classes: "border border-kumo-fill bg-kumo-base text-kumo-default",
      description: "Bordered badge with base background",
    },
    red: { classes: "bg-kumo-badge-red text-white", description: "Red badge" },
    green: {
      classes: "bg-kumo-badge-green text-white",
      description: "Green badge",
    },
    neutral: {
      classes: "bg-kumo-badge-neutral text-white",
      description: "Neutral badge",
    },
    orange: {
      classes: "bg-kumo-badge-orange text-black",
      description: "Orange badge",
    },
    purple: {
      classes: "bg-kumo-badge-purple text-white",
      description: "Purple badge",
    },
    teal: {
      classes: "bg-kumo-badge-teal text-white",
      description: "Teal badge",
    },
    "teal-subtle": {
      classes: "bg-kumo-badge-teal-subtle text-kumo-badge-teal-subtle",
      description: "Subtle teal badge",
    },
    blue: {
      classes: "bg-kumo-badge-blue text-white",
      description: "Blue badge",
    },
  },
  appearance: {
    filled: {
      classes: "",
      description: "Filled badge with background color (default)",
    },
    dot: {
      classes:
        "gap-1.5 bg-transparent text-kumo-default ring ring-kumo-hairline",
      description: "Outlined badge with a colored circle dot indicating status",
    },
  },
  dotColor: {
    none: {
      classes: "",
      description:
        "No dot indicator (used when appearance is not dot, or variant has no dot color)",
    },
    success: {
      classes: "bg-kumo-success",
      description: "Green dot for success status",
    },
    warning: {
      classes: "bg-kumo-badge-orange",
      description: "Orange dot for warning status",
    },
    error: {
      classes: "bg-kumo-badge-red",
      description: "Red dot for error status",
    },
    neutral: {
      classes: "bg-kumo-badge-neutral",
      description: "Neutral dot for informational status",
    },
  },
} as const;

export const KUMO_BADGE_DEFAULT_VARIANTS = {
  variant: "primary",
  appearance: "filled",
  dotColor: "none",
} as const;

export type KumoBadgeVariant = keyof typeof KUMO_BADGE_VARIANTS.variant;
export type KumoBadgeAppearance = keyof typeof KUMO_BADGE_VARIANTS.appearance;
export type KumoBadgeDotColor = keyof typeof KUMO_BADGE_VARIANTS.dotColor;
export type BadgeVariant = KumoBadgeVariant;

export interface KumoBadgeVariantsProps {
  readonly variant?: KumoBadgeVariant | undefined;
  readonly appearance?: KumoBadgeAppearance | undefined;
}

export function badgeVariants({
  variant = KUMO_BADGE_DEFAULT_VARIANTS.variant,
  appearance = KUMO_BADGE_DEFAULT_VARIANTS.appearance,
}: KumoBadgeVariantsProps = {}) {
  const variantClasses = resolveVariant(
    KUMO_BADGE_VARIANTS.variant,
    variant,
    KUMO_BADGE_DEFAULT_VARIANTS.variant,
  ).classes;
  const appearanceClasses = resolveVariant(
    KUMO_BADGE_VARIANTS.appearance,
    appearance,
    KUMO_BADGE_DEFAULT_VARIANTS.appearance,
  ).classes;
  return cn(
    KUMO_BADGE_BASE_STYLES,
    appearance === "dot" ? "" : variantClasses,
    appearanceClasses,
  );
}

/** Badge props. Mirrors `@cloudflare/kumo`'s `BadgeProps`. */
export interface BadgeProps<M> extends KumoBadgeVariantsProps {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  /** Icon data or a view function. Rendered before children. Not shown on dot badges. */
  readonly icon?: IconProp<M> | undefined;
}

/** Small status label for categorizing or highlighting content. */
export const Badge = <M>(h: Html.H<M>, props: BadgeProps<M>) => {
  const {
    variant = KUMO_BADGE_DEFAULT_VARIANTS.variant,
    appearance = KUMO_BADGE_DEFAULT_VARIANTS.appearance,
    className,
    icon,
    children,
  } = props;
  const dotColor =
    appearance === "dot"
      ? resolveVariant(
          KUMO_BADGE_VARIANTS.dotColor,
          variant,
          KUMO_BADGE_DEFAULT_VARIANTS.dotColor,
        ).classes
      : "";
  const iconNode = renderIconProp(h, icon);
  return h.span
    .attr("data-kumo-component", "Badge")
    .class(
      cn(badgeVariants({ variant, appearance }), icon && "pl-1.5", className),
    )
    .children(
      dotColor
        ? h.span
            .attr("aria-hidden", "true")
            .class(cn("size-1.75 shrink-0 rounded-full", dotColor))
        : null,
      iconNode
        ? h.span
            .class(
              "flex h-lh w-3 shrink-0 items-center justify-center [&>svg]:size-3",
            )
            .children(iconNode)
        : null,
      (children ?? null) as any,
    );
};
