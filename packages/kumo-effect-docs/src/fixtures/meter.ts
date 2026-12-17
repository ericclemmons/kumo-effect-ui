import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const meterFixtures: ReadonlyArray<Fixture> = [
  {
    id: "meter/basic",
    component: "Meter",
    props: { label: "Storage used", value: 65 },
  },
  {
    id: "meter/custom-value",
    component: "Meter",
    props: { label: "API requests", value: 75, customValue: "750 / 1,000" },
  },
  {
    id: "meter/hidden-value",
    component: "Meter",
    props: { label: "Progress", value: 40, showValue: false },
  },
  {
    id: "meter/full",
    component: "Meter",
    props: { label: "Quota reached", value: 100 },
  },
  {
    id: "meter/low",
    component: "Meter",
    props: { label: "Memory usage", value: 15 },
  },
  { id: "meter/zero", component: "Meter", props: { label: "Empty", value: 0 } },
  {
    id: "meter/range",
    component: "Meter",
    props: { label: "Range", value: 30, min: 10, max: 60 },
  },
  {
    id: "meter/custom-style",
    component: "Meter",
    props: {
      label: "Upload progress",
      value: 80,
      className: "w-64",
      trackClassName: "h-3",
      indicatorClassName: "from-kumo-success via-kumo-success to-kumo-success",
    },
  },
];
