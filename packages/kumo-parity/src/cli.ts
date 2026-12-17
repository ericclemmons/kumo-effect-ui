import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { buildFixtures } from "../fixtures/build.ts";
import { THEMES, type Theme, type ViewportName } from "../fixtures/spec.ts";
import { buildCandidateApp, buildReferenceApp, findCandidate } from "./apps.ts";
import {
  DEFAULT_DOCS_REFERENCE,
  docsPaths,
  docsUnits,
  docsVersion,
} from "./docs.ts";
import {
  BASELINE_FILE,
  CACHE_DIR,
  DEFAULT_OUT_DIR,
  DEMOS_DIR,
} from "./paths.ts";
import { ensureReference, resolveKumoVersion } from "./reference.ts";
import { summarize, writeReport } from "./report.ts";
import { componentUnits, runUnits, type Unit } from "./run.ts";
import { serveStatic } from "./serve.ts";

const { values: args } = parseArgs({
  options: {
    component: { type: "string", multiple: true },
    suite: { type: "string", default: "all" },
    self: { type: "boolean", default: false },
    workers: { type: "string" },
    themes: { type: "string" },
    viewports: { type: "string" },
    out: { type: "string" },
    limit: { type: "string" },
    "fixtures-only": { type: "boolean", default: false },
    "all-images": { type: "boolean", default: false },
    "check-baseline": { type: "boolean", default: false },
    "update-baseline": { type: "boolean", default: false },
    "docs-reference": { type: "string" },
    "docs-candidate": { type: "string" },
  },
});

const list = (value: string | undefined) =>
  value
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const filters = (args.component ?? [])
  .flatMap((value) => list(value) ?? [])
  .map((value) => value.toLowerCase());
const matches = (component: string, id: string) =>
  !filters.length ||
  filters.some(
    (filter) =>
      component.toLowerCase() === filter ||
      id.startsWith(`${filter}--`) ||
      id === filter,
  );
const themes = (list(args.themes) as Theme[] | undefined) ?? THEMES;
const viewports = list(args.viewports) as ViewportName[] | undefined;
const outDir = path.resolve(args.out ?? DEFAULT_OUT_DIR);
const suites = args.suite === "all" ? ["components", "docs"] : [args.suite!];
const workers = Number(
  args.workers ?? Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2))),
);

const kumoVersion = await resolveKumoVersion();
console.log(`Reference: @cloudflare/kumo@${kumoVersion} (npm latest)`);
const kumoDir = ensureReference(kumoVersion);

const fixtureFile = buildFixtures({
  kumoExports: new Set(Object.keys(await import("@cloudflare/kumo"))),
  iconExports: new Set(Object.keys(await import("@phosphor-icons/react"))),
  kumoVersion,
  registryPath: path.join(kumoDir, "ai/component-registry.json"),
  demosDir: DEMOS_DIR,
});
fs.mkdirSync(CACHE_DIR, { recursive: true });
const fixturesJson = path.join(CACHE_DIR, `fixtures-${kumoVersion}.json`);
fs.writeFileSync(fixturesJson, JSON.stringify(fixtureFile, null, 2));
console.log(
  `Fixtures: ${fixtureFile.fixtures.length} (${fixtureFile.skipped.length} docs demos skipped) → ${path.relative(process.cwd(), fixturesJson)}`,
);
if (args["fixtures-only"]) process.exit(0);

let fixtures = fixtureFile.fixtures.filter((fixture) =>
  matches(fixture.component, fixture.id),
);
if (args.limit) fixtures = fixtures.slice(0, Number(args.limit));

const closers: Array<() => Promise<void>> = [];
const units: Unit[] = [];
let candidateLabel = "reference (self-check)";

