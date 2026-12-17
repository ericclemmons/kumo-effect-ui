import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const tagInputFixtures: ReadonlyArray<Fixture> = [
  {
    id: "tag-input/empty",
    component: "TagInput",
    props: { placeholder: "Add a tag" },
  },
  {
    id: "tag-input/values",
    component: "TagInput",
    props: { defaultValue: ["react", "effect"], "aria-label": "Tags" },
  },
  {
    id: "tag-input/controlled",
    component: "TagInput",
    props: { value: ["alpha", "beta", "gamma"], "aria-label": "Tags" },
  },
  {
    id: "tag-input/label",
    component: "TagInput",
    props: { label: "Domains", defaultValue: ["example.com"] },
  },
  {
    id: "tag-input/description",
    component: "TagInput",
    props: {
      label: "Domains",
      description: "Press Enter to add",
      defaultValue: ["example.com"],
    },
  },
  {
    id: "tag-input/error",
    component: "TagInput",
    props: { label: "Domains", error: "Too many", value: ["a.com"] },
  },
  {
    id: "tag-input/disabled",
    component: "TagInput",
    props: { value: ["locked"], disabled: true, "aria-label": "Tags" },
  },
  {
    id: "tag-input/read-only",
    component: "TagInput",
    props: { value: ["fixed"], readOnly: true, "aria-label": "Tags" },
  },
  {
    id: "tag-input/name",
    component: "TagInput",
    props: { name: "tags", value: ["one", "two"], "aria-label": "Tags" },
  },
  {
    id: "tag-input/required",
    component: "TagInput",
    props: { required: true, "aria-label": "Tags" },
  },
  {
    id: "tag-input/variant-error",
    component: "TagInput",
    props: { variant: "error", value: ["bad"], "aria-label": "Tags" },
  },
  {
    id: "tag-input/same-label",
    component: "div",
    children: [
      { component: "TagInput", props: { label: "Domains" } },
      { component: "TagInput", props: { label: "Domains" } },
    ],
  },
];
