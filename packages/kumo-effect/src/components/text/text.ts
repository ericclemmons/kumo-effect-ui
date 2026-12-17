import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type PassThroughAttributes,
  passThrough,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

/** Text variant and size definitions mapping names to their Tailwind classes. */
export const KUMO_TEXT_VARIANTS = {
  variant: {
    heading: {
      classes: "text-lg font-semibold",
      description: "Heading text (16px by default, 20px at large size)",
    },
    /** @deprecated Use `heading` and set `size` and `as` explicitly. */
    heading1: {
      classes: "text-3xl font-semibold",
      description:
        "Deprecated large heading for page titles; use heading instead",
    },
    /** @deprecated Use `heading` and set `size` and `as` explicitly. */
    heading2: {
      classes: "text-2xl font-semibold",
      description:
        "Deprecated medium heading for section titles; use heading instead",
    },
    /** @deprecated Use `heading` and set `size` and `as` explicitly. */
    heading3: {
      classes: "text-lg font-semibold",
      description:
        "Deprecated small heading for subsections; use heading instead",
    },
    body: { classes: "text-kumo-default", description: "Default body text" },
    secondary: {
      classes: "text-kumo-subtle",
      description: "Muted text for secondary information",
    },
    success: { classes: "text-kumo-link", description: "Success state text" },
    error: { classes: "text-kumo-danger", description: "Error state text" },
    mono: { classes: "font-mono", description: "Monospace text for code" },
    "mono-secondary": {
      classes: "font-mono text-kumo-subtle",
      description: "Muted monospace text",
    },
  },
  size: {
    xs: { classes: "text-xs", description: "Extra small text" },
    sm: { classes: "text-sm", description: "Small text" },
    base: { classes: "text-base", description: "Default text size" },
    lg: { classes: "text-lg", description: "Large text" },
  },
} as const;

export const KUMO_TEXT_DEFAULT_VARIANTS = {
  variant: "body",
  size: "base",
} as const;

export const KUMO_TEXT_STYLING = {
  fontSizes: { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, "2xl": 24, "3xl": 30 },
  fontWeights: { normal: 400, medium: 500, semibold: 600 },
  baseColor: "text-kumo-default",
  variantColors: {
    body: "text-kumo-default",
    secondary: "text-kumo-subtle",
    success: "text-kumo-link",
    error: "text-kumo-danger",
    mono: "text-kumo-default",
    "mono-secondary": "text-kumo-subtle",
  },
  fontFamilies: { default: "sans-serif", mono: "monospace" },
} as const;

export type KumoTextVariant = keyof typeof KUMO_TEXT_VARIANTS.variant;
export type KumoTextSize = keyof typeof KUMO_TEXT_VARIANTS.size;

const isDeprecatedHeadingVariant = (variant: KumoTextVariant) =>
  variant === "heading1" || variant === "heading2" || variant === "heading3";

const isMono = (variant: KumoTextVariant) =>
  variant === "mono" || variant === "mono-secondary";

function resolveTextSizeClasses(variant: KumoTextVariant, size: KumoTextSize) {
  if (variant === "heading") return size === "lg" ? "text-xl" : "";
  if (isDeprecatedHeadingVariant(variant)) return "";
  if (isMono(variant)) {
    // Monospace fonts need to be 1pt smaller than body text to optically match.
    return size === "lg"
      ? KUMO_TEXT_VARIANTS.size.base.classes
      : KUMO_TEXT_VARIANTS.size.sm.classes;
  }
  return resolveVariant(
    KUMO_TEXT_VARIANTS.size,
    size,
    KUMO_TEXT_DEFAULT_VARIANTS.size,
  ).classes;
}

export interface KumoTextVariantsProps {
  readonly variant?: KumoTextVariant | undefined;
  readonly size?: KumoTextSize | undefined;
}

export function textVariants({
  variant = KUMO_TEXT_DEFAULT_VARIANTS.variant,
  size = KUMO_TEXT_DEFAULT_VARIANTS.size,
}: KumoTextVariantsProps = {}) {
  return cn(
    resolveVariant(
      KUMO_TEXT_VARIANTS.variant,
      variant,
      KUMO_TEXT_DEFAULT_VARIANTS.variant,
    ).classes,
    resolveTextSizeClasses(variant, size),
  );
}

/** Valid HTML elements for the Text component's `as` prop. */
export type TextElement =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p"
  | "span"
  | "label"
  | "dt"
  | "dd"
  | "li"
  | "figcaption"
  | "legend"
  | "pre"
  | "code"
  | "em"
  | "strong"
  | "small"
  | "abbr"
  | "time";

/** Text props. Mirrors `@cloudflare/kumo`'s `TextProps`. */
export interface TextProps<M>
  extends KumoTextVariantsProps, PassThroughAttributes {
  /** Whether to use bold font weight (only applies to body variants). */
  readonly bold?: boolean | undefined;
  /** Adds `truncate min-w-0`. */
  readonly truncate?: boolean | undefined;
  /** The element to render. Defaults to `<p>` for body variants, `<span>` otherwise. */
  readonly as?: TextElement | undefined;
  readonly children?: Children<M> | undefined;
  readonly DANGEROUS_className?: string | undefined;
  readonly DANGEROUS_style?: Html.Style | undefined;
  readonly id?: string | undefined;
  readonly title?: string | undefined;
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
}

/** Typography component for rendering text with consistent styling. */
export const Text = <M>(h: Html.H<M>, props: TextProps<M> = {}) => {
  const {
    variant = "body",
    bold = false,
    size = "base",
    truncate = false,
    children,
    DANGEROUS_className,
    DANGEROUS_style,
    as,
  } = props;
  const isCopy =
    variant === "body" ||
    variant === "secondary" ||
    variant === "success" ||
    variant === "error";
  const tag: TextElement =
    as ??
    (isMono(variant) ||
    variant === "heading" ||
    isDeprecatedHeadingVariant(variant)
      ? "span"
      : "p");
  let el = (h as any)[tag]
    .class(
      cn(
        "text-kumo-default",
        resolveVariant(
          KUMO_TEXT_VARIANTS.variant,
          variant,
          KUMO_TEXT_DEFAULT_VARIANTS.variant,
        ).classes,
        resolveTextSizeClasses(variant, size),
        isCopy && bold ? "font-medium" : "",
        truncate && "min-w-0 truncate",
        DANGEROUS_className,
      ),
    )
    .attrs({ ...passThrough(props), title: props.title });
  if (DANGEROUS_style) el = el.style(DANGEROUS_style);
  return el.children(children ?? null) as typeof h.span;
};
