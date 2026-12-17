import type { Fixture } from "@kumo-effect/kumo/fixtures";

// The whole Artifacts block on the docs demos' made-up data, rendered and
// settled in the browser on both sides.
const block = (
  id: string,
  props: Record<string, unknown>,
  viewport = { width: 960, height: 720 },
): Fixture => ({
  id: `artifacts/${id}`,
  component: "ArtifactsFixture",
  // `@container` sizes to its box, so a shrink-wrapped fixture needs a width.
  props: {
    className: viewport.width < 640 ? "w-[327px]" : "w-[912px]",
    ...props,
  },
  viewport,
});

const repo = "agent-checkout-app";
// `demoCommitHash(repo, 1)`: the commit before the newest.
const commitHash = "7d83e6bde3c9f5c2b6ff2c842bb256dd87136729";

export const artifactsFixtures: ReadonlyArray<Fixture> = [
  block("list", {}),
  block("list/read-only", { readOnly: true }),
  block("list/several-namespaces", {
    namespace: ["acme-agents", "acme-sites"],
  }),
  block("list/failed", { mode: "fails" }),
  block("list/narrow", {}, { width: 375, height: 720 }),
  block("create", { defaultLocation: { view: "create", mode: "empty" } }),
  ...[
    ["readme", {}],
    ["folder", { path: "src" }],
    ["code", { file: "src/index.ts" }],
    ["markdown", { file: "docs/architecture.md" }],
    ["markdown-code", { file: "docs/architecture.md", plain: true }],
    ["text", { file: "docs/runbook.txt" }],
    ["csv", { file: "data/orders.csv" }],
    ["json", { file: "data/prices.json" }],
    ["jsonc", { file: "wrangler.jsonc" }],
    ["svg", { file: "assets/logo.svg" }],
    ["image", { file: "assets/dot.png" }],
    ["binary", { file: "assets/receipt.png" }],
    ["html", { file: "public/receipt.html" }],
    ["patch", { file: "patches/tax-by-region.patch" }],
  ].map(([id, location]) =>
    block(`files/${id as string}`, {
      defaultLocation: { repo: "agent-checkout-app", ...(location as object) },
    }),
  ),
  block(
    "files/code/narrow",
    { defaultLocation: { repo: "agent-checkout-app", file: "src/index.ts" } },
    { width: 700, height: 720 },
  ),
  block("import", { defaultLocation: { view: "create", mode: "import" } }),
  block("repo", { defaultLocation: { namespace: "acme-agents", repo } }),
  block("repo/file", {
    defaultLocation: {
      namespace: "acme-agents",
      repo,
      file: "src/lib/pricing.ts",
    },
  }),
  block("repo/folder", {
    defaultLocation: { namespace: "acme-agents", repo, path: "src/routes" },
  }),
  block("repo/deep-file", {
    defaultLocation: {
      namespace: "acme-agents",
      repo,
      file: "src/routes/checkout.ts",
    },
  }),
  block("repo/commits", {
    defaultLocation: { namespace: "acme-agents", repo, tab: "commits" },
  }),
  block(
    "repo/narrow",
    { defaultLocation: { namespace: "acme-agents", repo } },
    {
      width: 700,
      height: 720,
    },
  ),
  block(
    "repo/phone",
    { defaultLocation: { namespace: "acme-agents", repo } },
    {
      width: 375,
      height: 720,
    },
  ),
  block("repo/empty", {
    defaultLocation: { namespace: "acme-agents", repo: "empty-repo" },
  }),
  block("commits", { defaultLocation: { repo, tab: "commits" } }),
  block("commits/read-only", {
    readOnly: true,
    defaultLocation: { repo, tab: "commits" },
  }),
  block(
    "commits/phone",
    { defaultLocation: { repo, tab: "commits" } },
    {
      width: 375,
      height: 720,
    },
  ),
  block("commit", {
    defaultLocation: { repo, tab: "commits", commit: commitHash },
  }),
  block("commit/paths", {
    without: ["commitDiff"],
    defaultLocation: { repo, tab: "commits", commit: commitHash },
  }),
  block("compare", {
    defaultLocation: {
      repo,
      tab: "compare",
      base: "main",
      head: "feature/stripe-webhooks",
    },
  }),
  block("compare/empty", { defaultLocation: { repo, tab: "compare" } }),
  block("tokens", { defaultLocation: { repo, tab: "tokens" } }),
  block("tokens/read-only", {
    readOnly: true,
    defaultLocation: { repo, tab: "tokens" },
  }),
  block(
    "tokens/phone",
    { defaultLocation: { repo, tab: "tokens" } },
    {
      width: 375,
      height: 720,
    },
  ),
];
