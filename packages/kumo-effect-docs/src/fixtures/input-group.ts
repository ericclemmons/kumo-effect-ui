import type { Fixture } from "@kumo-effect/kumo/fixtures";

const sizes = ["xs", "sm", "base", "lg"];
const input = (props: Record<string, unknown> = {}) => ({
  component: "InputGroup.Input",
  props: { placeholder: "Search", "aria-label": "Search", ...props },
});
const searchAddon = {
  component: "InputGroup.Addon",
  children: { icon: "MagnifyingGlass" },
};

export const inputGroupFixtures: ReadonlyArray<Fixture> = [
  ...sizes.map((size) => ({
    id: `input-group/${size}/addon`,
    component: "InputGroup",
    props: { size },
    children: [searchAddon, input()],
  })),
  {
    id: "input-group/addon-end-text",
    component: "InputGroup",
    children: [
      input({ placeholder: "example" }),
      {
        component: "InputGroup.Addon",
        props: { align: "end" },
        children: ".com",
      },
    ],
  },
  {
    id: "input-group/suffix",
    component: "InputGroup",
    children: [
      input({ value: "my-worker" }),
      { component: "InputGroup.Suffix", children: ".workers.dev" },
    ],
  },
  {
    id: "input-group/label-description",
    component: "InputGroup",
    children: [
      { component: "InputGroup.Label", children: "https://" },
      input({ placeholder: "domain" }),
      { component: "InputGroup.Description", children: "/path" },
    ],
  },
  {
    id: "input-group/ghost-button",
    component: "InputGroup",
    children: [
      input(),
      {
        component: "InputGroup.Addon",
        props: { align: "end" },
        children: {
          component: "InputGroup.Button",
          props: { "aria-label": "Clear", icon: { icon: "X" } },
        },
      },
    ],
  },
  {
    id: "input-group/individual",
    component: "InputGroup",
    children: [
      input(),
      {
        component: "InputGroup.Button",
        props: { variant: "secondary" },
        children: "Copy",
      },
    ],
  },
  {
    id: "input-group/hybrid",
    component: "InputGroup",
    children: [
      searchAddon,
      input(),
      {
        component: "InputGroup.Button",
        props: { variant: "primary" },
        children: "Go",
      },
    ],
  },
  {
    id: "input-group/hybrid-label",
    component: "InputGroup",
    props: { label: "Search" },
    children: [
      searchAddon,
      input(),
      {
        component: "InputGroup.Button",
        props: { variant: "primary" },
        children: "Go",
      },
    ],
  },
  {
    id: "input-group/label",
    component: "InputGroup",
    props: { label: "Domain", description: "Your site" },
    children: [searchAddon, input()],
  },
  {
    id: "input-group/error",
    component: "InputGroup",
    props: { label: "Domain", error: { message: "Taken", match: true } },
    children: [input({ value: "taken" })],
  },
  {
    id: "input-group/disabled",
    component: "InputGroup",
    props: { disabled: true },
    children: [searchAddon, input()],
  },
  {
    id: "input-group/individual-label",
    component: "InputGroup",
    props: { label: "Token" },
    children: [
      input(),
      {
        component: "InputGroup.Button",
        props: { variant: "secondary" },
        children: "Copy",
      },
    ],
  },
  {
    id: "input-group/same-unlabelled",
    component: "div",
    children: [
      { component: "InputGroup", children: [searchAddon, input()] },
      { component: "InputGroup", children: [searchAddon, input()] },
    ],
  },
];
