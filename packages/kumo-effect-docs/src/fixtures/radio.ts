import type { Fixture } from "@kumo-effect/kumo/fixtures";

const item = (
  label: string,
  value: string,
  props: Record<string, unknown> = {},
) => ({
  component: "Radio.Item",
  props: { label, value, ...props },
});

const plans = [
  item("Free", "free"),
  item("Pro", "pro"),
  item("Business", "business", { disabled: true }),
];

export const radioFixtures: ReadonlyArray<Fixture> = [
  {
    id: "radio/group",
    component: "Radio.Group",
    props: { legend: "Plan", defaultValue: "pro" },
    children: plans,
  },
  {
    id: "radio/group-uncontrolled-empty",
    component: "Radio.Group",
    props: { legend: "Plan" },
    children: plans,
  },
  {
    id: "radio/group-controlled",
    component: "Radio.Group",
    props: { legend: "Plan", value: "free" },
    children: plans,
  },
  {
    id: "radio/root-alias",
    component: "Radio",
    props: { legend: "Plan", value: "free" },
    children: plans,
  },
  {
    id: "radio/group-horizontal",
    component: "Radio.Group",
    props: {
      legend: "Plan",
      orientation: "horizontal",
      value: "free",
      description: "Billed monthly",
    },
    children: plans,
  },
  {
    id: "radio/group-error",
    component: "Radio.Group",
    props: { legend: "Plan", error: "Pick a plan", value: "" },
    children: [
      item("Free", "free", { variant: "error" }),
      item("Pro", "pro", { variant: "error" }),
    ],
  },
  {
    id: "radio/group-control-end",
    component: "Radio.Group",
    props: { legend: "Plan", controlPosition: "end", value: "pro" },
    children: plans,
  },
  {
    id: "radio/group-disabled",
    component: "Radio.Group",
    props: { legend: "Plan", disabled: true, value: "pro" },
    children: plans,
  },
  {
    id: "radio/group-name-required",
    component: "Radio.Group",
    props: { legend: "Plan", name: "plan", required: true, value: "pro" },
    children: plans,
  },
  {
    id: "radio/group-card",
    component: "Radio.Group",
    props: { legend: "Plan", appearance: "card", value: "pro" },
    children: [
      item("Free", "free", { description: "For hobby projects" }),
      item("Pro", "pro", { description: "For teams" }),
    ],
  },
  {
    id: "radio/group-card-horizontal",
    component: "Radio.Group",
    props: {
      legend: "Plan",
      appearance: "card",
      orientation: "horizontal",
      value: "pro",
    },
    children: [
      item("Free", "free"),
      item("Pro", "pro"),
      item("Business", "business"),
    ],
  },
  {
    id: "radio/group-card-error",
    component: "Radio.Group",
    props: { legend: "Plan", value: "pro" },
    children: [
      item("Free", "free", { appearance: "card", variant: "error" }),
      item("Pro", "pro", { appearance: "card" }),
    ],
  },
  {
    id: "radio/group-segmented",
    component: "Radio.Group",
    props: { legend: "View", appearance: "segmented", value: "list" },
    children: [
      item("List", "list"),
      item("Grid", "grid"),
      item("Board", "board", { disabled: true }),
    ],
  },
  {
    id: "radio/group-segmented-error",
    component: "Radio.Group",
    props: { legend: "View", appearance: "segmented", value: "list" },
    children: [
      item("List", "list", { variant: "error" }),
      item("Grid", "grid", { variant: "error" }),
    ],
  },
  {
    id: "radio/group-legend",
    component: "Radio.Group",
    props: { value: "free" },
    children: [
      { component: "Radio.Legend", children: "Custom legend" },
      item("Free", "free"),
    ],
  },
  {
    id: "radio/same-values",
    component: "div",
    children: [
      {
        component: "Radio.Group",
        props: { legend: "Plan", defaultValue: "pro" },
        children: plans,
      },
      {
        component: "Radio.Group",
        props: { legend: "Plan", defaultValue: "free" },
        children: plans,
      },
    ],
  },
];
