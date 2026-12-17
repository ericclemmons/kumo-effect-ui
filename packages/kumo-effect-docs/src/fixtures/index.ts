import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { breadcrumbsFixtures } from "./breadcrumbs.ts";
import { buttonFixtures } from "./button.ts";
import { commandPaletteFixtures } from "./command-palette.ts";
import { tabsFixtures } from "./tabs.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...breadcrumbsFixtures,
  ...buttonFixtures,
  ...commandPaletteFixtures,
  ...tabsFixtures,
];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
