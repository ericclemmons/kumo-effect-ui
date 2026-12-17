import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const link = (
  label: string,
  props: Record<string, unknown> = {},
): FixtureNode => ({
  component: "Breadcrumbs.Link",
  props: { href: "#", ...props },
  children: label,
});
const separator: FixtureNode = { component: "Breadcrumbs.Separator" };
const current = (
  label: string | undefined,
  props: Record<string, unknown> = {},
): FixtureNode => ({
  component: "Breadcrumbs.Current",
  props,
  ...(label !== undefined ? { children: label } : {}),
});
const house = { node: { icon: "House" } };

const trail: ReadonlyArray<FixtureNode> = [
  link("Home"),
  separator,
  link("Docs"),
  separator,
  current("Breadcrumbs"),
];

export const breadcrumbsFixtures: ReadonlyArray<Fixture> = [
  ...["base", "sm"].map((size) => ({
    id: `breadcrumbs/${size}/default`,
    component: "Breadcrumbs",
    props: { size },
    children: trail,
  })),
  {
    id: "breadcrumbs/icons",
    component: "Breadcrumbs",
    children: [
      link("Home", { icon: house }),
      separator,
      link("Projects"),
      separator,
      current("Current Project"),
    ],
  },
  {
    id: "breadcrumbs/loading",
    component: "Breadcrumbs",
    children: [
      link("Home", { icon: house }),
      separator,
      link("Docs"),
      separator,
      current(undefined, { loading: true }),
    ],
  },
  {
    id: "breadcrumbs/root",
    component: "Breadcrumbs",
    children: [current("Worker Analytics", { icon: house })],
  },
  {
    id: "breadcrumbs/two",
    component: "Breadcrumbs",
    children: [link("Home"), separator, current("Breadcrumbs")],
  },
  {
    id: "breadcrumbs/clipboard",
    component: "Breadcrumbs",
    children: [
      link("Home"),
      separator,
      current("Breadcrumbs"),
      { component: "Breadcrumbs.Clipboard", props: { text: "#" } },
    ],
  },
  {
    id: "breadcrumbs/long-clipboard",
    component: "Breadcrumbs",
    children: [
      ...trail,
      { component: "Breadcrumbs.Clipboard", props: { text: "#" } },
    ],
  },
  {
    id: "breadcrumbs/aria-label",
    component: "Breadcrumbs",
    props: { "aria-label": "You are here", className: "max-w-80" },
    children: trail,
  },
  {
    id: "breadcrumbs/mobile",
    component: "Breadcrumbs",
    viewport: { width: 375, height: 200 },
    children: trail,
  },
];
