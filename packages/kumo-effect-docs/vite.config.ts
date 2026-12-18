import tailwindcss from "@tailwindcss/vite";
import { plugin as effectUi } from "effect/ui/html/HtmlServerVite";
import { defineConfig } from "vite-plus";
import { fixClock } from "./plugins/fixed-clock.ts";
import { highlightPlugin } from "./plugins/highlight.ts";
import { kumoChangelogPlugin } from "./plugins/kumo-changelog.ts";
import { kumoColorsPlugin } from "./plugins/kumo-colors.ts";
import { registryPlugin } from "./plugins/registry.ts";
import { worldGeoJsonPlugin } from "./plugins/world-geojson.ts";

fixClock(process.env.KUMO_DOCS_NOW);

export default defineConfig({
  plugins: [
    highlightPlugin(),
    registryPlugin(),
    kumoColorsPlugin(),
    kumoChangelogPlugin(),
    worldGeoJsonPlugin(),
    tailwindcss(),
    effectUi({ entry: "/src/entry.server.ts" }),
  ],
  // reference/ is a separate React app (pnpm reference).
  optimizeDeps: { entries: ["index.html"] },
  ssr: { noExternal: ["effect", "@kumo-effect/kumo"] },
  server: { watch: { ignored: ["**/dist/**"] } },
  define: {
    __KUMO_VERSION__: JSON.stringify(
      (await import("../kumo/package.json", { with: { type: "json" } })).default
        .version,
    ),
  },
});
