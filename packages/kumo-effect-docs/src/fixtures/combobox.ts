import type { Fixture } from "@kumo-effect/kumo/fixtures";

const fruits = ["Apple", "Banana", "Cherry", "Grape"];
const databases = [
  { value: "postgres", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "sqlite", label: "SQLite" },
];
const servers = [
  {
    value: "Asia",
    items: [
      { label: "Japan", value: "japan" },
      { label: "India", value: "india" },
    ],
  },
  {
    value: "Europe",
    items: [
      { label: "France", value: "france" },
      { label: "Spain", value: "spain" },
    ],
  },
];
const viewport = { width: 360, height: 280 };

const caret = { icon: "CaretUpDown" };

export const comboboxFixtures: ReadonlyArray<Fixture> = [
  {
    id: "combobox/input",
    component: "ComboboxDemo",
    props: { trigger: "input", items: fruits, placeholder: "Please select" },
  },
  {
    id: "combobox/input-value",
    component: "ComboboxDemo",
    props: {
      trigger: "input",
      items: fruits,
      placeholder: "Please select",
      root: { defaultValue: "Banana" },
    },
  },
  {
    id: "combobox/input-label",
    component: "ComboboxDemo",
    props: {
      trigger: "input",
      items: fruits,
      root: { label: "Fruit", description: "Pick one" },
    },
  },
  {
    id: "combobox/input-error",
    component: "ComboboxDemo",
    props: {
      trigger: "input",
      items: fruits,
      root: { label: "Fruit", error: "Required" },
    },
  },
  {
    id: "combobox/input-sm-disabled",
    component: "ComboboxDemo",
    props: {
      trigger: "input",
      items: fruits,
      placeholder: "Pick",
      root: { size: "sm", disabled: true },
    },
  },
  {
    id: "combobox/value",
    component: "ComboboxDemo",
    props: {
      trigger: "value",
      items: databases,
      placeholder: "Select a database",
    },
  },
  {
    id: "combobox/value-selected",
    component: "ComboboxDemo",
    props: {
      trigger: "value",
      items: databases,
      root: { defaultValue: databases[1] },
    },
  },
  {
    id: "combobox/multiple",
    component: "ComboboxDemo",
    props: {
      trigger: "multiple",
      items: fruits,
      placeholder: "Add fruit",
      root: { multiple: true, defaultValue: ["Apple", "Cherry"] },
    },
  },
  {
    id: "combobox/input-open",
    component: "ComboboxDemo",
    props: {
      trigger: "input",
      items: fruits,
      empty: "No fruit found.",
      root: { defaultOpen: true, defaultValue: "Banana" },
    },
    viewport,
  },
  {
    id: "combobox/value-open",
    component: "ComboboxDemo",
    props: {
      trigger: "value",
      items: databases,
      placeholder: "Select a database",
      root: { defaultOpen: true },
    },
    viewport,
  },
  {
    id: "combobox/grouped-open",
    component: "ComboboxDemo",
    props: {
      trigger: "input",
      items: [],
      groups: servers,
      placeholder: "Server",
      root: { defaultOpen: true },
    },
    viewport: { width: 360, height: 360 },
  },
  {
    id: "combobox/custom-trigger",
    component: "ComboboxCustomTriggerDemo",
    props: { caret },
  },
  {
    id: "combobox/custom-trigger-open",
    component: "ComboboxCustomTriggerDemo",
    props: { caret, open: true },
  },
  {
    id: "combobox/same-label",
    component: "div",
    children: [
      {
        component: "ComboboxDemo",
        props: { trigger: "input", items: fruits, root: { label: "Fruit" } },
      },
      {
        component: "ComboboxDemo",
        props: { trigger: "input", items: fruits, root: { label: "Fruit" } },
      },
    ],
  },
];
