import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { badgeFixtures } from "./badge.ts";
import { bannerFixtures } from "./banner.ts";
import { breadcrumbsFixtures } from "./breadcrumbs.ts";
import { buttonGroupFixtures } from "./button-group.ts";
import { buttonFixtures } from "./button.ts";
import { clipboardTextFixtures } from "./clipboard-text.ts";
import { cloudflareLogoFixtures } from "./cloudflare-logo.ts";
import { codeFixtures } from "./code.ts";
import { collapsibleFixtures } from "./collapsible.ts";
import { commandPaletteFixtures } from "./command-palette.ts";
import { dialogFixtures } from "./dialog.ts";
import { dropdownMenuFixtures } from "./dropdown-menu.ts";
import { emptyFixtures } from "./empty.ts";
import { flowFixtures } from "./flow.ts";
import { inlineCopyTextFixtures } from "./inline-copy-text.ts";
import { layerCardFixtures } from "./layer-card.ts";
import { linkFixtures } from "./link.ts";
import { menuBarFixtures } from "./menubar.ts";
import { meterFixtures } from "./meter.ts";
import { popoverFixtures } from "./popover.ts";
import { sidebarFixtures } from "./sidebar.ts";
import { skeletonLineFixtures } from "./skeleton-line.ts";
import { tabsFixtures } from "./tabs.ts";
import { textFixtures } from "./text.ts";
import { toastFixtures } from "./toast.ts";
import { toolbarFixtures } from "./toolbar.ts";
import { tooltipFixtures } from "./tooltip.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...badgeFixtures,
  ...bannerFixtures,
  ...breadcrumbsFixtures,
  ...buttonFixtures,
  ...buttonGroupFixtures,
  ...clipboardTextFixtures,
  ...cloudflareLogoFixtures,
  ...codeFixtures,
  ...collapsibleFixtures,
  ...commandPaletteFixtures,
  ...dialogFixtures,
  ...dropdownMenuFixtures,
  ...emptyFixtures,
  ...flowFixtures,
  ...inlineCopyTextFixtures,
  ...layerCardFixtures,
  ...linkFixtures,
  ...menuBarFixtures,
  ...meterFixtures,
  ...popoverFixtures,
  ...sidebarFixtures,
  ...skeletonLineFixtures,
  ...tabsFixtures,
  ...textFixtures,
  ...toastFixtures,
  ...toolbarFixtures,
  ...tooltipFixtures,
];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
