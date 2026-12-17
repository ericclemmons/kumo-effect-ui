import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const buttonGroupFixtures: ReadonlyArray<Fixture> = [
  {
    id: "button-group/split",
    component: "ButtonGroup",
    props: { "aria-label": "Deploy" },
    children: [
      {
        component: "Button",
        props: { variant: "primary" },
        children: "Deploy",
      },
      {
        component: "Button",
        props: {
          variant: "primary",
          shape: "square",
          "aria-label": "More deploy options",
          icon: { icon: "CaretDown" },
        },
      },
    ],
  },
  {
    id: "button-group/three",
    component: "ButtonGroup",
    props: { "aria-label": "Alignment" },
    children: [
      { component: "Button", children: "Left" },
      { component: "Button", children: "Center" },
      { component: "Button", children: "Right" },
    ],
  },
  {
    id: "button-group/disabled",
    component: "ButtonGroup",
    props: { "aria-label": "Pages" },
    children: [
      { component: "Button", children: "Previous" },
      { component: "Button", props: { disabled: true }, children: "Next" },
    ],
  },
  {
    id: "button-group/mixed",
    component: "ButtonGroup",
    props: { "aria-label": "Docs" },
    children: [
      {
        component: "LinkButton",
        props: { href: "#", variant: "secondary" },
        children: "Docs",
      },
      { component: "Button", props: { size: "sm" }, children: "Copy" },
    ],
  },
];
