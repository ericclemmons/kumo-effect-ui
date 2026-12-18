import { Schema } from "effect";
import { Html } from "effect/ui/html";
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

const Drawn = Schema.Struct({
  width: Schema.Number,
  duration: Schema.String,
  delay: Schema.String,
});

const Range = {
  minWidth: Schema.Number,
  maxWidth: Schema.Number,
  minDuration: Schema.Number,
  maxDuration: Schema.Number,
  minDelay: Schema.Number,
  maxDelay: Schema.Number,
};

const draw = (r: {
  readonly minWidth: number;
  readonly maxWidth: number;
  readonly minDuration: number;
  readonly maxDuration: number;
  readonly minDelay: number;
  readonly maxDelay: number;
}) => ({
  width: Math.floor(Math.random() * (r.maxWidth - r.minWidth + 1) + r.minWidth),
  duration: (
    Math.random() * (r.maxDuration - r.minDuration) +
    r.minDuration
  ).toFixed(2),
  delay: (Math.random() * (r.maxDelay - r.minDelay) + r.minDelay).toFixed(2),
});

const rangeKey = (r: Parameters<typeof draw>[0]) =>
  `${r.minWidth},${r.maxWidth},${r.minDuration},${r.maxDuration},${r.minDelay},${r.maxDelay}`;

// A range that changes after mount draws again, as React's `useMemo` deps do.
const redrawn = new Map<string, ReturnType<typeof draw>>();

/**
 * Draws from Math.random once per line, in render order, as React's
 * `useMemo` does. The draw is the Model, so a server-rendered line keeps the
 * server's values on hydration, as React keeps the server's style attribute.
 */
const KumoSkeletonLine = Html.component({
  name: "KumoSkeletonLine",
  props: Schema.Struct({
    ...Range,
    variant: Schema.String,
    className: Schema.optional(Schema.String),
    height: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({ range: Schema.String, drawn: Drawn }),
  message: Schema.Never,
  restore: false,
}).make({
  init: ($) => ({ range: rangeKey($.props), drawn: draw($.props) }),
  update: ($) => $,
  view: (h, model) => {
    const { variant, className, height } = h.props;
    const range = rangeKey(h.props);
    let drawn = model.drawn;
    if (model.range !== range) {
      const key = `${h.id("skeleton-line")}|${range}`;
      drawn = redrawn.get(key) ?? draw(h.props);
      redrawn.set(key, drawn);
    }
    const { width, duration, delay } = drawn;
    const lineStyle = {
      "--skeleton-width": `${width}%`,
      "--shimmer-duration": `${duration}s`,
      "--shimmer-delay": `${delay}s`,
    } as Html.Style;

    const rootClasses = resolveVariant(
      KUMO_SKELETON_LINE_VARIANTS.variant,
      variant as KumoSkeletonLineVariant,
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

    return height === undefined
      ? line
      : h.div.class("flex items-center").style({ height }).children(line);
  },
});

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
  return KumoSkeletonLine(h, {
    key: scopedKey(h, "skeleton-line", "skeleton-line"),
    props: {
      minWidth,
      maxWidth,
      minDuration,
      maxDuration,
      minDelay,
      maxDelay,
      variant,
      ...(className !== undefined && { className }),
      ...(blockHeight !== undefined && {
        height:
          typeof blockHeight === "number" ? `${blockHeight}px` : blockHeight,
      }),
    },
  });
};
