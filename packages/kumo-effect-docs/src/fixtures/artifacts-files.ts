import type { Fixture } from "@kumo-effect/kumo/fixtures";

// The Files tab in the whole Artifacts block: folders, the file view and
// its previews, on the demos' made-up data.
const block = (
  id: string,
  defaultLocation: Record<string, unknown>,
  viewport = { width: 960, height: 720 },
): Fixture => ({
  id: `artifacts-files/${id}`,
  component: "ArtifactsFixture",
  props: { defaultLocation: { repo, ...defaultLocation } },
  viewport,
});

const repo = "agent-run-0193";

export const artifactsFilesFixtures: ReadonlyArray<Fixture> = [
  block("folder", { path: "src" }),
  block("code", { file: "src/index.ts" }),
  block("markdown", { file: "docs/architecture.md" }),
  block("markdown-code", { file: "docs/architecture.md", plain: true }),
  block("text", { file: "docs/runbook.txt" }),
  block("csv", { file: "data/orders.csv" }),
  block("json", { file: "data/prices.json" }),
  block("jsonc", { file: "wrangler.jsonc" }),
  block("svg", { file: "assets/logo.svg" }),
  block("image", { file: "assets/dot.png" }),
  block("binary", { file: "assets/receipt.png" }),
  block("html", { file: "public/receipt.html" }),
  block("patch", { file: "patches/tax-by-region.patch" }),
  block("narrow-file", { file: "src/index.ts" }, { width: 700, height: 720 }),
  block("phone-file", { file: "src/index.ts" }, { width: 375, height: 720 }),
];
