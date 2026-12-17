import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const item = (
  label: string,
  props: Record<string, unknown> = {},
): FixtureNode => ({
  component: "TableOfContents.Item",
  props: { href: `#${label.toLowerCase()}`, ...props },
  children: label,
});

const list = (children: ReadonlyArray<FixtureNode>): FixtureNode => ({
  component: "TableOfContents.List",
  children,
});
const title: FixtureNode = {
  component: "TableOfContents.Title",
  children: "On this page",
};

export const tableOfContentsFixtures: ReadonlyArray<Fixture> = [
  {
    id: "table-of-contents/basic",
    component: "TableOfContents",
    children: [
      title,
      list([
        item("Introduction", { active: true }),
        item("Installation"),
        item("Usage"),
      ]),
    ],
  },
  {
    id: "table-of-contents/no-active",
    component: "TableOfContents",
    children: [title, list([item("Introduction"), item("Installation")])],
  },
  {
    id: "table-of-contents/custom-label",
    component: "TableOfContents",
    props: { "aria-label": "Sections", className: "w-56" },
    children: [list([item("Overview", { className: "italic" })])],
  },
  {
    id: "table-of-contents/item-without-href",
    component: "TableOfContents",
    children: [
      list([
        {
          component: "TableOfContents.Item",
          props: { active: true },
          children: "Introduction",
        },
      ]),
    ],
  },
  {
    id: "table-of-contents/group",
    component: "TableOfContents",
    children: [
      title,
      list([
        item("Introduction"),
        {
          component: "TableOfContents.Group",
          props: { label: "Getting Started" },
          children: [item("Installation", { active: true }), item("Setup")],
        },
      ]),
    ],
  },
  {
    id: "table-of-contents/group-link",
    component: "TableOfContents",
    children: [
      list([
        {
          component: "TableOfContents.Group",
          props: { label: "Examples", href: "#examples", active: true },
          children: [item("Variants"), item("Sizes")],
        },
        {
          component: "TableOfContents.Group",
          props: { label: "API", href: "#api", className: "mt-2" },
          children: [item("Props")],
        },
      ]),
    ],
  },
];
