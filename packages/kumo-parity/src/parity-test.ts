// `pnpm parity:test [Component[,Component…]] [--ui] [vitest args]`: Vitest Browser Mode
// parity tests. `--ui` opens Vitest UI in watch mode, which is the parity dashboard.
// Builds the fixture inventory first when it is missing.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { CACHE_DIR, PACKAGE_DIR } from "./paths.ts";

const [first, ...rest] = process.argv.slice(2);
const components = first && !first.startsWith("-") ? first : "";
const vitestArgs = components ? rest : process.argv.slice(2);
const run = (cmd: string, args: string[], env = {}) => {
  const { status, signal } = spawnSync(cmd, args, {
    cwd: PACKAGE_DIR,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (signal || status === null) process.exit(1);
  if (status) process.exit(status);
};
const newest = (dir: string): number =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .reduce(
      (max, entry) =>
        Math.max(
          max,
          entry.isDirectory()
            ? newest(path.join(dir, entry.name))
            : fs.statSync(path.join(dir, entry.name)).mtimeMs,
        ),
      0,
    );
// Rebuild the fixture inventory when it is missing or older than the fixture
// builder or the docs demos it reads, so a long-lived runner picks up new fixtures.
const inventory = fs.existsSync(CACHE_DIR)
  ? fs.readdirSync(CACHE_DIR).filter((f) => /^fixtures-.*\.json$/.test(f))
  : [];
const inventoryTime = Math.min(
  ...inventory.map((f) => fs.statSync(path.join(CACHE_DIR, f)).mtimeMs),
);
const fixtureSources = [
  path.join(PACKAGE_DIR, "fixtures"),
  path.join(PACKAGE_DIR, "..", "kumo-docs-astro", "src", "components", "demos"),
].filter((dir) => fs.existsSync(dir));
if (
  !inventory.length ||
  fixtureSources.some((dir) => newest(dir) > inventoryTime)
)
  run("node", [path.join("src", "cli.ts"), "--fixtures-only"]);
// Vite pre-bundles the port and never rebuilds it when its source changes, so
// drop the cache when any port source file is newer than it.
const viteCache = path.join(PACKAGE_DIR, "node_modules", ".vite");
if (
  fs.existsSync(viteCache) &&
  newest(path.join(PACKAGE_DIR, "..", "kumo-effect", "src")) >
    fs.statSync(viteCache).mtimeMs
)
  fs.rmSync(viteCache, { recursive: true, force: true });
const ui = vitestArgs.includes("--ui");
run(
  "vp",
  [
    "test",
    ...(ui ? ["--watch"] : ["run"]),
    "--config",
    "vitest.config.ts",
    ...vitestArgs,
  ],
  {
    PARITY_COMPONENTS: components,
  },
);
