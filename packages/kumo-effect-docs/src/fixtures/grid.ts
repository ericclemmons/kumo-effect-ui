import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const variants = [
  "2up",
  "side-by-side",
  "2-1",
  "1-2",
  "1-3up",
  "3up",
  "4up",
  "6up",
  "1-2-4up",
];
const gaps = ["none", "sm", "base", "lg"];

const items = (count: number): ReadonlyArray<FixtureNode> =>
  Array.from({ length: count }, (_, i) => ({
    component: "GridItem",
    props: { className: "rounded-lg bg-kumo-elevated p-4" },
    children: `Item ${i + 1}`,
  }));

export const gridFixtures: ReadonlyArray<Fixture> = [
  { id: "grid/default", component: "Grid", children: items(3) },
  ...variants.map((variant) => ({
    id: `grid/variant/${variant}`,
    component: "Grid",
    props: { variant },
    children: items(6),
  })),
  ...gaps.map((gap) => ({
    id: `grid/gap/${gap}`,
    component: "Grid",
    props: { variant: "3up", gap },
    children: items(3),
  })),
  {
    id: "grid/mobile-divider",
    component: "Grid",
    props: { variant: "4up", mobileDivider: true },
    children: items(4),
    viewport: { width: 390, height: 844 },
  },
  {
    id: "grid/mobile-divider/ignored",
    component: "Grid",
    props: { variant: "2up", mobileDivider: true },
    children: items(2),
  },
  {
    id: "grid/item/plain",
    component: "Grid",
    props: { variant: "2up" },
    children: [{ component: "GridItem", children: "Plain" }],
  },
];
