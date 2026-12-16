import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { badgeFixtures } from "./badge.ts";
import { buttonGroupFixtures } from "./button-group.ts";
import { buttonFixtures } from "./button.ts";
import { cloudflareLogoFixtures } from "./cloudflare-logo.ts";
import { codeFixtures } from "./code.ts";
import { layerCardFixtures } from "./layer-card.ts";
import { linkFixtures } from "./link.ts";
import { skeletonLineFixtures } from "./skeleton-line.ts";
import { textFixtures } from "./text.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...badgeFixtures,
  ...buttonFixtures,
  ...buttonGroupFixtures,
  ...cloudflareLogoFixtures,
  ...codeFixtures,
  ...layerCardFixtures,
  ...linkFixtures,
  ...skeletonLineFixtures,
  ...textFixtures,
];

export const fixtureById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
