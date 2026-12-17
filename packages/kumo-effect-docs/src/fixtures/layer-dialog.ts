import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const desktop = { width: 1024, height: 640 };
const mobile = { width: 400, height: 640 };
const open = [{ click: "button", wait: 700 }];
const trigger: FixtureNode = {
  component: "LayerDialog.Trigger",
  props: { render: { component: "Button", children: "Open dialog" } },
};
const title: FixtureNode = {
  component: "LayerDialog.Title",
  children: "Configure custom hostname",
};
const description: FixtureNode = {
  component: "LayerDialog.Description",
  children: "Route requests for this hostname to your Worker.",
};
const body: FixtureNode = {
  component: "LayerDialog.Body",
  children: "Requests to api.example.com reach this Worker once DNS resolves.",
};
const actions = (
  action: Record<string, unknown> = {},
  props: Record<string, unknown> = {},
): FixtureNode => ({
  component: "LayerDialog.Actions",
  props,
  children: {
    component: "LayerDialog.Action",
    props: action,
    children: "Save hostname",
  },
});

const dialog = (
  id: string,
  children: ReadonlyArray<FixtureNode>,
  options: {
    root?: string;
    rootProps?: Record<string, unknown>;
    content?: Record<string, unknown>;
    viewport?: typeof desktop;
    steps?: Fixture["steps"];
  } = {},
): Fixture => ({
  id: `layer-dialog/${id}`,
  component: options.root ?? "LayerDialog.Root",
  props: options.rootProps ?? {},
  children: [
    trigger,
    {
      component: "LayerDialog.Content",
      props: options.content ?? {},
      children,
    },
  ],
  viewport: options.viewport ?? desktop,
  steps: options.steps ?? open,
});

const menu = (disabled = false): ReadonlyArray<FixtureNode> => [
  {
    component: "DropdownMenu.Item",
    props: disabled ? { disabled } : {},
    children: "Save as draft",
  },
];
// Steps reach only #fixture-root, and the dialog is in a portal: Tab from the
// popup through Close and the action to the menu trigger.
const openMenu = [
  ...open,
  { press: "Tab" },
  { press: "Tab" },
  { press: "Tab" },
  { press: "Enter", wait: 400 },
];

export const layerDialogFixtures: ReadonlyArray<Fixture> = [
  dialog("closed", [title, description, body], { steps: [] }),
  dialog("default", [title, description, body]),
  dialog("no-description", [title, body]),
  dialog("actions", [title, description, body, actions()]),
  dialog("dismiss-label", [
    title,
    description,
    body,
    actions({}, { dismissLabel: "Cancel" }),
  ]),
  dialog("destructive", [
    title,
    description,
    body,
    actions({ variant: "destructive" }),
  ]),
  dialog("disabled-action", [
    title,
    description,
    body,
    actions({ disabled: true }),
  ]),
  dialog("size-sm", [title, description, body], { content: { size: "sm" } }),
  dialog("size-xl", [title, description, body], { content: { size: "xl" } }),
  dialog("top", [title, description, body], {
    content: { verticalAlign: "top" },
  }),
  dialog(
    "alert",
    [title, description, body, actions({ variant: "destructive" })],
    { root: "LayerDialog.Alert" },
  ),
  dialog("dismiss-disabled", [title, description, body, actions()], {
    rootProps: { dismissDisabled: true },
  }),
  dialog("escape", [title, description, body], {
    steps: [...open, { press: "Escape", wait: 700 }],
  }),
  dialog("mobile", [title, description, body], { viewport: mobile }),
  dialog("menu", [
    title,
    description,
    body,
    actions({ menu: menu(), menuLabel: "Save options" }),
  ]),
  dialog(
    "menu-open",
    [
      title,
      description,
      body,
      actions({ menu: menu(), menuLabel: "Save options" }),
    ],
    { steps: openMenu },
  ),
  dialog(
    "menu-alert",
    [
      title,
      description,
      body,
      actions({
        variant: "destructive",
        menu: menu(),
        menuLabel: "Save options",
      }),
    ],
    { root: "LayerDialog.Alert" },
  ),
  dialog("menu-disabled", [
    title,
    description,
    body,
    actions({ disabled: true, menu: menu(true), menuLabel: "Save options" }),
  ]),
  dialog(
    "menu-mobile",
    [
      title,
      description,
      body,
      actions({ menu: menu(), menuLabel: "Save options" }),
    ],
    { viewport: mobile },
  ),
  dialog("mobile-actions", [title, description, body, actions()], {
    viewport: mobile,
  }),
];
