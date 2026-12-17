import type { Fixture } from "@kumo-effect/kumo/fixtures";

const hover = [{ hover: "button" }];

export const tooltipFixtures: ReadonlyArray<Fixture> = [
  {
    id: "tooltip/default",
    component: "Tooltip",
    props: { content: "Add new item" },
    children: "Hover me",
  },
  {
    id: "tooltip/hover",
    component: "Tooltip",
    props: { content: "Add new item" },
    children: "Hover me",
    steps: hover,
  },
  ...["top", "bottom", "left", "right"].map((side) => ({
    id: `tooltip/side/${side}`,
    component: "Tooltip",
    props: { content: `Tooltip on ${side}`, side },
    children: "Hover me",
    steps: hover,
    viewport: { width: 480, height: 320 },
  })),
  ...["start", "end"].map((align) => ({
    id: `tooltip/align/${align}`,
    component: "Tooltip",
    props: { content: `Aligned ${align}`, side: "bottom", align },
    children: "Hover me",
    steps: hover,
  })),
  {
    id: "tooltip/disabled",
    component: "Tooltip",
    props: { content: "Hidden", disabled: true },
    children: "Hover me",
  },
  {
    id: "tooltip/render-button",
    component: "Tooltip",
    props: {
      content: "Add new item",
      render: {
        component: "Button",
        props: { shape: "square", icon: { icon: "Plus" }, "aria-label": "Add" },
      },
    },
    steps: hover,
  },
  {
    id: "tooltip/button-title",
    component: "Button",
    props: { title: "Save changes" },
    children: "Save",
    steps: hover,
  },
  {
    id: "tooltip/focus",
    component: "Tooltip",
    props: { content: "Focused" },
    children: "Tab to me",
    steps: [{ press: "Tab" }],
  },
];
