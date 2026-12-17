import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { chartLegendFixtures } from "./chart-legend.ts";
import { chartFixtures } from "./chart.ts";
import { globeMapFixtures } from "./globe-map.ts";
import { gridFixtures } from "./grid.ts";
import { mapFixtures } from "./maps.ts";
import { sankeyChartFixtures } from "./sankey-chart.ts";
import { tableFixtures } from "./table.ts";
import { timeseriesChartFixtures } from "./timeseries-chart.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...buttonFixtures,
  ...chartFixtures,
  ...chartLegendFixtures,
  ...globeMapFixtures,
  ...gridFixtures,
  ...mapFixtures,
  ...sankeyChartFixtures,
  ...tableFixtures,
  ...timeseriesChartFixtures,
];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
