import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { buttonFixtures } from "./button.ts";
import { checkboxFixtures } from "./checkbox.ts";
import { fieldFixtures } from "./field.ts";
import { inputFixtures } from "./input.ts";
import { labelFixtures } from "./label.ts";
import { radioFixtures } from "./radio.ts";
import { switchFixtures } from "./switch.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...buttonFixtures,
  ...checkboxFixtures,
  ...fieldFixtures,
  ...inputFixtures,
  ...labelFixtures,
  ...radioFixtures,
  ...switchFixtures,
];

export const fixtureById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
