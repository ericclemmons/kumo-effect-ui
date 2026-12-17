import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";

const LAYER_CARD_SURFACE_CLASSES =
  "overflow-hidden rounded-lg bg-kumo-base shadow-xs ring ring-kumo-line";
const LAYER_CARD_LAYERED_ROOT_CLASSES =
  "flex w-full flex-col overflow-hidden rounded-lg bg-kumo-elevated text-base ring ring-kumo-hairline";
// Sections are flex items of the layered root. Keep their natural height when
// the root is height-capped (e.g. inside Dialog); `overflow-hidden` would
// otherwise let them shrink and clip. Override per section with `flex-1 min-h-0`.
const LAYER_CARD_SECONDARY_CLASSES =
  "-my-2 flex shrink-0 items-center gap-2 bg-kumo-elevated p-4 text-base font-medium text-kumo-subtle";
const LAYER_CARD_PRIMARY_CLASSES =
  "relative flex shrink-0 flex-col gap-2 overflow-hidden rounded-lg bg-kumo-base p-4 pr-3 text-inherit no-underline ring ring-kumo-fill";

/** LayerCard variant definitions (currently empty, reserved for future additions). */
export const KUMO_LAYER_CARD_VARIANTS = {} as const;
export const KUMO_LAYER_CARD_DEFAULT_VARIANTS = {} as const;
export interface KumoLayerCardVariantsProps {}

export function layerCardVariants(_props: KumoLayerCardVariantsProps = {}) {
  return cn(LAYER_CARD_SURFACE_CLASSES);
}

// React's LayerCard checks `child.type`; here sections register the builder
// they return, so the root can tell a layered card from a plain surface.
const sections = new WeakSet<object>();

const hasLayerCardSections = (children: unknown): boolean => {
  if (Array.isArray(children)) return children.some(hasLayerCardSections);
  return (
    (typeof children === "object" || typeof children === "function") &&
    children !== null &&
    sections.has(children)
  );
};

/** LayerCard props. Mirrors `@cloudflare/kumo`'s `LayerCardProps`. */
export interface LayerCardProps<M> extends CommonProps {
  readonly children?: Children<M> | undefined;
  /** The element to render instead of a `<div>`, such as `h.section`. */
  readonly render?: any;
  /** Forces the layered treatment when sections are wrapped in other nodes. */
  readonly layered?: boolean | undefined;
}

export type LayerCardSectionProps<M> = Omit<
  LayerCardProps<M>,
  "render" | "layered"
>;

const Root = <M>(h: Html.H<M>, props: LayerCardProps<M> = {}) => {
  const { children, className, render, style } = props;
  const layered = props.layered ?? hasLayerCardSections(children);
  let el = (render ?? h.div)
    .class(
      cn(
        layered ? LAYER_CARD_LAYERED_ROOT_CLASSES : layerCardVariants(),
        className,
      ),
    )
    .attrs(passThrough(props));
  if (style) el = el.style(style);
  return el.children(children ?? null) as typeof h.div;
};

const section =
  (classes: string) =>
  <M>(h: Html.H<M>, props: LayerCardSectionProps<M> = {}) => {
    let el = h.div
      .class(cn(classes, props.className))
      .attrs(passThrough(props));
    if (props.style) el = el.style(props.style);
    const built = el.children(props.children ?? null);
    sections.add(built);
    return built;
  };

/**
 * Card container for both simple surfaces and layered layouts. Render
 * children directly for a single-surface card, or use `LayerCard.Secondary`
 * and `LayerCard.Primary` for the layered card treatment.
 */
export const LayerCard = Object.assign(Root, {
  Primary: section(LAYER_CARD_PRIMARY_CLASSES),
  Secondary: section(LAYER_CARD_SECONDARY_CLASSES),
});
