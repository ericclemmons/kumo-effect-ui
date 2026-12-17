import type { Fixture } from "@kumo-effect/kumo/fixtures";

// Diffs as data: `git diff` patches and full texts, the shape loaders return.
const before = [
  'import { Hono } from "hono";',
  "",
  "const app = new Hono();",
  "",
  'app.get("/", (c) => c.text("Hello"));',
  'app.get("/health", (c) => c.json({ ok: true }));',
  "",
  "export default app;",
  "",
];
const after = [
  'import { Hono } from "hono";',
  'import { cors } from "hono/cors";',
  "",
  "const app = new Hono();",
  'app.use("*", cors());',
  "",
  'app.get("/", (c) => c.text("Hello, world"));',
  'app.get("/health", (c) => c.json({ ok: true, version: 2 }));',
  "",
  "export default app;",
  "",
];
const modifiedPatch = [
  "diff --git a/src/index.ts b/src/index.ts",
  "index 3b18e51..a9c2f04 100644",
  "--- a/src/index.ts",
  "+++ b/src/index.ts",
  "@@ -1,8 +1,10 @@",
  ' import { Hono } from "hono";',
  '+import { cors } from "hono/cors";',
  " ",
  " const app = new Hono();",
  '+app.use("*", cors());',
  " ",
  '-app.get("/", (c) => c.text("Hello"));',
  '-app.get("/health", (c) => c.json({ ok: true }));',
  '+app.get("/", (c) => c.text("Hello, world"));',
  '+app.get("/health", (c) => c.json({ ok: true, version: 2 }));',
  " ",
  " export default app;",
  "",
].join("\n");

// Uneven change blocks pair lines by similarity and leave empty cells.
const unevenPatch = [
  "diff --git a/src/config.ts b/src/config.ts",
  "--- a/src/config.ts",
  "+++ b/src/config.ts",
  "@@ -10,6 +10,8 @@ export const config = {",
  '   name: "worker",',
  '-  main: "src/index.js",',
  '+  main: "src/index.ts",',
  '+  compatibility_date: "2026-12-01",',
  "+  observability: { enabled: true },",
  "   routes: [",
  '-    "example.com/*",',
  '-    "www.example.com/*",',
  '+    "api.example.com/*",',
  "   ],",
  " };",
  "\\ No newline at end of file",
  "",
].join("\n");

// A long file: changes far apart leave hidden context the full texts reveal.
const longBefore = Array.from(
  { length: 80 },
  (_, i) => `export const value${i + 1} = ${i + 1};`,
);
const longAfter = longBefore.map((line, i) =>
  i === 4
    ? "export const value5 = 50;"
    : i === 60
      ? "export const value61 = 610;"
      : line,
);
const text = (lines: readonly string[]) => lines.join("\n") + "\n";

const addedPatch = [
  "diff --git a/src/routes/users.ts b/src/routes/users.ts",
  "new file mode 100644",
  "index 0000000..5d1c2e9",
  "--- /dev/null",
  "+++ b/src/routes/users.ts",
  "@@ -0,0 +1,4 @@",
  "+export function listUsers() {",
  "+  return [];",
  "+}",
  "+",
  "",
].join("\n");
const deletedPatch = [
  "diff --git a/legacy.js b/legacy.js",
  "deleted file mode 100644",
  "index 9a2b3c4..0000000",
  "--- a/legacy.js",
  "+++ /dev/null",
  "@@ -1,3 +0,0 @@",
  "-module.exports = function legacy() {",
  '-  return "old";',
  "-};",
  "",
].join("\n");
const renamedPatch = [
  "diff --git a/docs/guide.md b/docs/getting-started.md",
  "similarity index 90%",
  "rename from docs/guide.md",
  "rename to docs/getting-started.md",
  "--- a/docs/guide.md",
  "+++ b/docs/getting-started.md",
  "@@ -1,3 +1,3 @@",
  "-# Guide",
  "+# Getting started",
  " ",
  " Install the CLI and run `cf dev`.",
  "",
].join("\n");
const binaryPatch = [
  "diff --git a/assets/logo.png b/assets/logo.png",
  "index 1f2e3d4..5a6b7c8 100644",
  "Binary files a/assets/logo.png and b/assets/logo.png differ",
  "",
].join("\n");
const modePatch = [
  "diff --git a/scripts/build.sh b/scripts/build.sh",
  "old mode 100644",
  "new mode 100755",
  "",
].join("\n");

const files = [
  {
    path: "src/index.ts",
    status: "modified",
    kind: "text",
    additions: 4,
    deletions: 2,
    patch: modifiedPatch,
  },
  {
    path: "src/routes/users.ts",
    status: "added",
    kind: "text",
    additions: 4,
    deletions: 0,
    patch: addedPatch,
  },
  {
    path: "legacy.js",
    status: "deleted",
    kind: "text",
    additions: 0,
    deletions: 3,
    patch: deletedPatch,
  },
  {
    path: "docs/getting-started.md",
    oldPath: "docs/guide.md",
    status: "renamed",
    kind: "text",
    additions: 1,
    deletions: 1,
    patch: renamedPatch,
  },
  {
    path: "assets/logo.png",
    status: "modified",
    kind: "binary",
    additions: 0,
    deletions: 0,
    patch: binaryPatch,
    isBinary: true,
  },
  {
    path: "dist/bundle.js",
    status: "modified",
    kind: "too_large",
    additions: 1200,
    deletions: 900,
    patch: "",
  },
];

