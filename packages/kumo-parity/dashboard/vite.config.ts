// Live parity dashboard: `pnpm --filter @kumo-effect/parity dashboard`.
//
// Serves the report named by PARITY_REPORT (default: ../.live). That is either
// one `pnpm parity` output directory, or a live root written by `src/live.ts`
// (`latest.json` points at the newest finished run, `status.json` says what is
// being scored now). When either changes, the page reloads its data in place.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin, type UserConfig } from "vite-plus";
import { findCandidate } from "../src/apps.ts";
import { FIXED_TIME, INIT_SCRIPT } from "../src/capture.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(
  process.env.PARITY_REPORT ?? path.join(here, "../.live"),
);
const registryFile = path.join(
  here,
  "../node_modules/@cloudflare/kumo/ai/component-registry.json",
);

const readJson = (file: string): any =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : undefined;

/** The finished run to show: the live root's latest run, or the root itself. */
function runDir(): string {
  const latest = readJson(path.join(root, "latest.json"));
  return latest?.dir ? path.resolve(root, latest.dir) : root;
}

/** Results of `pnpm parity:test`, newest per state, from .vitest-parity/*.json. */
function vitestResults() {
  const dir = path.join(here, "../.vitest-parity");
  if (!fs.existsSync(dir)) return [];
  const byKey = new Map<string, any>();
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
    const file = readJson(path.join(dir, name));
    for (const r of file?.results ?? [])
      byKey.set(`${r.fixtureId}|${r.theme}|${r.viewport}`, {
        ...r,
        finishedAt: file.finishedAt,
      });
  }
  return [...byKey.values()];
}

function data() {
  const dir = runDir();
  for (const name of ["summary.json", "results.json"])
    if (!fs.existsSync(path.join(dir, name)))
      throw new Error(
        `${path.join(dir, name)} is missing: this is not a finished parity run. Run \`node src/live.ts\` or \`pnpm parity --all-images --out ${dir}\`.`,
      );
  const summary = readJson(path.join(dir, "summary.json"));
  const results = readJson(path.join(dir, "results.json"));
  if (!results.length) throw new Error(`${dir}/results.json has no results.`);
  if (/self-check/.test(String(summary.candidate)))
    throw new Error(`${dir} is a reference self-check, not a candidate run.`);
  const registry = readJson(registryFile) ?? {};
  return {
    dir,
    writtenAt: fs.statSync(path.join(dir, "summary.json")).mtime.toISOString(),
    latest: readJson(path.join(root, "latest.json")),
    status: readJson(path.join(root, "status.json")),
    summary,
    results,
    vitest: vitestResults(),
    registry: [
      ...Object.keys(registry.components ?? {}),
      ...Object.keys(registry.blocks ?? {}),
    ],
  };
}

/** The newest fixture inventory: the shown run's copy, else the newest in .cache. */
function fixturesFile(): string | undefined {
  const fromRun = path.join(runDir(), "fixtures.json");
  if (fs.existsSync(fromRun)) return fromRun;
  const cache = path.join(here, "../.cache");
  const [newest] = fs.existsSync(cache)
    ? fs
        .readdirSync(cache)
        .filter((name) => /^fixtures-.*\.json$/.test(name))
        .map((name) => path.join(cache, name))
        .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)
    : [];
  return newest;
}

const candidate = findCandidate();
/**
 * The default port (`@kumo-effect/kumo/parity`) is pre-bundled: unbundled it is
 * ~800 modules per iframe, which exhausts the browser's request limit.
 */
const bundledCandidate = !!candidate && !process.env.PARITY_CANDIDATE;

/**
 * Each side's Tailwind entry, written at startup (absolute paths): the React
 * side exactly as the oracle's reference app, the Effect side from its
 * `./parity.css` export.
 */
function writeSideCss() {
  const kumoDir = fs.realpathSync(
    path.join(here, "../node_modules/@cloudflare/kumo"),
  );
  const fixtures = fixturesFile();
  const shared = [
    ...(fixtures ? [`@source ${JSON.stringify(fixtures)};`] : []),
    `@import "./frame.css";`,
  ];
  fs.writeFileSync(
    path.join(here, "render/reference.css"),
    [
      `@source ${JSON.stringify(path.join(kumoDir, "dist/**/*.{js,jsx,ts,tsx}"))};`,
      `@import "@cloudflare/kumo/styles/tailwind";`,
      `@import "tailwindcss";`,
      ...shared,
    ].join("\n") + "\n",
  );
  fs.writeFileSync(
    path.join(here, "render/candidate.css"),
    [
      candidate?.css
        ? `@import ${JSON.stringify(candidate.css)};`
        : `@import "tailwindcss";`,
      ...shared,
    ].join("\n") + "\n",
  );
}

