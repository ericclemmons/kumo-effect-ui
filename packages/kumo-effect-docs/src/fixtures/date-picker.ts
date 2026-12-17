import type { Fixture } from "@kumo-effect/kumo/fixtures";

const month = new Date(2026, 1, 1);

export const datePickerFixtures: ReadonlyArray<Fixture> = [
  {
    id: "date-picker/single",
    component: "DatePicker",
    props: { mode: "single", defaultMonth: month },
  },
  {
    id: "date-picker/single-selected",
    component: "DatePicker",
    props: {
      mode: "single",
      defaultMonth: month,
      selected: new Date(2026, 1, 12),
    },
  },
  {
    id: "date-picker/multiple",
    component: "DatePicker",
    props: {
      mode: "multiple",
      defaultMonth: month,
      selected: [new Date(2026, 1, 3), new Date(2026, 1, 18)],
    },
  },
  {
    id: "date-picker/range",
    component: "DatePicker",
    props: {
      mode: "range",
      defaultMonth: month,
      selected: { from: new Date(2026, 1, 9), to: new Date(2026, 1, 13) },
    },
  },
  {
    id: "date-picker/two-months",
    component: "DatePicker",
    props: { mode: "range", defaultMonth: month, numberOfMonths: 2 },
  },
  {
    id: "date-picker/disabled-days",
    component: "DatePicker",
    props: {
      mode: "single",
      defaultMonth: month,
      disabled: [new Date(2026, 1, 10), { dayOfWeek: [0, 6] }],
    },
  },
  {
    id: "date-picker/nav-around",
    component: "DatePicker",
    props: { mode: "single", defaultMonth: month, navLayout: "around" },
  },
  {
    id: "date-picker/week-starts-monday",
    component: "DatePicker",
    props: { mode: "single", defaultMonth: month, weekStartsOn: 1 },
  },
];
