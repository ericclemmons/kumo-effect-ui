import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { checkboxFixtures } from "./checkbox.ts";
import { datePickerFixtures } from "./date-picker.ts";
import { dateRangePickerFixtures } from "./date-range-picker.ts";
import { fieldFixtures } from "./field.ts";
import { inputGroupFixtures } from "./input-group.ts";
import { inputFixtures } from "./input.ts";
import { labelFixtures } from "./label.ts";
import { radioFixtures } from "./radio.ts";
import { selectFixtures } from "./select.ts";
import { sensitiveInputFixtures } from "./sensitive-input.ts";
import { sliderFixtures } from "./slider.ts";
import { switchFixtures } from "./switch.ts";
import { tagInputFixtures } from "./tag-input.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...buttonFixtures,
  ...checkboxFixtures,
  ...datePickerFixtures,
  ...dateRangePickerFixtures,
  ...fieldFixtures,
  ...inputFixtures,
  ...inputGroupFixtures,
  ...labelFixtures,
  ...radioFixtures,
  ...selectFixtures,
  ...sensitiveInputFixtures,
  ...sliderFixtures,
  ...switchFixtures,
  ...tagInputFixtures,
];

export const fixtureById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
