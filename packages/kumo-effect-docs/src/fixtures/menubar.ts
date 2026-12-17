import type { Fixture } from "@kumo-effect/kumo/fixtures";

const options = [
  { icon: { node: { icon: "TextB" } }, tooltip: "Bold" },
  { icon: { node: { icon: "TextItalic" } }, tooltip: "Italic" },
  { icon: { node: { icon: "TextUnderline" } }, tooltip: "Underline" },
];

export const menuBarFixtures: ReadonlyArray<Fixture> = [
  {
    id: "menubar/default",
    component: "MenuBar",
    props: { isActive: 0, options },
  },
  {
    id: "menubar/none-active",
    component: "MenuBar",
    props: { isActive: undefined, options },
  },
  {
    id: "menubar/hover",
    component: "MenuBar",
    props: { isActive: 1, options },
    steps: [{ hover: "button:nth-of-type(1)" }],
  },
  {
    id: "menubar/keyboard",
    component: "MenuBar",
    props: { isActive: 0, options },
    steps: [{ press: "Tab" }, { press: "ArrowRight" }],
  },
  {
    id: "menubar/option-ids",
    component: "MenuBar",
    props: {
      isActive: "italic",
      optionIds: true,
      options: options.map((o, i) => ({
        ...o,
        id: ["bold", "italic", "underline"][i],
      })),
    },
  },
];
