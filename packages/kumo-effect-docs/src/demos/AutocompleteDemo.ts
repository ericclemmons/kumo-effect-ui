// Port of kumo-docs-astro/src/components/demos/AutocompleteDemo.tsx.
// TODO(autocomplete): instances without a label share one autoId, so each gets its own `id`.
import { Autocomplete, type AutocompleteParts } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

type Language = { value: string; label: string; emoji: string };

const languages: Language[] = [
  { value: "en", label: "English", emoji: "🇬🇧" },
  { value: "cs", label: "Čeština", emoji: "🇨🇿" },
  { value: "de", label: "Deutsch", emoji: "🇩🇪" },
  { value: "es", label: "Español", emoji: "🇪🇸" },
  { value: "fr", label: "Français", emoji: "🇫🇷" },
  { value: "it", label: "Italiano", emoji: "🇮🇹" },
  { value: "pt-BR", label: "Português (Brasil)", emoji: "🇧🇷" },
  { value: "pt-PT", label: "Português (Portugal)", emoji: "🇵🇹" },
  { value: "sv", label: "Svenska", emoji: "🇸🇪" },
  { value: "vi", label: "Tiếng Việt", emoji: "🇻🇳" },
  { value: "tr", label: "Türkçe", emoji: "🇹🇷" },
  { value: "ru", label: "Русский", emoji: "🇷🇺" },
  { value: "ja", label: "日本語", emoji: "🇯🇵" },
  { value: "ko", label: "한국어", emoji: "🇰🇷" },
  { value: "zh-Hans", label: "简体中文", emoji: "🇨🇳" },
  { value: "zh-Hant", label: "繁體中文", emoji: "🇹🇼" },
];

const fruits = [
  "Apple",
  "Apricot",
  "Avocado",
  "Banana",
  "Blackberry",
  "Blueberry",
  "Cantaloupe",
  "Cherry",
  "Coconut",
  "Cranberry",
  "Date",
  "Dragon Fruit",
  "Fig",
  "Grape",
  "Grapefruit",
  "Guava",
  "Honeydew",
  "Kiwi",
  "Lemon",
  "Lime",
  "Lychee",
  "Mango",
  "Nectarine",
  "Orange",
  "Papaya",
  "Passion Fruit",
  "Peach",
  "Pear",
  "Pineapple",
  "Plum",
  "Raspberry",
  "Strawberry",
  "Watermelon",
];

type Country = {
  code: string;
  label: string;
};

const countries: Country[] = [
  { code: "us", label: "United States" },
  { code: "gb", label: "United Kingdom" },
  { code: "de", label: "Germany" },
  { code: "fr", label: "France" },
  { code: "jp", label: "Japan" },
  { code: "cn", label: "China" },
  { code: "in", label: "India" },
  { code: "br", label: "Brazil" },
  { code: "ca", label: "Canada" },
  { code: "au", label: "Australia" },
  { code: "mx", label: "Mexico" },
  { code: "kr", label: "South Korea" },
  { code: "it", label: "Italy" },
  { code: "es", label: "Spain" },
  { code: "nl", label: "Netherlands" },
  { code: "se", label: "Sweden" },
  { code: "no", label: "Norway" },
  { code: "pl", label: "Poland" },
  { code: "ar", label: "Argentina" },
  { code: "za", label: "South Africa" },
];

type ServerLocation = {
  label: string;
  value: string;
};

type ServerGroup = {
  value: string;
  items: ServerLocation[];
};

const servers: ServerGroup[] = [
  {
    value: "North America",
    items: [
      { label: "US East (Virginia)", value: "us-east-1" },
      { label: "US West (Oregon)", value: "us-west-2" },
      { label: "Canada (Central)", value: "ca-central-1" },
    ],
  },
  {
    value: "Europe",
    items: [
      { label: "EU West (Ireland)", value: "eu-west-1" },
      { label: "EU Central (Frankfurt)", value: "eu-central-1" },
      { label: "EU North (Stockholm)", value: "eu-north-1" },
    ],
  },
  {
    value: "Asia Pacific",
    items: [
      { label: "AP Southeast (Singapore)", value: "ap-southeast-1" },
      { label: "AP Northeast (Tokyo)", value: "ap-northeast-1" },
      { label: "AP South (Mumbai)", value: "ap-south-1" },
    ],
  },
];

const fruitList = <M>(h: Html.H<M>, autocomplete: AutocompleteParts) =>
  Autocomplete.Content(h, autocomplete, {
    children: Autocomplete.List(h, autocomplete, {
      children: (item: string) =>
        Autocomplete.Item(h, autocomplete, { value: item, children: item }),
    }),
  });

