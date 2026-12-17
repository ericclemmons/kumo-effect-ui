import type { Fixture } from "@kumo-effect/kumo/fixtures";

const sizes = ["xs", "sm", "base", "lg"];

export const inputFixtures: ReadonlyArray<Fixture> = [
  ...sizes.map((size) => ({
    id: `input/${size}/default`,
    component: "Input",
    props: { size, placeholder: "Placeholder", "aria-label": "Name" },
  })),
  {
    id: "input/disabled",
    component: "Input",
    props: { disabled: true, value: "Disabled", "aria-label": "Name" },
  },
  {
    id: "input/variant-error",
    component: "Input",
    props: { variant: "error", "aria-label": "Name" },
  },
  {
    id: "input/label",
    component: "Input",
    props: { label: "Email", placeholder: "you@example.com" },
  },
  {
    id: "input/label-optional",
    component: "Input",
    props: { label: "Phone", required: false },
  },
  {
    id: "input/label-required",
    component: "Input",
    props: { label: "Phone", required: true },
  },
  {
    id: "input/label-tooltip",
    component: "Input",
    props: { label: "Email", labelTooltip: "Used for receipts" },
  },
  {
    id: "input/description",
    component: "Input",
    props: { label: "Email", description: "We never share it." },
  },
  {
    id: "input/error",
    component: "Input",
    props: { label: "Email", error: "Enter a valid email", value: "nope" },
  },
  {
    id: "input/error-match",
    component: "Input",
    props: {
      label: "Email",
      error: { message: "Required", match: "valueMissing" },
    },
  },
  {
    id: "input/password-manager-ignore",
    component: "Input",
    props: { passwordManagerIgnore: true, "aria-label": "Search" },
  },
  {
    id: "input/type-email",
    component: "Input",
    props: { type: "email", name: "email", "aria-label": "Email" },
  },
  {
    id: "input-area/default",
    component: "InputArea",
    props: { placeholder: "Write…", "aria-label": "Notes" },
  },
  ...sizes.map((size) => ({
    id: `input-area/${size}`,
    component: "InputArea",
    props: { size, "aria-label": "Notes" },
  })),
  {
    id: "input-area/rows",
    component: "InputArea",
    props: { rows: 5, "aria-label": "Notes" },
  },
  {
    id: "input-area/auto-resize",
    component: "InputArea",
    props: { autoResize: true, minRows: 2, "aria-label": "Notes" },
  },
  {
    id: "input-area/disabled",
    component: "InputArea",
    props: { disabled: true, "aria-label": "Notes" },
  },
  {
    id: "input-area/label",
    component: "InputArea",
    props: { label: "Notes", description: "Markdown works" },
  },
  {
    id: "input-area/error",
    component: "InputArea",
    props: { label: "Notes", error: "Too short" },
  },
  {
    id: "input/same-label",
    component: "div",
    children: [
      { component: "Input", props: { label: "Email" } },
      { component: "Input", props: { label: "Email" } },
    ],
  },
];
