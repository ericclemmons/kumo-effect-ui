import type { Fixture } from "@kumo-effect/kumo/fixtures";

const fruits = ["Apple", "Apricot", "Banana", "Cherry", "Grape"];
const countries = [
  { value: "us", label: "United States" },
  { value: "gb", label: "United Kingdom" },
  { value: "de", label: "Germany" },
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

export const autocompleteFixtures: ReadonlyArray<Fixture> = [
  {
    id: "autocomplete/default",
    component: "AutocompleteDemo",
    props: { items: fruits, placeholder: "Search fruits…" },
  },
  {
    id: "autocomplete/default-value",
    component: "AutocompleteDemo",
    props: { items: fruits, root: { defaultValue: "Ban" } },
  },
  {
    id: "autocomplete/label",
    component: "AutocompleteDemo",
    props: {
      items: countries,
      placeholder: "Country",
      root: { label: "Country", description: "Start typing" },
    },
  },
  {
    id: "autocomplete/error",
    component: "AutocompleteDemo",
    props: {
      items: countries,
      root: { label: "Country", required: true, error: "Pick a country" },
    },
  },
  {
    id: "autocomplete/sm-disabled",
    component: "AutocompleteDemo",
    props: {
      items: fruits,
      placeholder: "Search",
      size: "sm",
      root: { disabled: true },
    },
  },
  {
    id: "autocomplete/open",
    component: "AutocompleteDemo",
    props: {
      items: fruits,
      placeholder: "Search fruits…",
      root: { defaultOpen: true },
    },
    viewport,
  },
  {
    id: "autocomplete/open-filtered",
    component: "AutocompleteDemo",
    props: {
      items: countries,
      root: { defaultOpen: true, defaultValue: "united" },
    },
    viewport,
  },
  {
    id: "autocomplete/open-empty",
    component: "AutocompleteDemo",
    props: {
      items: fruits,
      empty: "No fruit found.",
      root: { defaultOpen: true, defaultValue: "xyz" },
    },
    viewport,
  },
  {
    id: "autocomplete/grouped-open",
    component: "AutocompleteDemo",
    props: {
      items: [],
      groups: servers,
      placeholder: "Server",
      root: { defaultOpen: true },
    },
    viewport: { width: 360, height: 360 },
  },
  {
    id: "autocomplete/same-label",
    component: "div",
    children: [
      {
        component: "AutocompleteDemo",
        props: { items: countries, root: { label: "Country" } },
      },
      {
        component: "AutocompleteDemo",
        props: { items: countries, root: { label: "Country" } },
      },
    ],
  },
];
