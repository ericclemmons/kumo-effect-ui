import type { Fixture } from "@kumo-effect/kumo/fixtures";

const sizes = ["sm", "base", "lg"];
const variants = ["default", "neutral"];

export const switchFixtures: ReadonlyArray<Fixture> = [
  ...variants.flatMap((variant) =>
    sizes.flatMap((size) => [
      {
        id: `switch/${variant}/${size}/off`,
        component: "Switch",
        props: { variant, size, checked: false, "aria-label": "Wi-Fi" },
      },
      {
        id: `switch/${variant}/${size}/on`,
        component: "Switch",
        props: { variant, size, checked: true, "aria-label": "Wi-Fi" },
      },
    ]),
  ),
  {
    id: "switch/disabled",
    component: "Switch",
    props: { disabled: true, checked: false, "aria-label": "Wi-Fi" },
  },
  {
    id: "switch/disabled-on",
    component: "Switch",
    props: { disabled: true, checked: true, "aria-label": "Wi-Fi" },
  },
  {
    id: "switch/uncontrolled",
    component: "Switch",
    props: { "aria-label": "Wi-Fi" },
  },
  {
    id: "switch/default-checked",
    component: "Switch",
    props: { defaultChecked: true, "aria-label": "Wi-Fi" },
  },
  {
    id: "switch/transitioning",
    component: "Switch",
    props: { checked: true, transitioning: true, "aria-label": "Wi-Fi" },
  },
  {
    id: "switch/name",
    component: "Switch",
    props: { checked: true, name: "wifi", value: "on", "aria-label": "Wi-Fi" },
  },
  {
    id: "switch/label",
    component: "Switch",
    props: { label: "Wi-Fi", checked: false },
  },
  {
    id: "switch/label-on",
    component: "Switch",
    props: { label: "Wi-Fi", checked: true },
  },
  {
    id: "switch/label-control-last",
    component: "Switch",
    props: { label: "Wi-Fi", checked: false, controlFirst: false },
  },
  {
    id: "switch/label-optional",
    component: "Switch",
    props: { label: "Wi-Fi", checked: false, required: false },
  },
  {
    id: "switch/label-uncontrolled",
    component: "Switch",
    props: { label: "Wi-Fi" },
  },
  {
    id: "switch/item",
    component: "Switch.Item",
    props: { label: "Wi-Fi", checked: true },
  },
  {
    id: "switch/group",
    component: "Switch.Group",
    props: { legend: "Connectivity", description: "Toggle radios" },
    children: [
      { component: "Switch.Item", props: { label: "Wi-Fi", checked: true } },
      {
        component: "Switch.Item",
        props: { label: "Bluetooth", checked: false },
      },
      {
        component: "Switch.Item",
        props: { label: "Airplane", checked: false, disabled: true },
      },
    ],
  },
  {
    id: "switch/group-control-last",
    component: "Switch.Group",
    props: { legend: "Connectivity", controlFirst: false, error: "Pick one" },
    children: [
      { component: "Switch.Item", props: { label: "Wi-Fi", checked: false } },
      {
        component: "Switch.Item",
        props: { label: "Bluetooth", checked: true, size: "sm" },
      },
    ],
  },
  {
    id: "switch/group-disabled",
    component: "Switch.Group",
    props: { disabled: true },
    children: [
      { component: "Switch.Legend", children: "Custom legend" },
      { component: "Switch.Item", props: { label: "Wi-Fi", checked: true } },
    ],
  },
  {
    id: "switch/same-label",
    component: "div",
    children: [
      { component: "Switch", props: { label: "Switch", checked: false } },
      { component: "Switch", props: { label: "Switch", checked: true } },
    ],
  },
  {
    id: "switch/group-same-label",
    component: "div",
    children: [
      {
        component: "Switch.Group",
        props: { legend: "Alerts" },
        children: [
          {
            component: "Switch.Item",
            props: { label: "Email", checked: true },
          },
        ],
      },
      {
        component: "Switch.Group",
        props: { legend: "Alerts" },
        children: [
          {
            component: "Switch.Item",
            props: { label: "Email", checked: false },
          },
        ],
      },
    ],
  },
];
