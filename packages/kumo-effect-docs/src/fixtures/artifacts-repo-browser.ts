import type { Fixture } from "@kumo-effect/kumo/fixtures";

// One repository in the whole Artifacts block: header, tabs and path bar.
const block = (
  id: string,
  props: Record<string, unknown>,
  viewport = { width: 960, height: 720 },
): Fixture => ({
  id: `artifacts-repo-browser/${id}`,
  component: "ArtifactsFixture",
  props,
  viewport,
});

const repo = "agent-run-0193";

export const artifactsRepoBrowserFixtures: ReadonlyArray<Fixture> = [
  block("files", { defaultLocation: { repo } }),
  block("commits", { defaultLocation: { repo, tab: "commits" } }),
  block("narrow", { defaultLocation: { repo } }, { width: 700, height: 720 }),
  block("phone", { defaultLocation: { repo } }, { width: 375, height: 720 }),
  block("empty", { defaultLocation: { repo: "empty-repo" } }),
];
