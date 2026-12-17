import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { autocompleteFixtures } from "./autocomplete.ts";
import { checkboxFixtures } from "./checkbox.ts";
import { comboboxFixtures } from "./combobox.ts";
import { datePickerFixtures } from "./date-picker.ts";
import { dateRangePickerFixtures } from "./date-range-picker.ts";
import { dialogFixtures } from "./dialog.ts";
import { dropdownMenuFixtures } from "./dropdown-menu.ts";
import { fieldFixtures } from "./field.ts";
import { inputFixtures } from "./input.ts";
import { inputGroupFixtures } from "./input-group.ts";
import { labelFixtures } from "./label.ts";
import { layerDialogFixtures } from "./layer-dialog.ts";
import { menuBarFixtures } from "./menubar.ts";
import { popoverFixtures } from "./popover.ts";
import { radioFixtures } from "./radio.ts";
import { selectFixtures } from "./select.ts";
import { sensitiveInputFixtures } from "./sensitive-input.ts";
import { sliderFixtures } from "./slider.ts";
import { switchFixtures } from "./switch.ts";
import { tagInputFixtures } from "./tag-input.ts";
import { toastFixtures } from "./toast.ts";
import { tooltipFixtures } from "./tooltip.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...buttonFixtures,
  ...autocompleteFixtures,
  ...checkboxFixtures,
  ...comboboxFixtures,
  ...datePickerFixtures,
  ...dateRangePickerFixtures,
  ...dialogFixtures,
  ...dropdownMenuFixtures,
  ...fieldFixtures,
  ...inputFixtures,
  ...inputGroupFixtures,
  ...labelFixtures,
  ...layerDialogFixtures,
  ...menuBarFixtures,
  ...popoverFixtures,
  ...radioFixtures,
  ...selectFixtures,
  ...sensitiveInputFixtures,
  ...sliderFixtures,
  ...switchFixtures,
  ...tagInputFixtures,
  ...toastFixtures,
  ...tooltipFixtures,
];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