if (suites.includes("components") && fixtures.length) {
  const referenceServer = await serveStatic(
    await buildReferenceApp(kumoDir, fixturesJson),
  );
  closers.push(referenceServer.close);
  let candidateBase = referenceServer.url;
  if (!args.self) {
    const candidate = findCandidate();
    candidateLabel = candidate?.label ?? "none (stub: every state missing)";
    const candidateServer = await serveStatic(
      await buildCandidateApp(fixturesJson, candidate),
    );
    closers.push(candidateServer.close);
    candidateBase = candidateServer.url;
  }
  console.log(`Candidate: ${candidateLabel}`);
  units.push(
    ...componentUnits(
      fixtures,
      referenceServer.url,
      candidateBase,
      themes,
      viewports,
    ),
  );
}

let docsMeta: Record<string, string> | undefined;
if (suites.includes("docs")) {
  const reference =
    args["docs-reference"] ??
    process.env.PARITY_DOCS_REFERENCE ??
    DEFAULT_DOCS_REFERENCE;
  const candidate = args.self
    ? reference
    : (args["docs-candidate"] ?? process.env.PARITY_DOCS_CANDIDATE);
  docsMeta = await docsVersion(reference);
  const paths = (await docsPaths(reference)).filter(
    (pathname) =>
      !filters.length || filters.some((filter) => pathname.includes(filter)),
  );
  console.log(
    `Docs: ${paths.length} pages from ${reference} (kumo ${docsMeta?.kumoVersion ?? "?"}), candidate ${candidate ?? "none"}`,
  );
  units.push(
    ...docsUnits(paths, reference, candidate, themes, viewports ?? ["desktop"]),
  );
}

fs.rmSync(outDir, { recursive: true, force: true });
const started = Date.now();
let lastLog = 0;
const results = await runUnits({
  units,
  outDir,
  workers,
  allImages: args["all-images"],
  onProgress: (done, total) => {
    if (Date.now() - lastLog > 5000 || done === total) {
      lastLog = Date.now();
      console.log(
        `  ${done}/${total} units (${Math.round((Date.now() - started) / 1000)}s)`,
      );
    }
  },
});
await Promise.all(closers.map((close) => close()));

const summary = summarize(results, {
  kumoVersion,
  docsVersion: docsMeta,
  mode: args.self ? "self" : "candidate",
  candidate: candidateLabel,
  fixtures: fixtures.length,
});
fs.copyFileSync(fixturesJson, path.join(outDir, "fixtures.json"));
writeReport(outDir, results, summary);

console.log(
  `\nScore: ${summary.overall.score}% (${summary.overall.identical}/${summary.overall.total} states identical, ${summary.overall.invalid} invalid)`,
);
for (const [suite, t] of Object.entries(summary.suites))
  console.log(`  ${suite}: ${t.score}% (${t.identical}/${t.total})`);
console.log(`Report: ${path.join(outDir, "index.html")}`);

const fullRun =
  !filters.length &&
  !args.limit &&
  suites.length === 2 &&
  !args.themes &&
  !args.viewports;
if (args["update-baseline"]) {
  if (!fullRun)
    throw new Error(
      "--update-baseline needs a full run (no --component, --limit, --suite, --themes or --viewports)",
    );
  fs.writeFileSync(
    BASELINE_FILE,
    `${JSON.stringify({ score: summary.overall.score, identical: summary.overall.identical, total: summary.overall.total, kumoVersion }, null, 2)}\n`,
  );
  console.log(`Baseline updated: ${summary.overall.score}%`);
}
if (args["check-baseline"]) {
  const baseline = JSON.parse(fs.readFileSync(BASELINE_FILE, "utf8")) as {
    score: number;
  };
  if (summary.overall.score < baseline.score) {
    console.error(
      `Score dropped: ${summary.overall.score}% < baseline ${baseline.score}%`,
    );
    process.exit(1);
  }
  console.log(`Baseline OK: ${summary.overall.score}% ≥ ${baseline.score}%`);
}
if (args.self && summary.overall.identical !== summary.overall.total) {
  console.error(
    "Self-check failed: the reference is not deterministic against itself.",
  );
  process.exit(1);
}
