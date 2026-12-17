import type { Fixture } from "@kumo-effect/kumo/fixtures";

const groups = [
  {
    label: "Components",
    items: [
      { id: "button", title: "Button" },
      { id: "badge", title: "Badge" },
      { id: "banner", title: "Banner" },
    ],
  },
  {
    label: "Pages",
    items: [
      { id: "home", title: "Home" },
      { id: "colors", title: "Colors" },
    ],
  },
];

const resultGroups = [
  {
    label: "Docs",
    items: [
      {
        id: "button",
        title: "Button",
        breadcrumbs: ["Components"],
        titleHighlights: [[0, 1]],
      },
      { id: "badge", title: "Badge", description: "Status labels" },
      { id: "github", title: "GitHub", external: true },
    ],
  },
];

const flat = [
  { id: "new", title: "New project" },
  { id: "open", title: "Open project" },
  { id: "settings", title: "Settings", disabled: true },
];

export const commandPaletteFixtures: ReadonlyArray<Fixture> = [
  {
    id: "command-palette/panel/groups",
    component: "CommandPaletteDemo",
    props: { groups },
  },
  {
    id: "command-palette/panel/result-items",
    component: "CommandPaletteDemo",
    props: { groups: resultGroups, result: true },
  },
  {
    id: "command-palette/panel/flat",
    component: "CommandPaletteDemo",
    props: { flat },
  },
  {
    id: "command-palette/panel/query",
    component: "CommandPaletteDemo",
    props: { groups, value: "bu" },
  },
  {
    id: "command-palette/panel/empty",
    component: "CommandPaletteDemo",
    props: { groups: [] },
  },
  {
    id: "command-palette/panel/loading",
    component: "CommandPaletteDemo",
    props: { groups, loading: true },
  },
  {
    id: "command-palette/dialog",
    component: "CommandPaletteDemo",
    props: { groups, dialog: true },
  },
];
