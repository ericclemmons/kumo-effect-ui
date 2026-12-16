import tailwindcss from "@tailwindcss/vite";
import { plugin as effectUi } from "effect/ui/html/HtmlServerVite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [tailwindcss(), effectUi({ entry: "/src/entry.server.ts" })],
  // reference/ is a separate React app (pnpm reference).
  optimizeDeps: { entries: ["index.html"] },
  ssr: { noExternal: ["effect", "@kumo-effect/kumo"] },
  server: { watch: { ignored: ["**/dist/**"] } },
});
