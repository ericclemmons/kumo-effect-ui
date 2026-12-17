import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { LayerCard, type LayerCardProps } from "../layer-card/layer-card.ts";

/** Surface color variant definitions. */
export const KUMO_SURFACE_VARIANTS = {
  color: {
    primary: { classes: "", description: "Primary surface color" },
    secondary: { classes: "", description: "Secondary surface color" },
  },
} as const;

export const KUMO_SURFACE_DEFAULT_VARIANTS = { color: "primary" } as const;

export type KumoSurfaceColor = keyof typeof KUMO_SURFACE_VARIANTS.color;

export interface KumoSurfaceVariantsProps {
  /** @default "primary" */
  readonly color?: KumoSurfaceColor | undefined;
}

export function surfaceVariants({
  color = KUMO_SURFACE_DEFAULT_VARIANTS.color,
}: KumoSurfaceVariantsProps = {}) {
  return resolveVariant(
    KUMO_SURFACE_VARIANTS.color,
    color,
    KUMO_SURFACE_DEFAULT_VARIANTS.color,
  ).classes;
}

/** @deprecated Use `LayerCard` instead. */
export interface SurfaceProps<M>
  extends LayerCardProps<M>, KumoSurfaceVariantsProps {
  /** @deprecated Use the `render` prop instead. */
  readonly as?: string | undefined;
}

/**
 * @deprecated Use `LayerCard` instead. Compatibility wrapper that preserves
 * the `Surface` API while delegating rendering and styling to `LayerCard`.
 */
export const Surface = <M>(h: Html.H<M>, props: SurfaceProps<M> = {}) => {
  const { color = "primary", className, render, as, ...rest } = props;
  return LayerCard(h, {
    ...rest,
    className: cn("overflow-visible rounded-none", className),
    render: render ?? (as ? (h as any)[as] : undefined),
    "data-surface-color": color,
    "data-deprecated": "surface",
  });
};
