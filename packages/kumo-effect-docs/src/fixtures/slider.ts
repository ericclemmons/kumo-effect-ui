import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const sliderFixtures: ReadonlyArray<Fixture> = [
  {
    id: "slider/default",
    component: "Slider",
    props: { className: "w-80", defaultValue: 40, "aria-label": "Volume" },
  },
  {
    id: "slider/label",
    component: "Slider",
    props: { className: "w-80", label: "Volume", defaultValue: 25 },
  },
  {
    id: "slider/sm",
    component: "Slider",
    props: { className: "w-80", label: "Volume", size: "sm", defaultValue: 60 },
  },
  {
    id: "slider/controlled",
    component: "Slider",
    props: { className: "w-80", label: "Opacity", value: 75 },
  },
  {
    id: "slider/range",
    component: "Slider",
    props: { className: "w-80", label: "Price", defaultValue: [20, 80] },
  },
  {
    id: "slider/min-max-step",
    component: "Slider",
    props: {
      className: "w-80",
      label: "Workers",
      min: 1,
      max: 10,
      step: 1,
      defaultValue: 3,
    },
  },
  {
    id: "slider/disabled",
    component: "Slider",
    props: {
      className: "w-80",
      label: "Volume",
      disabled: true,
      defaultValue: 50,
    },
  },
  {
    id: "slider/name",
    component: "Slider",
    props: {
      className: "w-80",
      label: "Volume",
      name: "volume",
      defaultValue: 30,
    },
  },
  {
    id: "slider/format",
    component: "Slider",
    props: {
      className: "w-80",
      label: "Discount",
      defaultValue: 0.25,
      min: 0,
      max: 1,
      step: 0.05,
      format: { style: "percent" },
    },
  },
];
