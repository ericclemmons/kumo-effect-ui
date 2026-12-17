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
  {
    id: "date-picker/caption-dropdown",
    component: "DatePicker",
    props: {
      mode: "single",
      defaultMonth: month,
      captionLayout: "dropdown",
      startMonth: new Date(2024, 3),
      endMonth: new Date(2027, 5),
    },
  },
  {
    id: "date-picker/caption-dropdown-months",
    component: "DatePicker",
    props: {
      mode: "single",
      defaultMonth: month,
      captionLayout: "dropdown-months",
      startMonth: new Date(2026, 0),
      endMonth: new Date(2026, 8),
    },
  },
  {
    id: "date-picker/caption-dropdown-years",
    component: "DatePicker",
    props: {
      mode: "range",
      defaultMonth: month,
      numberOfMonths: 2,
      captionLayout: "dropdown-years",
      startMonth: new Date(2025, 0),
      endMonth: new Date(2027, 11),
    },
  },
  {
    id: "date-picker/footer-node",
    component: "DatePicker",
    props: {
      mode: "range",
      defaultMonth: month,
      min: 3,
      max: 7,
      footer: {
        node: {
          component: "span",
          props: { className: "text-xs text-kumo-subtle" },
          children: "Select 3-7 nights",
        },
      },
    },
  },
];
