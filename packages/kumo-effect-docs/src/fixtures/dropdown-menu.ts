import type {
  Fixture,
  FixtureNode,
  FixtureStep,
} from "@kumo-effect/kumo/fixtures";

const click = [{ click: "button" }];
const trigger: FixtureNode = {
  component: "DropdownMenu.Trigger",
  props: { render: { component: "Button", children: "Actions" } },
};
const item = (
  children: string,
  props: Record<string, unknown> = {},
): FixtureNode => ({
  component: "DropdownMenu.Item",
  props,
  children,
});
const menu = (
  children: ReadonlyArray<FixtureNode>,
  content: Record<string, unknown> = {},
): ReadonlyArray<FixtureNode> => [
  trigger,
  { component: "DropdownMenu.Content", props: content, children },
];
const basic = [
  item("Edit"),
  item("Duplicate"),
  { component: "DropdownMenu.Separator" },
  item("Delete", { variant: "danger" }),
];

export const dropdownMenuFixtures: ReadonlyArray<Fixture> = [
  {
    id: "dropdown-menu/closed",
    component: "DropdownMenu",
    children: menu(basic),
  },
  {
    id: "dropdown-menu/open",
    component: "DropdownMenu",
    children: menu(basic),
    steps: click,
  },
  {
    id: "dropdown-menu/icons",
    component: "DropdownMenu",
    children: menu([
      item("Edit", { icon: { icon: "PencilSimple" } }),
      item("Copy", { icon: { icon: "Copy" } }),
      item("No icon"),
      { component: "DropdownMenu.Separator" },
      item("Delete", { icon: { icon: "Trash" }, variant: "danger" }),
    ]),
    steps: click,
  },
  {
    id: "dropdown-menu/label-shortcut",
    component: "DropdownMenu",
    children: menu([
      {
        component: "DropdownMenu.Group",
        children: [
          { component: "DropdownMenu.Label", children: "My account" },
          {
            component: "DropdownMenu.Item",
            children: [
              "Profile",
              { component: "DropdownMenu.Shortcut", children: "⇧⌘P" },
            ],
          },
          {
            component: "DropdownMenu.Item",
            props: { disabled: true },
            children: "Billing",
          },
          item("Settings", { selected: true }),
        ],
      },
    ]),
    steps: click,
  },
  {
    id: "dropdown-menu/checkbox",
    component: "DropdownMenu",
    children: menu([
      {
        component: "DropdownMenu.CheckboxItem",
        props: { checked: true },
        children: "Show status bar",
      },
      {
        component: "DropdownMenu.CheckboxItem",
        props: { checked: false },
        children: "Show panel",
      },
    ]),
    steps: click,
  },
  {
    id: "dropdown-menu/radio",
    component: "DropdownMenu",
    children: menu([
      {
        component: "DropdownMenu.RadioGroup",
        props: { value: "top" },
        children: [
          {
            component: "DropdownMenu.RadioItem",
            props: { value: "top" },
            children: ["Top", { component: "DropdownMenu.RadioItemIndicator" }],
          },
          {
            component: "DropdownMenu.RadioItem",
            props: { value: "bottom" },
            children: [
              "Bottom",
              { component: "DropdownMenu.RadioItemIndicator" },
            ],
          },
        ],
      },
    ]),
    steps: click,
  },
  {
    // Open on first render, so dom-parity compares the menu's DOM; not
    // modal, so React adds no focus guards around the trigger.
    id: "dropdown-menu/radio-open",
    component: "DropdownMenu",
    props: { defaultOpen: true, modal: false },
    children: menu([
      {
        component: "DropdownMenu.RadioGroup",
        props: { value: "top" },
        children: [
          {
            component: "DropdownMenu.RadioItem",
            props: { value: "top" },
            children: ["Top", { component: "DropdownMenu.RadioItemIndicator" }],
          },
          {
            component: "DropdownMenu.RadioItem",
            props: { value: "bottom" },
            children: [
              "Bottom",
              { component: "DropdownMenu.RadioItemIndicator" },
            ],
          },
        ],
      },
    ]),
  },
  {
    id: "dropdown-menu/keyboard",
    component: "DropdownMenu",
    children: menu(basic),
    steps: [
      { focus: "button" },
      { press: "ArrowDown" },
      { press: "ArrowDown" },
    ],
  },
  {
    id: "dropdown-menu/hover-item",
    component: "DropdownMenu",
    children: menu(basic),
    steps: [{ click: "button" }, { hoverText: "Duplicate" }],
  },
  {
    id: "dropdown-menu/link-item",
    component: "DropdownMenu",
    props: { defaultOpen: true, modal: false },
    children: menu([
      {
        component: "DropdownMenu.LinkItem",
        props: { href: "/settings" },
        children: "Settings",
      },
      {
        component: "DropdownMenu.LinkItem",
        props: {
          href: "https://developers.cloudflare.com",
          target: "_blank",
          rel: "noopener noreferrer",
        },
        children: "Docs",
      },
    ]),
  },
  ...(
    [
      ["trigger", [{ click: "button" }]],
      ["open", [{ click: "button" }, { hoverText: "Share", wait: 400 }]],
      [
        "keyboard",
        [
          { focus: "button" },
          { press: "ArrowDown" },
          { press: "ArrowDown" },
          { press: "ArrowDown" },
          { press: "ArrowRight" },
        ],
      ],
    ] satisfies ReadonlyArray<[string, ReadonlyArray<FixtureStep>]>
  ).map(([name, steps]) => ({
    id: `dropdown-menu/submenu-${name}`,
    component: "DropdownMenu",
    children: menu([
      item("Edit"),
      item("Duplicate"),
      {
        component: "DropdownMenu.Sub",
        children: [
          { component: "DropdownMenu.SubTrigger", children: "Share" },
          {
            component: "DropdownMenu.SubContent",
            children: [item("Email"), item("Copy link")],
          },
        ],
      },
    ]),
    steps,
  })),
  {
    id: "dropdown-menu/align-start",
    component: "DropdownMenu",
    children: menu(basic, { align: "start" }),
    steps: click,
  },
];
