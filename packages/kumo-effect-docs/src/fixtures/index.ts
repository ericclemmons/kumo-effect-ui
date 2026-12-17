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
import { menuBarFixtures } from "./menubar.ts";
import { paginationFixtures } from "./pagination.ts";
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
  ...chartFixtures,
  ...chartLegendFixtures,
  ...globeMapFixtures,
  ...gridFixtures,
  ...mapFixtures,
  ...sankeyChartFixtures,
  ...tableFixtures,
  ...timeseriesChartFixtures,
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
  ...menuBarFixtures,
  ...paginationFixtures,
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
