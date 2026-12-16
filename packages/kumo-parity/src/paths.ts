import path from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export const REPO_DIR = path.resolve(PACKAGE_DIR, "../..");
export const CACHE_DIR = path.join(PACKAGE_DIR, ".cache");
export const DEMOS_DIR = path.join(
  REPO_DIR,
  "packages/kumo-docs-astro/src/components/demos",
);
export const DEFAULT_OUT_DIR = path.join(PACKAGE_DIR, "report");
export const BASELINE_FILE = path.join(PACKAGE_DIR, "baseline.json");
