// Before hydration, kumo-docs-astro's map islands are React's server HTML:
// the chart container sized to the map's aspect, without its ECharts mount.
import type { Html } from "effect/ui/html";

/**
 * The aspect Maps.ts gives a map without `height` or `aspectRatio`:
 * `projectedAspect(DEFAULT_PROJECTION, DEFAULT_BOUNDING_COORDS)`, which
 * doesn't depend on the GeoJSON. React's server HTML writes the number
 * as-is (the hydrated style reads `1.70488 / 1`).
 */
const DEFAULT_MAP_ASPECT = "1.704882492662874";

export const MapPlaceholder = <M>(h: Html.H<M>) =>
  h.div
    .class("w-full")
    .style({ aspectRatio: DEFAULT_MAP_ASPECT } as Html.Style);
