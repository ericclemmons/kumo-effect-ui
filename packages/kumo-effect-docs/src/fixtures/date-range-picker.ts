import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const dateRangePickerFixtures: ReadonlyArray<Fixture> = [
  { id: "date-range-picker/default", component: "DateRangePicker", props: {} },
  {
    id: "date-range-picker/sm-subtle",
    component: "DateRangePicker",
    props: { size: "sm", variant: "subtle" },
  },
  {
    id: "date-range-picker/lg",
    component: "DateRangePicker",
    props: { size: "lg" },
  },
  {
    id: "date-range-picker/timezone",
    component: "DateRangePicker",
    props: { timezone: "London, UK (GMT+0)" },
  },
];