/** Both sides: the Effect UI parity entry, and the oracle's deterministic init script. */
/** `Date` stands still at FIXED_TIME on both sides (the oracle's Playwright clock does the same). */
const FROZEN_CLOCK = `(() => {
  const fixed = ${FIXED_TIME.getTime()};
  const RealDate = Date;
  class FrozenDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [fixed])); }
    static now() { return fixed; }
  }
  globalThis.Date = FrozenDate;
})();`;

function renderSides(): Plugin {
  return {
    name: "parity-render-sides",
    configureServer(server) {
      if (!bundledCandidate) return;
      // The pre-bundled port doesn't hot-reload: re-bundle when its source changes.
      const src = path.join(path.dirname(candidate!.module), "/");
      server.watcher.add(src);
      let timer: NodeJS.Timeout | undefined;
      server.watcher.on("change", (file) => {
        if (!path.resolve(file).startsWith(src)) return;
        server.config.logger.info(
          `Effect UI changed (${path.relative(src, file)}): re-bundling`,
        );
        clearTimeout(timer);
        timer = setTimeout(() => void server.restart(true), 300);
      });
    },
    transformIndexHtml: (html, ctx) =>
      ctx.path.includes("/render/")
        ? {
            html,
            tags: [
              {
                tag: "script",
                children: `${INIT_SCRIPT}\n${FROZEN_CLOCK}`,
                injectTo: "head-prepend",
              },
            ],
          }
        : html,
  };
}

function parityData(): Plugin {
  return {
    name: "parity-data",
    configureServer(server) {
      fs.mkdirSync(root, { recursive: true });
      server.watcher.add(root);
      fs.mkdirSync(path.join(here, "../.vitest-parity"), { recursive: true });
      server.watcher.add(path.join(here, "../.vitest-parity"));
      const changed = (file: string) => {
        if (
          (/(latest|status|summary)\.json$/.test(file) &&
            path.resolve(file).startsWith(root)) ||
          path.resolve(file).startsWith(path.join(here, "../.vitest-parity"))
        )
          server.ws.send({ type: "custom", event: "parity:update" });
      };
      server.watcher.on("add", changed);
      server.watcher.on("change", changed);
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://x");
        if (url.pathname === "/api/data") {
          try {
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify(data()));
          } catch (error) {
            // Never an empty page that reads as "not ported": the client shows this error.
            res.statusCode = 503;
            res.end(
              JSON.stringify({
                error: (error as Error).message,
                status: readJson(path.join(root, "status.json")),
              }),
            );
          }
          return;
        }
        if (url.pathname === "/fixtures.json") {
          const file = fixturesFile();
          if (!file) {
            res.statusCode = 404;
            return void res.end("no fixtures: run pnpm parity --fixtures-only");
          }
          res.setHeader("content-type", "application/json");
          return void fs.createReadStream(file).pipe(res);
        }
        next();
      });
    },
  };
}

writeSideCss();

/** Plugins and resolution shared with the Vitest Browser Mode harness (vitest.config.ts). */
export const renderConfig: UserConfig = {
  plugins: [parityData(), renderSides(), tailwindcss()],
  resolve: {
    // PARITY_CANDIDATE (or no port at all) swaps in another module, unbundled.
    alias: bundledCandidate
      ? {}
      : {
          "@kumo-effect/kumo/parity":
            candidate?.module ?? path.join(here, "../apps/candidate/stub.ts"),
        },
  },
  optimizeDeps: {
    entries: [path.join(here, "index.html"), path.join(here, "render/*.html")],
    include: [
      ...(bundledCandidate ? ["@kumo-effect/kumo/parity"] : []),
      "@cloudflare/kumo",
      "@phosphor-icons/react",
      "react",
      "react-dom/client",
      "modern-screenshot",
      "pixelmatch",
    ],
  },
};

export default defineConfig({
  root: here,
  ...renderConfig,
  build: {
    rollupOptions: {
      input: {
        main: path.join(here, "index.html"),
        reference: path.join(here, "render/reference.html"),
        candidate: path.join(here, "render/candidate.html"),
      },
    },
  },
  server: { port: Number(process.env.PORT ?? 4520), strictPort: true },
});
