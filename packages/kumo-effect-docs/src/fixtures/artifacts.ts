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
  props: { className: viewport.width < 640 ? "w-[327px]" : "w-[912px]", ...props },
  viewport,
});

export const artifactsFixtures: ReadonlyArray<Fixture> = [
  block("list", {}),
  block("list/read-only", { readOnly: true }),
  block("list/several-namespaces", {
    namespace: ["acme-agents", "acme-sites"],
  }),
  block("list/failed", { mode: "fails" }),
  block("list/narrow", {}, { width: 375, height: 720 }),
  block("create", { defaultLocation: { view: "create", mode: "empty" } }),
  block("import", { defaultLocation: { view: "create", mode: "import" } }),
];
