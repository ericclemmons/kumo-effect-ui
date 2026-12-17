import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { scopedKey } from "../../utils/scoped-key.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

/** SkeletonLine variant definitions mapping variant names to their root classes and descriptions. */
export const KUMO_SKELETON_LINE_VARIANTS = {
  variant: {
    default: {
      classes: "skeleton-line",
      description: "Flat grey bar with a sliding shimmer",
    },
    sketch: {
      classes: "relative h-2 w-(--skeleton-width)",
      description:
        "Wireframe-style bar: rounded fill with a sliding shimmer, a 1px outline, and construction strokes that overshoot each corner by 4px",
    },
  },
} as const;

export const KUMO_SKELETON_LINE_DEFAULT_VARIANTS = {
  variant: "default",
} as const;

export type KumoSkeletonLineVariant =
  keyof typeof KUMO_SKELETON_LINE_VARIANTS.variant;

/** Edge strokes drawn under the sketch variant's outline. */
const SKETCH_STROKE = "absolute bg-kumo-fill";

// On the server, values come from a hash of the element's stable id.
const seeded = (seed: string) => {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++)
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507);
    state = Math.imul(state ^ (state >>> 13), 3266489909);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
};

// In the browser, each line draws from Math.random once, in render order,
// as React's `useMemo` does per mount; later renders reuse the draw.
const drawnById = new Map<
  string,
  { range: string; width: number; duration: string; delay: string }
>();

export interface SkeletonLineProps {
  /** @default "default" */
  readonly variant?: KumoSkeletonLineVariant | undefined;
  readonly minWidth?: number | undefined;
  readonly maxWidth?: number | undefined;
  readonly minDuration?: number | undefined;
  readonly maxDuration?: number | undefined;
  readonly minDelay?: number | undefined;
  readonly maxDelay?: number | undefined;
  readonly blockHeight?: string | number | undefined;
  readonly className?: string | undefined;
}

/** Placeholder bar with a shimmer, shown while content loads. */
export const SkeletonLine = <M>(
  h: Html.H<M>,
  props: SkeletonLineProps = {},
) => {
  const {
    variant = KUMO_SKELETON_LINE_DEFAULT_VARIANTS.variant,
    minWidth = 30,
    maxWidth = 100,
    minDuration = 1.3,
    maxDuration = 1.7,
    minDelay = 0,
    maxDelay = 0.5,
    blockHeight,
    className,
  } = props;
  const id = h.id(scopedKey(h, "skeleton-line", "skeleton-line"));
  const range = `${minWidth},${maxWidth},${minDuration},${maxDuration},${minDelay},${maxDelay}`;
  let drawn = drawnById.get(id);
  if (drawn?.range !== range) {
    const random = typeof window === "undefined" ? seeded(id) : Math.random;
    drawn = {
      range,
      width: Math.floor(random() * (maxWidth - minWidth + 1) + minWidth),
      duration: (random() * (maxDuration - minDuration) + minDuration).toFixed(
        2,
      ),
      delay: (random() * (maxDelay - minDelay) + minDelay).toFixed(2),
    };
    drawnById.set(id, drawn);
  }
  const { width, duration, delay } = drawn;

  const lineStyle = {
    "--skeleton-width": `${width}%`,
    "--shimmer-duration": `${duration}s`,
    "--shimmer-delay": `${delay}s`,
  } as Html.Style;

  const rootClasses = resolveVariant(
    KUMO_SKELETON_LINE_VARIANTS.variant,
    variant,
    KUMO_SKELETON_LINE_DEFAULT_VARIANTS.variant,
  ).classes;

  const line =
    variant === "sketch"
      ? h.div
          .class(cn(rootClasses, className))
          .style(lineStyle)
          .attr("data-variant", "sketch")
          .children(
            // Fill with the same sliding highlight as the default variant.
            h.div
              .class(
                "absolute inset-0 overflow-hidden rounded-lg bg-kumo-recessed",
              )
              .children(
                h.div.class(
                  "absolute inset-0 animate-[shimmer_var(--shimmer-duration,1.5s)_var(--shimmer-delay,0s)_infinite_ease-in-out] bg-linear-to-r from-transparent via-kumo-contrast/8 to-transparent motion-reduce:animate-none",
                ),
              ),
            // Construction strokes along each edge, 4px past every corner.
            h.div.class(cn(SKETCH_STROKE, "-inset-x-1 top-0 h-px")),
            h.div.class(cn(SKETCH_STROKE, "-inset-x-1 bottom-0 h-px")),
            h.div.class(cn(SKETCH_STROKE, "-inset-y-1 left-0 w-px")),
            h.div.class(cn(SKETCH_STROKE, "-inset-y-1 right-0 w-px")),
            // Rounded outline, last so it sits above the strokes.
            h.div.class(
              "absolute inset-0 rounded-lg border border-kumo-interact",
            ),
          )
      : h.div.class(cn(rootClasses, className)).style(lineStyle);

  if (blockHeight !== undefined) {
    const height =
      typeof blockHeight === "number" ? `${blockHeight}px` : blockHeight;
    return h.div.class("flex items-center").style({ height }).children(line);
  }
  return line;
};
