import type { Fixture } from "@kumo-effect/kumo/fixtures";

const tabs = [
  { value: "overview", label: "Overview" },
  { value: "metrics", label: "Metrics" },
  { value: "settings", label: "Settings" },
];

const variants = ["segmented", "underline"];
const sizes = ["base", "sm"];

export const tabsFixtures: ReadonlyArray<Fixture> = [
  ...variants.flatMap((variant) =>
    sizes.flatMap((size) => [
      {
        id: `tabs/${variant}/${size}/default`,
        component: "Tabs",
        props: { variant, size, tabs },
      },
      {
        id: `tabs/${variant}/${size}/selected`,
        component: "Tabs",
        props: { variant, size, tabs, selectedValue: "metrics" },
      },
      {
        id: `tabs/${variant}/${size}/disabled`,
        component: "Tabs",
        props: {
          variant,
          size,
          tabs: [tabs[0], { ...tabs[1], disabled: true }, tabs[2]],
        },
      },
    ]),
  ),
  {
    id: "tabs/controlled",
    component: "Tabs",
    props: { tabs, value: "settings" },
  },
  {
    id: "tabs/first-disabled",
    component: "Tabs",
    props: { tabs: [{ ...tabs[0], disabled: true }, tabs[1], tabs[2]] },
  },
  {
    id: "tabs/aria-label",
    component: "Tabs",
    props: { tabs, "aria-label": "Sections" },
  },
  {
    id: "tabs/class-names",
    component: "Tabs",
    props: {
      tabs: [{ ...tabs[0], className: "tab-x" }, tabs[1]],
      className: "w-80",
      listClassName: "list-x",
      indicatorClassName: "ind-x",
    },
  },
  {
    id: "tabs/overflow",
    component: "Tabs",
    props: {
      className: "w-80",
      tabs: Array.from({ length: 10 }, (_, i) => ({
        value: `tab-${i + 1}`,
        label: `Section ${i + 1}`,
      })),
    },
  },
  { id: "tabs/empty", component: "Tabs", props: { tabs: [] } },
];
