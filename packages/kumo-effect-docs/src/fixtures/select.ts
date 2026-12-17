import type { Fixture } from "@kumo-effect/kumo/fixtures";

const fruits = { apple: "Apple", banana: "Banana", cherry: "Cherry" };

export const selectFixtures: ReadonlyArray<Fixture> = [
  {
    id: "select/placeholder",
    component: "Select",
    props: { items: fruits, placeholder: "Pick a fruit" },
  },
  {
    id: "select/default-value",
    component: "Select",
    props: { items: fruits, defaultValue: "banana", "aria-label": "Fruit" },
  },
  {
    id: "select/label",
    component: "Select",
    props: { items: fruits, label: "Fruit", placeholder: "Pick a fruit" },
  },
  {
    id: "select/label-description",
    component: "Select",
    props: {
      items: fruits,
      label: "Fruit",
      description: "Your favourite",
      required: false,
      placeholder: "Pick",
    },
  },
  {
    id: "select/error",
    component: "Select",
    props: {
      items: fruits,
      label: "Fruit",
      error: "Pick one",
      placeholder: "Pick",
    },
  },
  {
    id: "select/hidden-label",
    component: "Select",
    props: {
      items: fruits,
      label: "Fruit",
      hideLabel: true,
      placeholder: "Pick",
    },
  },
  {
    id: "select/disabled",
    component: "Select",
    props: { items: fruits, disabled: true, placeholder: "Pick a fruit" },
  },
  {
    id: "select/loading",
    component: "Select",
    props: { items: fruits, loading: true, placeholder: "Pick a fruit" },
  },
  {
    id: "select/sm",
    component: "Select",
    props: { items: fruits, size: "sm", placeholder: "Pick a fruit" },
  },
  {
    id: "select/lg",
    component: "Select",
    props: {
      items: fruits,
      size: "lg",
      defaultValue: "cherry",
      "aria-label": "Fruit",
    },
  },
  {
    id: "select/name-required",
    component: "Select",
    props: {
      items: fruits,
      name: "fruit",
      required: true,
      defaultValue: "apple",
      "aria-label": "Fruit",
    },
  },
  {
    id: "select/array-items",
    component: "Select",
    props: {
      items: [
        { value: "us", label: "United States" },
        { value: "ca", label: "Canada" },
      ],
      defaultValue: "ca",
      "aria-label": "Country",
    },
  },
  {
    id: "select/options",
    component: "Select",
    props: { defaultValue: "japan", defaultOpen: true, "aria-label": "Server" },
    children: [
      {
        component: "Select.Group",
        children: [
          { component: "Select.GroupLabel", children: "Asia" },
          {
            component: "Select.Option",
            props: { value: "japan" },
            children: "Japan",
          },
          {
            component: "Select.Option",
            props: { value: "india", disabled: true },
            children: "India",
          },
        ],
      },
      { component: "Select.Separator" },
      {
        component: "Select.Option",
        props: { value: "france" },
        children: "France",
      },
    ],
    viewport: { width: 320, height: 240 },
  },
  {
    id: "select/open",
    component: "Select",
    props: {
      items: fruits,
      defaultValue: "banana",
      defaultOpen: true,
      "aria-label": "Fruit",
    },
    viewport: { width: 320, height: 240 },
  },
  {
    id: "select/same-label",
    component: "div",
    children: [
      { component: "Select", props: { items: fruits, label: "Fruit" } },
      { component: "Select", props: { items: fruits, label: "Fruit" } },
    ],
  },
];
