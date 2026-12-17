import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const click = [{ click: "button" }];
const trigger: FixtureNode = {
  component: "Dialog.Trigger",
  props: { render: { component: "Button", children: "Open dialog" } },
};
const body = (title = "Delete project"): ReadonlyArray<FixtureNode> => [
  {
    component: "Dialog.Title",
    props: { className: "mb-2 text-xl font-semibold" },
    children: title,
  },
  {
    component: "Dialog.Description",
    props: { className: "text-kumo-subtle" },
    children: "This permanently deletes the project and all of its data.",
  },
  {
    component: "Dialog.Close",
    props: {
      render: {
        component: "Button",
        props: { variant: "secondary", className: "mt-4" },
        children: "Cancel",
      },
    },
  },
];
const content = (
  props: Record<string, unknown> = {},
  title?: string,
): FixtureNode => ({
  component: "Dialog",
  props: { className: "p-6", ...props },
  children: body(title),
});

export const dialogFixtures: ReadonlyArray<Fixture> = [
  {
    id: "dialog/closed",
    component: "Dialog.Root",
    children: [trigger, content()],
  },
  {
    id: "dialog/open",
    component: "Dialog.Root",
    children: [trigger, content()],
    steps: click,
    viewport: { width: 800, height: 600 },
  },
  ...["sm", "lg", "xl"].map((size) => ({
    id: `dialog/size/${size}`,
    component: "Dialog.Root",
    children: [trigger, content({ size })],
    steps: click,
    viewport: { width: 1024, height: 600 },
  })),
  {
    id: "dialog/alertdialog",
    component: "Dialog.Root",
    props: { role: "alertdialog" },
    children: [trigger, content({}, "Are you sure?")],
    steps: click,
  },
  {
    id: "dialog/escape",
    component: "Dialog.Root",
    children: [trigger, content()],
    steps: [{ click: "button" }, { press: "Escape" }],
  },
  {
    id: "dialog/default-open",
    component: "Dialog.Root",
    props: { defaultOpen: true },
    children: [trigger, content()],
  },
];
