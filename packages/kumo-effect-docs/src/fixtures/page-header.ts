import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const link = (label: string, props: Record<string, unknown> = {}) => ({
  component: "Breadcrumbs.Link",
  props: { href: "#", ...props },
  children: label,
});
const separator: FixtureNode = { component: "Breadcrumbs.Separator" };
const current = (label: string, props: Record<string, unknown> = {}) => ({
  component: "Breadcrumbs.Current",
  props,
  children: label,
});
const breadcrumbs = (...children: ReadonlyArray<FixtureNode>) => ({
  node: { component: "Breadcrumbs", children },
});
const trail = breadcrumbs(
  link("Home"),
  separator,
  link("Products"),
  separator,
  current("Page title"),
);
const tabs = [
  { label: "Overview", value: "overview" },
  { label: "Analytics", value: "analytics" },
  { label: "Settings", value: "settings" },
];
const actions: ReadonlyArray<FixtureNode> = [
  {
    component: "Button",
    props: { variant: "outline", size: "sm" },
    children: "Export",
  },
  {
    component: "Button",
    props: {
      variant: "primary",
      size: "sm",
      icon: { node: { icon: "Plus", props: { size: 16 } } },
    },
    children: "New Item",
  },
];
const viewport = { width: 800, height: 320 };

export const pageHeaderFixtures: ReadonlyArray<Fixture> = [
  {
    id: "page-header/basic",
    component: "PageHeader",
    props: {
      breadcrumbs: breadcrumbs(link("Home"), separator, current("Dashboard")),
    },
  },
  {
    id: "page-header/icons",
    component: "PageHeader",
    props: {
      breadcrumbs: breadcrumbs(
        link("Home", {
          icon: { node: { icon: "House", props: { size: 16 } } },
        }),
        separator,
        current("Settings", {
          icon: { node: { icon: "Gear", props: { size: 16 } } },
        }),
      ),
    },
  },
  {
    id: "page-header/title",
    component: "PageHeader",
    props: { breadcrumbs: trail, title: "Page title" },
  },
  {
    id: "page-header/description",
    component: "PageHeader",
    props: {
      breadcrumbs: trail,
      description:
        "Action-led, value-oriented description of what this page does.",
    },
    viewport,
  },
  {
    id: "page-header/tabs",
    component: "PageHeader",
    props: { breadcrumbs: trail, tabs, defaultTab: "overview" },
    viewport,
  },
  {
    id: "page-header/tabs/no-default",
    component: "PageHeader",
    props: { breadcrumbs: trail, tabs },
    viewport,
  },
  {
    id: "page-header/tabs/click",
    component: "PageHeader",
    props: { breadcrumbs: trail, tabs, defaultTab: "overview" },
    steps: [{ click: "[role=tab]:nth-child(2)" }],
    viewport,
  },
  ...["compact", "base", "relaxed"].map((spacing) => ({
    id: `page-header/spacing/${spacing}`,
    component: "PageHeader",
    props: {
      spacing,
      breadcrumbs: trail,
      title: "Page title",
      description:
        "Action-led, value-oriented description of what this page does.",
      tabs,
      defaultTab: "overview",
    },
    children: actions,
    viewport,
  })),
];
