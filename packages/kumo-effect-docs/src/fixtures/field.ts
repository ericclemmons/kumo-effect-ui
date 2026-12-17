import type { Fixture } from "@kumo-effect/kumo/fixtures";

const input = { component: "Input", props: { placeholder: "you@example.com" } };

export const fieldFixtures: ReadonlyArray<Fixture> = [
  {
    id: "field/default",
    component: "Field",
    props: { label: "Email" },
    children: input,
  },
  {
    id: "field/optional",
    component: "Field",
    props: { label: "Email", required: false },
    children: input,
  },
  {
    id: "field/tooltip",
    component: "Field",
    props: { label: "Email", labelTooltip: "Used for receipts" },
    children: input,
  },
  {
    id: "field/description",
    component: "Field",
    props: { label: "Email", description: "We never share it." },
    children: input,
  },
  {
    id: "field/error",
    component: "Field",
    props: { label: "Email", error: { message: "Required", match: true } },
    children: input,
  },
  {
    id: "field/hide-label",
    component: "Field",
    props: { label: "Email", hideLabel: true, description: "Hidden label" },
    children: input,
  },
  {
    id: "field/empty-label",
    component: "Field",
    props: { label: "" },
    children: input,
  },
  {
    id: "field/same-label",
    component: "div",
    children: [
      { component: "Field", props: { label: "Email" }, children: input },
      { component: "Field", props: { label: "Email" }, children: input },
    ],
  },
];
