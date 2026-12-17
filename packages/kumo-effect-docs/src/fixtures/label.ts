import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const labelFixtures: ReadonlyArray<Fixture> = [
  { id: "label/default", component: "Label", children: "Email" },
  {
    id: "label/optional",
    component: "Label",
    props: { showOptional: true },
    children: "Middle name",
  },
  {
    id: "label/optional-custom",
    component: "Label",
    props: { showOptional: true, optionalLabel: "(not required)" },
    children: "Phone",
  },
  {
    id: "label/tooltip",
    component: "Label",
    props: { tooltip: "We'll use this to send you updates" },
    children: "Email",
  },
  {
    id: "label/html-for",
    component: "Label",
    props: { htmlFor: "email" },
    children: "Email",
  },
  {
    id: "label/as-content",
    component: "Label",
    props: { asContent: true, showOptional: true },
    children: "Email",
  },
  {
    id: "label/same-tooltip",
    component: "div",
    children: [
      { component: "Label", props: { tooltip: "Help" }, children: "Email" },
      { component: "Label", props: { tooltip: "Help" }, children: "Email" },
    ],
  },
];
