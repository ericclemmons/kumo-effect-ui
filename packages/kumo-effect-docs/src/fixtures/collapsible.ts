import type { Fixture } from "@kumo-effect/kumo/fixtures";

const defaultParts = (label: string) => [
  { component: "Collapsible.DefaultTrigger", children: label },
  {
    component: "Collapsible.DefaultPanel",
    children: {
      component: "Text",
      children: "Hidden content revealed when expanded.",
    },
  },
];

export const collapsibleFixtures: ReadonlyArray<Fixture> = [
  {
    id: "collapsible/default/closed",
    component: "Collapsible.Root",
    children: defaultParts("Show details"),
  },
  {
    id: "collapsible/default/open",
    component: "Collapsible.Root",
    props: { defaultOpen: true },
    children: defaultParts("Hide details"),
  },
  {
    id: "collapsible/default/disabled",
    component: "Collapsible.Root",
    props: { disabled: true },
    children: defaultParts("Disabled"),
  },
  {
    id: "collapsible/custom/open",
    component: "Collapsible.Root",
    props: { defaultOpen: true, className: "w-80" },
    children: [
      {
        component: "Collapsible.Trigger",
        props: { className: "font-medium" },
        children: "Toggle",
      },
      {
        component: "Collapsible.Panel",
        props: { className: "mt-2" },
        children: "Panel content",
      },
    ],
  },
  {
    id: "collapsible/custom/closed",
    component: "Collapsible.Root",
    children: [
      { component: "Collapsible.Trigger", children: "Toggle" },
      {
        component: "Collapsible.Panel",
        props: { keepMounted: true },
        children: "Panel content",
      },
    ],
  },
  {
    id: "collapsible/default/click-open",
    component: "Collapsible.Root",
    children: defaultParts("Show details"),
    steps: [{ click: "[data-kumo-part=default-trigger]" }],
  },
];
