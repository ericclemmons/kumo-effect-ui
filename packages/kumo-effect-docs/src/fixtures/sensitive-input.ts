import type { Fixture } from "@kumo-effect/kumo/fixtures";

const sizes = ["xs", "sm", "base", "lg"];

export const sensitiveInputFixtures: ReadonlyArray<Fixture> = [
  {
    id: "sensitive-input/empty",
    component: "SensitiveInput",
    props: { "aria-label": "API key", placeholder: "Paste a key" },
  },
  ...sizes.map((size) => ({
    id: `sensitive-input/${size}/masked`,
    component: "SensitiveInput",
    props: { size, defaultValue: "sk_live_123456", "aria-label": "API key" },
  })),
  {
    id: "sensitive-input/controlled",
    component: "SensitiveInput",
    props: { value: "secret", "aria-label": "API key" },
  },
  {
    id: "sensitive-input/disabled",
    component: "SensitiveInput",
    props: { value: "secret", disabled: true, "aria-label": "API key" },
  },
  {
    id: "sensitive-input/disabled-empty",
    component: "SensitiveInput",
    props: { disabled: true, "aria-label": "API key" },
  },
  {
    id: "sensitive-input/read-only",
    component: "SensitiveInput",
    props: { value: "secret", readOnly: true, "aria-label": "API key" },
  },
  {
    id: "sensitive-input/label",
    component: "SensitiveInput",
    props: {
      label: "API key",
      defaultValue: "secret",
      description: "Keep it safe",
    },
  },
  {
    id: "sensitive-input/error",
    component: "SensitiveInput",
    props: { label: "API key", value: "bad", error: "Invalid key" },
  },
  {
    id: "sensitive-input/variant-error",
    component: "SensitiveInput",
    props: { variant: "error", value: "bad", "aria-label": "API key" },
  },
  {
    id: "sensitive-input/same-label",
    component: "div",
    children: [
      { component: "SensitiveInput", props: { label: "API key" } },
      { component: "SensitiveInput", props: { label: "API key" } },
    ],
  },
];
