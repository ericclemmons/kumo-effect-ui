import tailwindcss from "@tailwindcss/vite";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const kumo = createRequire(
  fileURLToPath(new URL("../../kumo/package.json", import.meta.url)),
);

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [tailwindcss()],
  resolve: {
    alias: [
      { find: /^react$/, replacement: kumo.resolve("react") },
      {
        find: /^react-dom\/client$/,
        replacement: kumo.resolve("react-dom/client"),
      },
      {
        find: /^@phosphor-icons\/react$/,
        replacement: kumo.resolve("@phosphor-icons/react"),
      },
    ],
    dedupe: ["react", "react-dom"],
  },
  server: { port: 4401, strictPort: true, fs: { allow: ["../../.."] } },
});