/** Basic autocomplete with a flat list of strings. */
export const AutocompleteDemo = <M>(h: Html.H<M>) =>
  Autocomplete(h, {
    key: "autocomplete-basic",
    id: "autocomplete_basic",
    items: fruits,
    children: (autocomplete) => [
      Autocomplete.InputGroup(h, autocomplete, {
        placeholder: "Search fruits…",
      }),
      fruitList(h, autocomplete),
    ],
  });

// TODO(autocomplete): `filter` and `useFilter` aren't ported; the kit's matcher filters by label, as React's `filter` does here.
/** Autocomplete with label, description, and Field wrapper. */
export const AutocompleteWithFieldDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-80").children(
    Autocomplete(h, {
      key: "autocomplete-with-field",
      items: languages,
      label: "Language",
      description: "Start typing to filter languages",
      children: (autocomplete) => [
        Autocomplete.InputGroup(h, autocomplete, {
          placeholder: "Search a language…",
        }),
        Autocomplete.Content(h, autocomplete, {
          children: Autocomplete.List(h, autocomplete, {
            children: (item: Language) =>
              Autocomplete.Item(h, autocomplete, {
                value: item,
                children: `${item.emoji} ${item.label}`,
              }),
          }),
        }),
      ],
    }),
  );

/** Autocomplete with error state via the Field wrapper. */
export const AutocompleteErrorDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-80").children(
    Autocomplete(h, {
      key: "autocomplete-error",
      items: countries,
      label: "Country",
      error: { message: "Please enter a valid country", match: true },
      children: (autocomplete) => [
        Autocomplete.InputGroup(h, autocomplete, {
          placeholder: "Search countries…",
        }),
        Autocomplete.Content(h, autocomplete, {
          children: Autocomplete.List(h, autocomplete, {
            children: (item: Country) =>
              Autocomplete.Item(h, autocomplete, {
                value: item,
                children: item.label,
              }),
          }),
        }),
      ],
    }),
  );

/** Autocomplete with grouped items using Group and GroupLabel. */
export const AutocompleteGroupedDemo = <M>(h: Html.H<M>) =>
  Autocomplete(h, {
    key: "autocomplete-grouped",
    id: "autocomplete_grouped",
    items: servers,
    children: (autocomplete) => [
      Autocomplete.InputGroup(h, autocomplete, {
        placeholder: "Select region…",
      }),
      Autocomplete.Content(h, autocomplete, {
        children: Autocomplete.List(h, autocomplete, {
          children: (group: ServerGroup) =>
            Autocomplete.Group(h, autocomplete, {
              children: [
                Autocomplete.GroupLabel(h, autocomplete, {
                  children: group.value,
                }),
                Autocomplete.Collection(h, autocomplete, {
                  children: (item: ServerLocation) =>
                    Autocomplete.Item(h, autocomplete, {
                      value: item,
                      children: item.label,
                    }),
                }),
              ],
            }),
        }),
      }),
    ],
  });

/** Demonstrates the four size variants: xs, sm, base, and lg. */
export const AutocompleteSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-center gap-4").children(
    ...(
      [
        ["xs", "xs"],
        ["sm", "sm"],
        ["base", "base (default)"],
        ["lg", "lg"],
      ] as const
    ).map(([size, placeholder]) =>
      Autocomplete(h, {
        key: `autocomplete-size-${size}`,
        id: `autocomplete_size_${size}`,
        items: fruits.slice(0, 10),
        children: (autocomplete) => [
          Autocomplete.InputGroup(h, autocomplete, { size, placeholder }),
          fruitList(h, autocomplete),
        ],
      }),
    ),
  );

const ControlledMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
});

const AutocompleteControlled = Html.component({
  name: "AutocompleteControlledDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ value: Schema.String }),
  message: ControlledMessage,
}).make({
  init: () => ({ value: "" }),
  update: ($, message) =>
    ControlledMessage.match(message, {
      Changed: ({ value }) => $.set({ value }),
    }),
  view: (h, { value }) =>
    h.div.class("flex w-80 flex-col gap-3").children(
      Autocomplete(h, {
        id: "autocomplete_controlled",
        items: fruits,
        value,
        onValueChange: (v) => ControlledMessage.Changed({ value: v }),
        children: (autocomplete) => [
          Autocomplete.InputGroup(h, autocomplete, {
            placeholder: "Type a fruit…",
          }),
          fruitList(h, autocomplete),
        ],
      }),
      value &&
        h.p
          .class("text-sm text-kumo-subtle")
          .children(
            "Value: ",
            h.span.class("font-medium text-kumo-default").children(value),
          ),
    ),
});

/** Controlled autocomplete with value and onValueChange. */
export const AutocompleteControlledDemo = <M>(h: Html.H<M>) =>
  (AutocompleteControlled as any)(h, {});
