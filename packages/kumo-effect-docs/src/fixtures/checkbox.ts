import type { Fixture } from "@kumo-effect/kumo/fixtures";

const item = (
  label: string,
  value: string,
  props: Record<string, unknown> = {},
) => ({
  component: "Checkbox.Item",
  props: { label, value, ...props },
});

export const checkboxFixtures: ReadonlyArray<Fixture> = [
  {
    id: "checkbox/default",
    component: "Checkbox",
    props: { "aria-label": "Select row" },
  },
  {
    id: "checkbox/checked",
    component: "Checkbox",
    props: { "aria-label": "Select row", checked: true },
  },
  {
    id: "checkbox/indeterminate",
    component: "Checkbox",
    props: { "aria-label": "Select all", indeterminate: true },
  },
  {
    id: "checkbox/disabled",
    component: "Checkbox",
    props: { "aria-label": "Select row", disabled: true },
  },
  {
    id: "checkbox/disabled-checked",
    component: "Checkbox",
    props: { "aria-label": "Select row", disabled: true, checked: true },
  },
  {
    id: "checkbox/error",
    component: "Checkbox",
    props: { "aria-label": "Select row", variant: "error" },
  },
  {
    id: "checkbox/label",
    component: "Checkbox",
    props: { label: "Accept terms" },
  },
  {
    id: "checkbox/label-checked",
    component: "Checkbox",
    props: { label: "Accept terms", checked: true },
  },
  {
    id: "checkbox/label-control-last",
    component: "Checkbox",
    props: { label: "Accept terms", controlFirst: false },
  },
  {
    id: "checkbox/label-disabled",
    component: "Checkbox",
    props: { label: "Accept terms", disabled: true },
  },
  {
    id: "checkbox/label-optional",
    component: "Checkbox",
    props: { label: "Newsletter", required: false },
  },
  {
    id: "checkbox/label-tooltip",
    component: "Checkbox",
    props: { label: "Newsletter", labelTooltip: "Weekly" },
  },
  {
    id: "checkbox/name-required",
    component: "Checkbox",
    props: { "aria-label": "Agree", name: "agree", required: true },
  },
  {
    id: "checkbox/item",
    component: "Checkbox.Item",
    props: { label: "Email", value: "email" },
  },
  {
    id: "checkbox/item-checked",
    component: "Checkbox.Item",
    props: { label: "Email", value: "email", checked: true },
  },
  {
    id: "checkbox/group",
    component: "Checkbox.Group",
    props: { legend: "Notifications", defaultValue: ["email"] },
    children: [
      item("Email", "email"),
      item("SMS", "sms"),
      item("Push", "push", { disabled: true }),
    ],
  },
  {
    id: "checkbox/group-horizontal",
    component: "Checkbox.Group",
    props: {
      legend: "Notifications",
      orientation: "horizontal",
      description: "Pick any",
    },
    children: [item("Email", "email"), item("SMS", "sms")],
  },
  {
    id: "checkbox/group-error",
    component: "Checkbox.Group",
    props: { legend: "Notifications", error: "Pick one", value: [] },
    children: [
      item("Email", "email", { variant: "error" }),
      item("SMS", "sms", { variant: "error" }),
    ],
  },
  {
    id: "checkbox/group-control-last",
    component: "Checkbox.Group",
    props: { legend: "Notifications", controlFirst: false },
    children: [item("Email", "email"), item("SMS", "sms")],
  },
  {
    id: "checkbox/group-card",
    component: "Checkbox.Group",
    props: {
      legend: "Plan add-ons",
      appearance: "card",
      defaultValue: ["logs"],
    },
    children: [
      item("Logs", "logs", { description: "Keep 30 days of logs" }),
      item("Analytics", "analytics", { description: "Traffic insights" }),
    ],
  },
  {
    id: "checkbox/group-card-horizontal",
    component: "Checkbox.Group",
    props: {
      legend: "Plan add-ons",
      appearance: "card",
      orientation: "horizontal",
      defaultValue: ["logs"],
    },
    children: [
      item("Logs", "logs"),
      item("Analytics", "analytics"),
      item("Workers", "workers"),
    ],
  },
  {
    id: "checkbox/group-legend",
    component: "Checkbox.Group",
    props: {},
    children: [
      { component: "Checkbox.Legend", children: "Custom legend" },
      item("Email", "email"),
    ],
  },
  {
    id: "checkbox/item-card",
    component: "Checkbox.Item",
    props: {
      label: "Logs",
      value: "logs",
      appearance: "card",
      description: "30 days",
    },
  },
  {
    id: "checkbox/item-card-error",
    component: "Checkbox.Item",
    props: {
      label: "Logs",
      value: "logs",
      appearance: "card",
      variant: "error",
      checked: true,
    },
  },
  {
    id: "checkbox/item-card-disabled",
    component: "Checkbox.Item",
    props: { label: "Logs", value: "logs", appearance: "card", disabled: true },
  },
  {
    id: "checkbox/item-same-label",
    component: "div",
    children: [
      {
        component: "Checkbox.Item",
        props: { label: "Logs", value: "logs", checked: true },
      },
      {
        component: "Checkbox.Item",
        props: { label: "Logs", value: "logs", checked: false },
      },
    ],
  },
];
