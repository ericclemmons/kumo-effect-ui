/**
 * `virtual:kumo-registry`: `packages/kumo/ai/component-registry.json`, the
 * file kumo-docs-astro's `PropsTable` reads. It is generated (gitignored), so
 * a missing file gives an empty registry and PropsTable shows its
 * "not found" message, as kumo-docs-astro would.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const id = "virtual:kumo-registry";
const resolvedId = `\0${id}`;
const registryPath = resolve(
  import.meta.dirname,
  "../../kumo/ai/component-registry.json",
);

export const registryPlugin = (): Plugin => ({
  name: "kumo-effect-docs:registry",
  resolveId: (source) => (source === id ? resolvedId : undefined),
  async load(loaded) {
    if (loaded !== resolvedId) return;
    if (!existsSync(registryPath)) {
      this.warn(
        "packages/kumo/ai/component-registry.json is missing; run `pnpm codegen` at the repo root",
      );
      return "export default { components: {}, blocks: {} };";
    }
    this.addWatchFile(registryPath);
    return `export default ${await readFile(registryPath, "utf8")};`;
  },
});
