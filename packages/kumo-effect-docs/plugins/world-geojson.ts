/**
 * `virtual:world-geojson`: the world GeoJSON kumo-docs-astro's `maps.astro`
 * fetches at build time and passes to its map demos, or `null` when the
 * fetch fails (the demos then render nothing, as there).
 */
import type { Plugin } from "vite";

const id = "virtual:world-geojson";
const resolvedId = `\0${id}`;
const url =
  "https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries.geo.json";

export const worldGeoJsonPlugin = (): Plugin => {
  let source: Promise<string> | undefined;
  return {
    name: "kumo-effect-docs:world-geojson",
    resolveId: (loaded) => (loaded === id ? resolvedId : undefined),
    load(loaded) {
      if (loaded !== resolvedId) return;
      source ??= fetch(url)
        .then(async (response) => {
          if (response.ok) return await response.text();
          this.warn(
            `Failed to fetch BubbleMap GeoJSON: ${response.status} ${response.statusText}`,
          );
          return "null";
        })
        .catch((error: unknown) => {
          this.warn(`Failed to fetch BubbleMap GeoJSON: ${String(error)}`);
          return "null";
        })
        .then((json) => `export default ${json};`);
      return source;
    },
  };
};
