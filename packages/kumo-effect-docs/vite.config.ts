import tailwindcss from "@tailwindcss/vite";
import { plugin as effectUi } from "effect/ui/html/HtmlServerVite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [tailwindcss(), effectUi({ entry: "/src/entry.server.ts" })],
  ssr: { noExternal: ["effect", "@kumo-effect/kumo"] },
  server: { watch: { ignored: ["**/dist/**"] } },
});
