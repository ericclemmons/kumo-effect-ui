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
import { DEMOS_DIR } from "../src/paths.ts";
import {
  candidateDemoSources,
  DOCS_BLOCKS_DIR,
  PORT_DEMOS_DIR,
  demoAliases,
  demoDedupe,
  demoOxc,
  demoPlugins,
  referenceDemoSources,
} from "../src/demos.ts";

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

const kumoDir = path.join(here, "../node_modules/@cloudflare/kumo");
const portDir = path.join(here, "../../kumo-effect/src");

/** Names the Effect UI port renders now, read from its fixture renderer (not from an old run). */
function portedNames(): Set<string> {
  const file = path.join(portDir, "fixtures/render.ts");
  if (!fs.existsSync(file)) return new Set();
  const names = [
    ...fs
      .readFileSync(file, "utf8")
      .matchAll(/^\s+"?([A-Z][A-Za-z]*)(?:\.[A-Za-z]+)?"?:/gm),
  ].map((m) => m[1]!);
  return new Set(names);
}

// Artifacts files that are data, types or helpers, not parts a user sees.
const NOT_PARTS =
  /^(artifacts|artifacts-(context|data|refs|shared|tokens|types|utils|file-glyphs)|file-tree-model)$/;

export interface InventoryItem {
  name: string;
  kind: "component" | "chart" | "block" | "block part";
  category: string;
  ported: boolean;
  /** Fixtures in the inventory, and registry demos that have none yet (with why). */
  fixtures: number;
  skippedDemos: Array<{ index: number; reason: string }>;
}

