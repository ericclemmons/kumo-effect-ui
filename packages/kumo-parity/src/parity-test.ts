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
  const { status } = spawnSync(cmd, args, {
    cwd: PACKAGE_DIR,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (status) process.exit(status);
};
if (
  !fs.existsSync(CACHE_DIR) ||
  !fs.readdirSync(CACHE_DIR).some((f) => /^fixtures-.*\.json$/.test(f))
)
  run("node", [path.join("src", "cli.ts"), "--fixtures-only"]);
const ui = vitestArgs.includes("--ui");
run(
  "vp",
  [
    "test",
    ...(ui ? [] : ["run"]),
    "--config",
    "vitest.config.ts",
    ...vitestArgs,
  ],
  {
    PARITY_COMPONENTS: components,
  },
);
