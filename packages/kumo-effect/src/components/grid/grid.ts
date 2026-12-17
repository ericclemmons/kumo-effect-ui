// Grid passes its `variant` and `mobileDivider` to its `GridItem` children
// through React context. A view function can't, so `GridItem` tags its
// builder and `Grid` draws it again with that context (see utils/compound.ts).
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  compoundOf,
  flattenChildren,
  tagCompound,
} from "../../utils/compound.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

/** Grid variant and gap definitions mapping layout names to their responsive Tailwind classes. */
export const KUMO_GRID_VARIANTS = {
  variant: {
    "2up": {
      classes: "grid-cols-1 md:grid-cols-2",
      description:
        "Grid items stack on small screens, display side-by-side on medium screens and up",
    },
    "side-by-side": {
      classes: "grid-cols-2",
      description: "Grid items always displayed side-by-side",
    },
    "2-1": {
      classes: "grid-cols-1 md:grid-cols-[2fr_1fr]",
      description:
        "Two-thirds / one-third split (66%/33%) on medium screens and up",
    },
    "1-2": {
      classes: "grid-cols-1 md:grid-cols-[1fr_2fr]",
      description:
        "One-third / two-thirds split (33%/66%) on medium screens and up",
    },
    "1-3up": {
      classes: "grid-cols-1 lg:grid-cols-3",
      description:
        "Grid items stack on small screens, expand to 3 across on large screens",
    },
    "3up": {
      classes: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
      description:
        "Grid items stack on small screens, 2 across on medium, 3 across on large",
    },
    "4up": {
      classes: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
      description:
        "Grid items stack on small screens, progressively increase columns at larger breakpoints",
    },
    "6up": {
      classes: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6",
      description: "Grid items start at 2 across, expand to 6 across on XL",
    },
    "1-2-4up": {
      classes: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
      description:
        "Grid items stack on small screens, 2 across on medium, 4 across on large",
    },
  },
  gap: {
    none: {
      classes: "gap-0",
      description: "No gap between grid items",
    },
    sm: {
      classes: "gap-3",
      description: "Small gap between grid items",
    },
    base: {
      classes: "gap-2 md:gap-6 lg:gap-8",
      description: "Default responsive gap between grid items",
    },
    lg: {
      classes: "gap-8",
      description: "Large gap between grid items",
    },
  },
} as const;

export const KUMO_GRID_DEFAULT_VARIANTS = {
  gap: "base",
} as const;

export type KumoGridVariant = keyof typeof KUMO_GRID_VARIANTS.variant;
export type KumoGridGap = keyof typeof KUMO_GRID_VARIANTS.gap;

/** Grid props. Mirrors `@cloudflare/kumo`'s `GridProps`. */
export interface GridProps<M> extends CommonProps {
  /** Grid items to render. */
  readonly children?: Children<M> | undefined;
  /** Show dividers between grid items on mobile (only works with `"4up"` variant). */
  readonly mobileDivider?: boolean | undefined;
  /** @default "base" */
  readonly gap?: KumoGridGap | undefined;
  /** Responsive column layout variant. */
  readonly variant?: KumoGridVariant | undefined;
}

/** GridItem props — a single cell within a Grid. */
export interface GridItemProps<M> extends CommonProps {
  readonly children?: Children<M> | undefined;
}

interface GridContext {
  readonly variant?: KumoGridVariant | undefined;
  readonly mobileDivider?: boolean | undefined;
}

export function gridVariants({
  variant,
  gap = KUMO_GRID_DEFAULT_VARIANTS.gap,
}: {
  variant?: KumoGridVariant | undefined;
  gap?: KumoGridGap | undefined;
} = {}) {
  return cn(
    "grid",
    variant &&
      resolveVariant(KUMO_GRID_VARIANTS.variant, variant, "2up").classes,
    resolveVariant(KUMO_GRID_VARIANTS.gap, gap, KUMO_GRID_DEFAULT_VARIANTS.gap)
      .classes,
  );
}

export function gridItemVariants({
  variant,
  mobileDivider,
}: {
  variant?: KumoGridVariant | undefined;
  mobileDivider?: boolean | undefined;
} = {}) {
  return cn(
    mobileDivider &&
      variant === "4up" &&
      "border-b border-kumo-hairline pb-8 md:border-b-0 md:pb-0",
  );
}

const withStyle = <B extends { style: (style: Html.Style) => B }>(
  builder: B,
  style: Html.Style | undefined,
) => (style ? builder.style(style) : builder);

const drawGridItem = <M>(
  h: Html.H<M>,
  props: GridItemProps<M>,
  context: GridContext,
) =>
  withStyle(
    h.div
      .attr("class", cn(gridItemVariants(context), props.className))
      .attrs(passThrough(props)),
    props.style,
  ).children(props.children as any);

/** A single cell within a `Grid`. */
export const GridItem = <M>(h: Html.H<M>, props: GridItemProps<M> = {}) =>
  tagCompound(drawGridItem(h, props, {}), "GridItem", props);

/**
 * Responsive CSS grid layout container with preset column configurations.
 *
 * ```ts
 * Grid(h, { variant: "2up", children: [GridItem(h, { children: "Left" }), GridItem(h, { children: "Right" })] })
 * ```
 */
export const Grid = <M>(h: Html.H<M>, props: GridProps<M> = {}) => {
  const {
    children,
    className,
    mobileDivider,
    gap = KUMO_GRID_DEFAULT_VARIANTS.gap,
    variant,
    style,
  } = props;
  const context: GridContext = { variant, mobileDivider };
  const drawn = flattenChildren(children).map((child) => {
    const compound = compoundOf(child);
    return compound?.kind === "GridItem"
      ? drawGridItem(h, compound.props, context)
      : child;
  });
  return withStyle(
    h.div
      .class(cn(gridVariants({ variant, gap }), className))
      .attrs(passThrough(props)),
    style,
  ).children(...(drawn as Array<any>));
};