/** Every component, chart, block and block part in the installed @cloudflare/kumo, with port status. */
function inventory(): { kumoVersion: string; items: InventoryItem[] } {
  const registry = readJson(registryFile) ?? {};
  const kumoVersion = readJson(path.join(kumoDir, "package.json"))?.version;
  const fixtures = readJson(fixturesFile() ?? "") as
    | {
        fixtures: Array<{ component: string }>;
        skipped: Array<{ component: string; index: number; reason: string }>;
      }
    | undefined;
  const port = portedNames();
  const results = (readJson(path.join(runDir(), "results.json")) ??
    []) as Array<{ component: string; status: string }>;
  // Ported: the port has a renderer for it (some are registered as a `<Name>…Demo`
  // wrapper), or its fixtures rendered in the last official run.
  const ported = {
    has: (name: string) =>
      port.has(name) ||
      [...port].some((key) => key.startsWith(name) && key.endsWith("Demo")) ||
      results.some((r) => r.component === name && r.status !== "missing"),
  };
  const count = (name: string) =>
    fixtures?.fixtures.filter((f) => f.component === name).length ?? 0;
  const skipped = (name: string) =>
    (fixtures?.skipped ?? [])
      .filter((s) => s.component === name)
      .map(({ index, reason }) => ({ index, reason }));
  const items: InventoryItem[] = [];
  for (const [name, entry] of Object.entries<any>(registry.components ?? {}))
    items.push({
      name,
      kind: entry.category === "Data Visualization" ? "chart" : "component",
      category: entry.category,
      ported: ported.has(name),
      fixtures: count(name),
      skippedDemos: skipped(name),
    });
  for (const [name, entry] of Object.entries<any>(registry.blocks ?? {})) {
    items.push({
      name,
      kind: "block",
      category: entry.category,
      ported: ported.has(name),
      fixtures: count(name),
      skippedDemos: skipped(name),
    });
    // A block's parts, from its published source (for example Artifacts › repo-browser).
    const dir = path.join(
      kumoDir,
      "dist/blocks-source",
      name.replace(/[A-Z]/g, (c, i) => `${i ? "-" : ""}${c.toLowerCase()}`),
    );
    if (!fs.existsSync(dir)) continue;
    const portBlock = path.join(portDir, "blocks", path.basename(dir));
    for (const file of fs.readdirSync(dir).sort()) {
      const base = file.replace(/\.tsx?$/, "");
      if (NOT_PARTS.test(base) || !file.endsWith(".tsx")) continue;
      const part = base.replace(/^artifacts-/, "");
      if (
        part === path.basename(dir) ||
        items.some((i) => i.name === `${name} › ${part}`)
      )
        continue;
      items.push({
        name: `${name} › ${part}`,
        kind: "block part",
        category: entry.category,
        ported: [`${base}.ts`, `${part}.ts`].some((f) =>
          fs.existsSync(path.join(portBlock, f)),
        ),
        fixtures: 0,
        skippedDemos: [],
      });
    }
  }
  return { kumoVersion, items };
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
    inventory: inventory(),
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
      ...referenceDemoSources,
      `@import "@cloudflare/kumo/styles/tailwind";`,
      `@import "tailwindcss";`,
      ...shared,
    ].join("\n") + "\n",
  );
  fs.writeFileSync(
    path.join(here, "render/candidate.css"),
    [
      ...candidateDemoSources,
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
  // rAF callbacks see a still clock too: animations driven by the frame
  // timestamp delta (GlobeMap's autoRotate) would otherwise turn by however
  // long each side took to render.
  const raf = globalThis.requestAnimationFrame.bind(globalThis);
  globalThis.requestAnimationFrame = (callback) => raf(() => callback(0));
  // Math.random: one stream per calling function, named by the function names
  // on the top of the stack (no file or line), all restarted before each fixture
  // (frame.ts). The two sides' demos mirror each other, so a demo's
  // \`buildSeriesData\` draws the same numbers on both. Framework calls (Effect's
  // Hash.random) get streams of their own and can't shift the demo's. The
  // capture script's per-site streams include file paths, which never match
  // across sides.
  const streams = new Map();
  globalThis.__parityReseed = () => streams.clear();
  Math.random = () => {
    const key = (new Error().stack || "")
      .split("\\n")
      .slice(2, 5)
      .map((line) => (/^\\s*at (?:async )?([^\\s(]+) \\(/.exec(line) || [])[1] || "?")
      .join("|");
    let seed = streams.get(key);
    if (seed === undefined) {
      seed = 42;
      for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 4294967296;
    }
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    streams.set(key, seed);
    return seed / 4294967296;
  };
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
                // Vitest Browser Mode rewrites `import()` (lazy `$demo` loads) to go
                // through this runner global, which only its tester frame defines.
                children: `globalThis.__vitest_browser_runner__ ??= { wrapDynamicImport: (f) => f() };\n${INIT_SCRIPT}\n${FROZEN_CLOCK}`,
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
  plugins: [parityData(), renderSides(), ...demoPlugins(), tailwindcss()],
  oxc: demoOxc,
  resolve: {
    alias: [
      ...demoAliases,
      // PARITY_CANDIDATE (or no port at all) swaps in another module, unbundled.
      ...(bundledCandidate
        ? []
        : [
            {
              find: "@kumo-effect/kumo/parity",
              replacement:
                candidate?.module ??
                path.join(here, "../apps/candidate/stub.ts"),
            },
          ]),
    ],
    dedupe: demoDedupe,
  },
  optimizeDeps: {
    entries: [
      path.join(here, "index.html"),
      path.join(here, "render/*.html"),
      // `$demo` files load lazily, so the startup scan never saw their imports
      // (shiki languages, react-markdown, echarts…): crawl them up front, or Vite
      // optimizes them mid-run and reloads, leaving pages with two Reacts.
      // (ArtifactsDemo's Markdown pipeline resolves only from the docs package,
      // so `include` can't name it.)
      path.join(DEMOS_DIR, "**/*.tsx"),
      path.join(DOCS_BLOCKS_DIR, "**/*.tsx"),
      path.join(PORT_DEMOS_DIR, "**/*.ts"),
    ],
    include: [
      ...(bundledCandidate ? ["@kumo-effect/kumo/parity"] : []),
      "@cloudflare/kumo",
      "@phosphor-icons/react",
      "react",
      "react-dom",
      "react-dom/client",
      // `$demo` imports, found only once a demo loads. A dep discovered mid-run
      // re-optimizes and reloads, and a page caught in it gets a second React
      // ("Cannot read properties of null (reading 'useState')").
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@cloudflare/kumo/code",
      "@phosphor-icons/react/dist/ssr",
      "echarts",
      "echarts/charts",
      "echarts/components",
      "echarts/core",
      "echarts/features",
      "echarts/renderers",
      ...[
        "cn",
        "d3-geo",
        "effect",
        "effect/ui",
        "effect/ui/html",
        "effect/ui/kit",
      ].map((dep) => `@kumo-effect/kumo > ${dep}`),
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
