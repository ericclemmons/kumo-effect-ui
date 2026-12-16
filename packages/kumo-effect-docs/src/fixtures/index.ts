import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { tooltipFixtures } from "./tooltip.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [...buttonFixtures, ...tooltipFixtures];

export const fixtureById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
