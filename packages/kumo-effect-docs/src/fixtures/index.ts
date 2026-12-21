import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [...buttonFixtures];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
