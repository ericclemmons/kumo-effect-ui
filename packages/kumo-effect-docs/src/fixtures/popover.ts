import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const click = [{ click: "button" }];
const trigger = (children: FixtureNode = "Open"): FixtureNode => ({
  component: "Popover.Trigger",
  children,
});
const content = (
  props: Record<string, unknown> = {},
  children?: FixtureNode | ReadonlyArray<FixtureNode>,
): FixtureNode => ({
  component: "Popover.Content",
  props,
  children: children ?? [
    { component: "Popover.Title", children: "Popover title" },
    { component: "Popover.Description", children: "Some helpful description." },
  ],
});

export const popoverFixtures: ReadonlyArray<Fixture> = [
  {
    id: "popover/closed",
    component: "Popover",
    children: [trigger(), content()],
  },
  {
    id: "popover/open",
    component: "Popover",
    children: [trigger(), content()],
    steps: click,
  },
  ...["top", "bottom", "left", "right"].map((side) => ({
    id: `popover/side/${side}`,
    component: "Popover",
    children: [trigger(), content({ side })],
    steps: click,
  })),
  ...["start", "end"].map((align) => ({
    id: `popover/align/${align}`,
    component: "Popover",
    children: [trigger(), content({ align })],
    steps: click,
  })),
  {
    id: "popover/render-button",
    component: "Popover",
    children: [
      {
        component: "Popover.Trigger",
        props: {
          render: {
            component: "Button",
            props: { variant: "primary" },
            children: "Open",
          },
        },
      },
      content(),
    ],
    steps: click,
  },
  {
    id: "popover/close",
    component: "Popover",
    children: [
      trigger(),
      content({}, [
        { component: "Popover.Title", children: "Settings" },
        {
          component: "Popover.Description",
          children: "Close me with the button.",
        },
        {
          component: "Popover.Close",
          props: {
            render: {
              component: "Button",
              props: { size: "sm" },
              children: "Close",
            },
          },
        },
      ]),
    ],
    steps: click,
  },
  {
    id: "popover/escape",
    component: "Popover",
    children: [trigger(), content()],
    steps: [{ click: "button" }, { press: "Escape" }],
  },
];
