import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const toolbarFixtures: ReadonlyArray<Fixture> = [
  {
    id: "toolbar/buttons",
    component: "Toolbar",
    props: { "aria-label": "Formatting" },
    children: [
      {
        component: "Toolbar.Button",
        props: { icon: { icon: "TextB" }, "aria-label": "Bold" },
      },
      {
        component: "Toolbar.Button",
        props: { icon: { icon: "TextItalic" }, "aria-label": "Italic" },
      },
      { component: "Toolbar.Button", children: "Clear" },
    ],
  },
  {
    id: "toolbar/disabled",
    component: "Toolbar",
    children: [
      { component: "Toolbar.Button", children: "Undo" },
      {
        component: "Toolbar.Button",
        props: { disabled: true },
        children: "Redo",
      },
      {
        component: "Toolbar.Button",
        props: { loading: true },
        children: "Save",
      },
    ],
  },
  {
    id: "toolbar/link",
    component: "Toolbar",
    children: [
      {
        component: "Toolbar.Button",
        props: { icon: { icon: "Plus" } },
        children: "New",
      },
      {
        component: "Toolbar.Link",
        props: { href: "#", icon: { icon: "BookOpen" } },
        children: "Docs",
      },
    ],
  },
  ...["xs", "sm", "lg"].map((size) => ({
    id: `toolbar/size/${size}`,
    component: "Toolbar",
    props: { size },
    children: [
      { component: "Toolbar.Button", children: "One" },
      { component: "Toolbar.Button", children: "Two" },
    ],
  })),
  {
    id: "toolbar/input",
    component: "Toolbar",
    props: { "aria-label": "Records" },
    children: [
      {
        component: "Toolbar.Input",
        props: { "aria-label": "Search records", placeholder: "Search" },
      },
      { component: "Toolbar.Button", children: "Filter" },
    ],
  },
  {
    id: "toolbar/input-group",
    component: "Toolbar",
    props: { "aria-label": "Subdomain" },
    children: [
      {
        component: "Toolbar.InputGroup",
        props: { "aria-label": "Worker subdomain", className: "flex-1" },
        children: [
          {
            component: "InputGroup.Input",
            props: { placeholder: "my-worker" },
          },
          { component: "InputGroup.Suffix", children: ".workers.dev" },
        ],
      },
      { component: "Toolbar.Button", children: "Save" },
    ],
  },
  { id: "toolbar/select", component: "ToolbarSelectDemo" },
  {
    id: "toolbar/select-open",
    component: "ToolbarSelectDemo",
    props: { open: true },
  },
  { id: "toolbar/combobox", component: "ToolbarComboboxDemo" },
  {
    id: "toolbar/combobox-open",
    component: "ToolbarComboboxDemo",
    props: { open: true },
  },
];
