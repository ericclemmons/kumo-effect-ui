// Vite setup for `$demo` fixtures (fixtures/spec.ts), shared by the oracle's
// app builds (src/apps.ts) and the dashboard and Vitest (dashboard/vite.config.ts).
//
// Reference: the real React demo from kumo-docs-astro, with `@cloudflare/kumo`
// resolved to this package's npm copy. Candidate: the Effect UI port's demo
// from kumo-effect-docs, loaded by `@kumo-effect/kumo/parity`.
import fs from "node:fs";
import path from "node:path";
import type { Alias, Plugin } from "vite";
import { worldGeoJsonPlugin } from "../../kumo-effect-docs/plugins/world-geojson.ts";
import { DEMOS_DIR, PACKAGE_DIR, REPO_DIR } from "./paths.ts";

const DOCS_SRC = path.join(REPO_DIR, "packages/kumo-docs-astro/src");
/** kumo-docs-astro block sources the demos import as `../kumo/...`. */
export const DOCS_BLOCKS_DIR = path.join(DOCS_SRC, "components/kumo");
export const PORT_DEMOS_DIR = path.join(
  REPO_DIR,
  "packages/kumo-effect-docs/src/demos",
);
const kumoDir = () =>
  fs.realpathSync(path.join(PACKAGE_DIR, "node_modules/@cloudflare/kumo"));

/** Every `.tsx` demo file, keyed like `DemoNode.props.file` (`Chart/ChartDemo`). */
function demoFiles(): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".tsx"))
        files.set(
          path
            .relative(DEMOS_DIR, full)
            .replace(/\.tsx$/, "")
            .split(path.sep)
            .join("/"),
          full,
        );
    }
  };
  walk(DEMOS_DIR);
  return files;
}

const virtualModule = (id: string, load: () => string): Plugin => ({
  name: `kumo-parity:${id}`,
  resolveId: (source) => (source === id ? `\0${id}` : undefined),
  load: (loaded) => (loaded === `\0${id}` ? load() : undefined),
});

/** Plugins both sides need to load demos. */
export function demoPlugins(): Plugin[] {
  return [
    // `{ "Chart/ChartDemo": () => import(".../ChartDemo.tsx") }`: one lazy chunk per demo file.
    virtualModule("virtual:kumo-parity-demos", () => {
      const entries = [...demoFiles()].map(
        ([key, file]) =>
          `  ${JSON.stringify(key)}: () => import(${JSON.stringify(file)}),`,
      );
      return `export const demos = {\n${entries.join("\n")}\n};\n`;
    }),
    // kumo-docs-astro's virtual modules, from the npm copy's registry.
    virtualModule("virtual:kumo-registry", () => {
      const read = (file: string) =>
        fs.existsSync(path.join(kumoDir(), file))
          ? fs.readFileSync(path.join(kumoDir(), file), "utf8")
          : "";
      const json = read("ai/component-registry.json") || "{}";
      return `export const kumoRegistryMarkdown = ${JSON.stringify(read("ai/component-registry.md"))};\nexport const kumoRegistryJson = ${json};\n`;
    }),
    virtualModule(
      "virtual:kumo-colors",
      () => "export const kumoColors = [];\n",
    ),
    worldGeoJsonPlugin(),
  ];
}

/**
 * `~/...` is kumo-docs-astro's `src/` (its tsconfig paths).
 * `@kumo-parity/port-demos` is the port's demos for `@kumo-effect/kumo/parity`'s
 * `import.meta.glob`: a relative pattern would resolve from the prebundled copy.
 */
export const demoAliases: Alias[] = [
  { find: /^~\//, replacement: `${DOCS_SRC}/` },
  { find: "@kumo-parity/port-demos", replacement: PORT_DEMOS_DIR },
];

/**
 * Resolve these from the Vite root (this package), wherever the importer lives,
 * so kumo-docs-astro demos get the npm `@cloudflare/kumo`, not the workspace one.
 */
export const demoDedupe = [
  "@cloudflare/kumo",
  "@phosphor-icons/react",
  "echarts",
  "react",
  "react-dom",
];

/**
 * kumo-docs-astro inherits `jsx: "preserve"` from Astro's tsconfig, which Vite
 * would honour and leave the demos' JSX untransformed.
 */
export const demoOxc = {
  jsx: { runtime: "automatic", importSource: "react" },
} as const;

/** Tailwind `@source` lines for each side's demo sources. */
export const referenceDemoSources = [DEMOS_DIR, DOCS_BLOCKS_DIR].map(
  (dir) => `@source ${JSON.stringify(dir)};`,
);
export const candidateDemoSources = [
  `@source ${JSON.stringify(PORT_DEMOS_DIR)};`,
];
