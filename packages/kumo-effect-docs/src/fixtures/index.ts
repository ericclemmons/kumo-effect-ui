import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { tabsFixtures } from "./tabs.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [...buttonFixtures, ...tabsFixtures];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
