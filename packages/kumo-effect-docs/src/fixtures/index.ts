import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { dialogFixtures } from "./dialog.ts";
import { dropdownMenuFixtures } from "./dropdown-menu.ts";
import { layerDialogFixtures } from "./layer-dialog.ts";
import { menuBarFixtures } from "./menubar.ts";
import { popoverFixtures } from "./popover.ts";
import { toastFixtures } from "./toast.ts";
import { tooltipFixtures } from "./tooltip.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...buttonFixtures,
  ...dialogFixtures,
  ...dropdownMenuFixtures,
  ...layerDialogFixtures,
  ...menuBarFixtures,
  ...popoverFixtures,
  ...toastFixtures,
  ...tooltipFixtures,
];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
