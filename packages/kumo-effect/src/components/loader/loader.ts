import type { Html } from "effect/ui/html";
import { resolveVariant } from "../../utils/resolve-variant.ts";

/** Loader size variant definitions mapping sizes to their pixel values. */
export const KUMO_LOADER_VARIANTS = {
  size: {
    sm: { value: 16, description: "Small loader for inline use" },
    base: { value: 24, description: "Default loader size" },
    lg: { value: 32, description: "Large loader for prominent loading states" },
  },
} as const;

export const KUMO_LOADER_DEFAULT_VARIANTS = { size: "base" } as const;

export type KumoLoaderSize = keyof typeof KUMO_LOADER_VARIANTS.size;

export interface KumoLoaderVariantsProps {
  readonly size?: KumoLoaderSize | number | undefined;
}

export function loaderVariants({
  size = KUMO_LOADER_DEFAULT_VARIANTS.size,
}: KumoLoaderVariantsProps = {}): number {
  if (typeof size === "number") return size;
  return resolveVariant(
    KUMO_LOADER_VARIANTS.size,
    size,
    KUMO_LOADER_DEFAULT_VARIANTS.size,
  ).value;
}

export interface LoaderProps extends KumoLoaderVariantsProps {
  readonly className?: string | undefined;
  /** @default "Loading" */
  readonly "aria-label"?: string | undefined;
}

/**
 * Marks a Loader drawn without `size`, which InputGroup's addon sizes as
 * React's `cloneElement` does.
 */
export const UNSIZED_LOADER = Symbol.for("kumo/UnsizedLoader");

/** Animated circular spinner for indicating loading states. */
export const Loader = <M>(h: Html.H<M>, props: LoaderProps = {}) => {
  const size = String(loaderVariants(props));
  const circle = {
    cx: "12",
    cy: "12",
    r: "9.5",
    fill: "none",
    "stroke-width": "2",
    "stroke-linecap": "round",
  } as const;
  const svg = h.svg
    .attrs({
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      xmlns: "http://www.w3.org/2000/svg",
      stroke: "currentColor",
      role: "status",
      "aria-label": props["aria-label"] ?? "Loading",
    })
    .class(props.className)
    .children(
      h.circle.attrs(circle).children(
        h.el("animateTransform").attrs({
          attributeName: "transform",
          type: "rotate",
          from: "0 12 12",
          to: "360 12 12",
          dur: "2s",
          repeatCount: "indefinite",
        }),
        h.el("animate").attrs({
          attributeName: "stroke-dasharray",
          values: "0 150;42 150;42 150",
          keyTimes: "0;0.5;1",
          dur: "1.5s",
          repeatCount: "indefinite",
        }),
        h.el("animate").attrs({
          attributeName: "stroke-dashoffset",
          values: "0;-16;-59",
          keyTimes: "0;0.5;1",
          dur: "1.5s",
          repeatCount: "indefinite",
        }),
      ),
      h.circle.attrs({ ...circle, opacity: "0.1" }),
    );
  return props.size === undefined
    ? Object.assign(svg, { [UNSIZED_LOADER]: true })
    : svg;
};
