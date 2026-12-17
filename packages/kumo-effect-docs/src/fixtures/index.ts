import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { chartFixtures } from "./chart.ts";
import { gridFixtures } from "./grid.ts";
import { tableFixtures } from "./table.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [...buttonFixtures, ...chartFixtures, ...gridFixtures, ...tableFixtures];

export const fixtureById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