const lines = (id: string, props: Record<string, unknown>): Fixture => ({
  id: `artifacts-diff/lines/${id}`,
  component: "ArtifactsDiffLines",
  props,
  viewport: { width: 720, height: 320 },
});
const modified = {
  path: "src/index.ts",
  status: "modified",
  patch: modifiedPatch,
};
const expandable = {
  path: "src/values.ts",
  status: "modified",
  oldContents: text(longBefore),
  newContents: text(longAfter),
};

// The browser's tree shows from 1024px wide, in an `artifacts` container.
const container = { className: "@container/artifacts flex h-[600px] flex-col" };

export const artifactsDiffFixtures: ReadonlyArray<Fixture> = [
  lines("unified", { ...modified, mode: "unified" }),
  lines("split", { ...modified, mode: "split" }),
  lines("uneven-unified", {
    path: "src/config.ts",
    status: "modified",
    patch: unevenPatch,
    mode: "unified",
  }),
  lines("uneven-split", {
    path: "src/config.ts",
    status: "modified",
    patch: unevenPatch,
    mode: "split",
  }),
  {
    ...lines("collapsed-unified", { ...expandable, mode: "unified" }),
    viewport: { width: 720, height: 480 },
  },
  {
    ...lines("collapsed-split", { ...expandable, mode: "split" }),
    viewport: { width: 720, height: 480 },
  },
  lines("approximate", {
    ...expandable,
    approximate: true,
    mode: "unified",
  }),
  lines("binary", {
    path: "assets/logo.png",
    status: "modified",
    patch: binaryPatch,
    mode: "split",
  }),
  lines("too-large", {
    path: "dist/bundle.js",
    status: "modified",
    kind: "too_large",
    mode: "split",
  }),
  lines("mode-only", {
    path: "scripts/build.sh",
    status: "modified",
    patch: modePatch,
    mode: "split",
  }),
  lines("rename-only", {
    path: "docs/b.md",
    oldPath: "docs/a.md",
    status: "renamed",
    mode: "split",
  }),
  {
    id: "artifacts-diff/card/modified",
    component: "ArtifactsDiff",
    props: { ...modified, additions: 4, deletions: 2 },
    viewport: { width: 720, height: 360 },
  },
  {
    id: "artifacts-diff/card/unified",
    component: "ArtifactsDiff",
    props: { ...modified, additions: 4, deletions: 2, mode: "unified" },
    viewport: { width: 720, height: 360 },
  },
  {
    id: "artifacts-diff/card/added",
    component: "ArtifactsDiff",
    props: {
      path: "src/routes/users.ts",
      status: "added",
      patch: addedPatch,
      additions: 4,
      deletions: 0,
    },
    viewport: { width: 720, height: 240 },
  },
  {
    id: "artifacts-diff/card/deleted",
    component: "ArtifactsDiff",
    props: {
      path: "legacy.js",
      status: "deleted",
      patch: deletedPatch,
      additions: 0,
      deletions: 3,
      mode: "unified",
    },
    viewport: { width: 720, height: 240 },
  },
  {
    id: "artifacts-diff/card/renamed",
    component: "ArtifactsDiff",
    props: {
      path: "docs/getting-started.md",
      oldPath: "docs/guide.md",
      status: "renamed",
      patch: renamedPatch,
      additions: 1,
      deletions: 1,
    },
    viewport: { width: 720, height: 240 },
  },
  {
    id: "artifacts-diff/card/approximate",
    component: "ArtifactsDiff",
    props: {
      ...expandable,
      additions: 2,
      deletions: 2,
      approximate: true,
      mode: "unified",
    },
    viewport: { width: 720, height: 480 },
  },
  {
    id: "artifacts-diff/toolbar",
    component: "ArtifactsDiffToolbar",
    props: { files, mode: "split", anyExpanded: true },
    viewport: { width: 720, height: 120 },
  },
  {
    id: "artifacts-diff/toolbar/truncated",
    component: "ArtifactsDiffToolbar",
    props: {
      files,
      truncated: true,
      omittedFiles: 12,
      mode: "unified",
      anyExpanded: false,
    },
    viewport: { width: 720, height: 120 },
  },
  {
    id: "artifacts-diff/toolbar/at-least",
    component: "ArtifactsDiffToolbar",
    props: {
      files: [],
      truncated: true,
      stats: { filesChanged: 0, additions: 0, deletions: 0 },
      mode: "split",
      anyExpanded: false,
    },
    viewport: { width: 720, height: 120 },
  },
  {
    id: "artifacts-diff/list",
    component: "ArtifactsDiffList",
    props: { files },
    viewport: { width: 900, height: 900 },
  },
  {
    id: "artifacts-diff/list/unified-truncated",
    component: "ArtifactsDiffList",
    props: { files, defaultMode: "unified", truncated: true, omittedFiles: 3 },
    viewport: { width: 900, height: 900 },
  },
  {
    id: "artifacts-diff/list/no-toolbar",
    component: "ArtifactsDiffList",
    props: { files: files.slice(0, 2), hideToolbar: true },
    viewport: { width: 900, height: 480 },
  },
  {
    id: "artifacts-diff/browser",
    component: "div",
    props: container,
    children: { component: "ArtifactsDiffBrowser", props: { files } },
    viewport: { width: 1280, height: 640 },
  },
  {
    id: "artifacts-diff/browser/narrow",
    component: "div",
    props: container,
    children: {
      component: "ArtifactsDiffBrowser",
      props: { files: files.slice(0, 3) },
    },
    viewport: { width: 720, height: 640 },
  },
  {
    id: "artifacts-code/plain",
    component: "ArtifactsPlainCode",
    props: { lines: before },
    viewport: { width: 480, height: 240 },
  },
];
