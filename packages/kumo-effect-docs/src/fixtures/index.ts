import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { badgeFixtures } from "./badge.ts";
import { bannerFixtures } from "./banner.ts";
import { buttonGroupFixtures } from "./button-group.ts";
import { buttonFixtures } from "./button.ts";
import { chartLegendFixtures } from "./chart-legend.ts";
import { chartFixtures } from "./chart.ts";
import { clipboardTextFixtures } from "./clipboard-text.ts";
import { cloudflareLogoFixtures } from "./cloudflare-logo.ts";
import { codeFixtures } from "./code.ts";
import { collapsibleFixtures } from "./collapsible.ts";
import { emptyFixtures } from "./empty.ts";
import { flowFixtures } from "./flow.ts";
import { globeMapFixtures } from "./globe-map.ts";
import { gridFixtures } from "./grid.ts";
import { inlineCopyTextFixtures } from "./inline-copy-text.ts";
import { layerCardFixtures } from "./layer-card.ts";
import { linkFixtures } from "./link.ts";
import { mapFixtures } from "./maps.ts";
import { meterFixtures } from "./meter.ts";
import { sankeyChartFixtures } from "./sankey-chart.ts";
import { skeletonLineFixtures } from "./skeleton-line.ts";
import { tableFixtures } from "./table.ts";
import { textFixtures } from "./text.ts";
import { timeseriesChartFixtures } from "./timeseries-chart.ts";
import { toolbarFixtures } from "./toolbar.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...badgeFixtures,
  ...bannerFixtures,
  ...buttonFixtures,
  ...buttonGroupFixtures,
  ...chartFixtures,
  ...chartLegendFixtures,
  ...clipboardTextFixtures,
  ...cloudflareLogoFixtures,
  ...codeFixtures,
  ...collapsibleFixtures,
  ...emptyFixtures,
  ...flowFixtures,
  ...globeMapFixtures,
  ...gridFixtures,
  ...inlineCopyTextFixtures,
  ...layerCardFixtures,
  ...linkFixtures,
  ...mapFixtures,
  ...meterFixtures,
  ...sankeyChartFixtures,
  ...skeletonLineFixtures,
  ...tableFixtures,
  ...textFixtures,
  ...timeseriesChartFixtures,
  ...toolbarFixtures,
];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
