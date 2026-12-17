import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { build, type Plugin } from "vite";
import {
  candidateDemoSources,
  demoAliases,
  demoDedupe,
  demoOxc,
  demoPlugins,
  referenceDemoSources,
} from "./demos.ts";
import { CACHE_DIR, PACKAGE_DIR, REPO_DIR } from "./paths.ts";

/** Copy the app sources into `dir` (under .cache) with the fixture file in each public dir. Imports resolve from this package's node_modules. */
function stageSources(dir: string, fixturesJson: string) {
  for (const sub of ["apps", "fixtures"]) {
    fs.rmSync(path.join(dir, sub), { recursive: true, force: true });
    fs.cpSync(path.join(PACKAGE_DIR, sub), path.join(dir, sub), {
      recursive: true,
    });
  }
  for (const app of ["reference", "candidate"]) {
    fs.mkdirSync(path.join(dir, "apps", app, "public"), { recursive: true });
    fs.copyFileSync(
      fixturesJson,
      path.join(dir, "apps", app, "public", "fixtures.json"),
    );
  }
}

/** Build the React reference app against the npm copy of @cloudflare/kumo in this package's node_modules. */
export async function buildReferenceApp(
  kumoDir: string,
  fixturesJson: string,
): Promise<string> {
  const dir = path.join(CACHE_DIR, "reference");
  fs.mkdirSync(dir, { recursive: true });
  stageSources(dir, fixturesJson);
  const root = path.join(dir, "apps", "reference");
  // Same setup the @cloudflare/kumo README gives Tailwind users, with the real path of the pnpm-linked package.
  const css = [
    `@source ${JSON.stringify(path.join(kumoDir, "dist/**/*.{js,jsx,ts,tsx}"))};`,
    `@source "./public/fixtures.json";`,
    `@source "./index.html";`,
    ...referenceDemoSources,
    `@import "@cloudflare/kumo/styles/tailwind";`,
    `@import "tailwindcss";`,
    `@import "../shared/page.css";`,
  ];
  fs.writeFileSync(path.join(root, "styles.css"), `${css.join("\n")}\n`);
  const outDir = path.join(dir, "dist");
  await build({
    root,
    logLevel: "error",
    configFile: false,
    // kumo-docs-astro's tsconfig sets `jsx: "preserve"` for Astro; demo .tsx files need the React transform.
    oxc: { jsx: { runtime: "automatic", importSource: "react" } },
    plugins: [...demoPlugins(), tailwindcss()],
    resolve: { alias: demoAliases, dedupe: demoDedupe },
    oxc: demoOxc,
    build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 100_000 },
  });
  return outDir;
}

export interface CandidateEntry {
  /** Absolute path of the candidate JS module (exports `mount`). */
  module: string;
  /** Absolute path of the candidate's Tailwind CSS entry, if any. */
  css?: string;
  label: string;
}

/**
 * Find the Effect UI port. Order: `PARITY_CANDIDATE` (path to a module),
 * then `packages/kumo-effect` exports `./parity` and `./parity.css`.
 */
export function findCandidate(): CandidateEntry | undefined {
  if (process.env.PARITY_CANDIDATE) {
    const module = path.resolve(process.env.PARITY_CANDIDATE);
    return {
      module,
      css:
        process.env.PARITY_CANDIDATE_CSS &&
        path.resolve(process.env.PARITY_CANDIDATE_CSS),
      label: module,
    };
  }
  const pkgDir = path.join(REPO_DIR, "packages", "kumo-effect");
  const pkgFile = path.join(pkgDir, "package.json");
  if (!fs.existsSync(pkgFile)) return undefined;
  const pkg = JSON.parse(fs.readFileSync(pkgFile, "utf8")) as {
    name: string;
    exports?: Record<string, unknown>;
  };
  const target = (key: string): string | undefined => {
    const entry = pkg.exports?.[key];
    const file =
      typeof entry === "string"
        ? entry
        : ((entry as Record<string, string> | undefined)?.["source"] ??
          (entry as Record<string, string> | undefined)?.["import"] ??
          (entry as Record<string, string> | undefined)?.["default"]);
    return file ? path.join(pkgDir, file) : undefined;
  };
  const module = target("./parity");
  if (!module || !fs.existsSync(module)) return undefined;
  const css = target("./parity.css");
  return {
    module,
    css: css && fs.existsSync(css) ? css : undefined,
    label: `${pkg.name}/parity`,
  };
}

export async function buildCandidateApp(
  fixturesJson: string,
  candidate: CandidateEntry | undefined,
): Promise<string> {
  const dir = path.join(CACHE_DIR, "candidate");
  fs.mkdirSync(dir, { recursive: true });
  stageSources(dir, fixturesJson);
  const root = path.join(dir, "apps", "candidate");
  const css = [
    `@source "./public/fixtures.json";`,
    `@source "./index.html";`,
    ...candidateDemoSources,
    candidate?.css
      ? `@import ${JSON.stringify(candidate.css)};`
      : `@import "tailwindcss";`,
    `@import "../shared/page.css";`,
  ];
  fs.writeFileSync(path.join(root, "styles.css"), `${css.join("\n")}\n`);
  const module = candidate?.module ?? path.join(root, "stub.ts");
  const virtual: Plugin = {
    name: "kumo-parity-candidate",
    resolveId: (id) =>
      id === "virtual:kumo-parity-candidate" ? module : undefined,
  };
  const outDir = path.join(dir, "dist");
  await build({
    root,
    logLevel: "error",
    configFile: false,
    // kumo-docs-astro's tsconfig sets `jsx: "preserve"` for Astro; demo .tsx files need the React transform.
    oxc: { jsx: { runtime: "automatic", importSource: "react" } },
    plugins: [virtual, ...demoPlugins(), tailwindcss()],
    resolve: { alias: demoAliases },
    build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 100_000 },
  });
  return outDir;
}
