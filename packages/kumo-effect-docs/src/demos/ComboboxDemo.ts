// Port of kumo-docs-astro/src/components/demos/ComboboxDemo.tsx.
// The demos keep their state in the Combobox (`defaultValue`), which looks and
// behaves the same as React's `useState`, so each instance has a `key`.
// TODO(combobox): instances without a label share one autoId, so each gets its own `id`.
import {
  Button,
  Combobox,
  type ComboboxParts,
  Icon,
  Text,
} from "@kumo-effect/kumo";
import { CaretUpDownIcon } from "@kumo-effect/kumo/icons";
import { View } from "effect/ui";
import type { Html } from "effect/ui/html";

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

// Basic fruits list for simple demos (expanded to test scrolling)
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
  "Persimmon",
  "Pineapple",
  "Plum",
  "Pomegranate",
  "Raspberry",
  "Starfruit",
  "Strawberry",
  "Tangerine",
  "Watermelon",
];

// Server locations for grouped demo
type ServerLocation = {
  label: string;
  value: string;
};

type ServerLocationGroup = {
  value: string;
  items: ServerLocation[];
};

const servers: ServerLocationGroup[] = [
  {
    value: "Asia",
    items: [
      { label: "Japan", value: "japan" },
      { label: "China", value: "china" },
      { label: "Singapore", value: "singapore" },
      { label: "South Korea", value: "south-korea" },
      { label: "India", value: "india" },
      { label: "Hong Kong", value: "hong-kong" },
      { label: "Taiwan", value: "taiwan" },
      { label: "Thailand", value: "thailand" },
    ],
  },
  {
    value: "Europe",
    items: [
      { label: "Germany", value: "germany" },
      { label: "France", value: "france" },
      { label: "Italy", value: "italy" },
      { label: "United Kingdom", value: "uk" },
      { label: "Netherlands", value: "netherlands" },
      { label: "Spain", value: "spain" },
      { label: "Poland", value: "poland" },
      { label: "Sweden", value: "sweden" },
    ],
  },
  {
    value: "North America",
    items: [
      { label: "United States (East)", value: "us-east" },
      { label: "United States (West)", value: "us-west" },
      { label: "Canada", value: "canada" },
      { label: "Mexico", value: "mexico" },
    ],
  },
  {
    value: "South America",
    items: [
      { label: "Brazil", value: "brazil" },
      { label: "Argentina", value: "argentina" },
      { label: "Chile", value: "chile" },
    ],
  },
  {
    value: "Oceania",
    items: [
      { label: "Australia", value: "australia" },
      { label: "New Zealand", value: "new-zealand" },
    ],
  },
];

type DatabaseItem = {
  value: string;
  label: string;
};

const databases: DatabaseItem[] = [
  { value: "postgres", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "mariadb", label: "MariaDB" },
  { value: "mongodb", label: "MongoDB" },
  { value: "redis", label: "Redis" },
  { value: "sqlite", label: "SQLite" },
  { value: "cassandra", label: "Apache Cassandra" },
  { value: "dynamodb", label: "Amazon DynamoDB" },
  { value: "couchdb", label: "CouchDB" },
  { value: "neo4j", label: "Neo4j" },
  { value: "elasticsearch", label: "Elasticsearch" },
  { value: "cockroachdb", label: "CockroachDB" },
  { value: "timescaledb", label: "TimescaleDB" },
  { value: "clickhouse", label: "ClickHouse" },
  { value: "firestore", label: "Google Firestore" },
  { value: "supabase", label: "Supabase" },
  { value: "planetscale", label: "PlanetScale" },
  { value: "fauna", label: "Fauna" },
  { value: "d1", label: "Cloudflare D1" },
  { value: "turso", label: "Turso" },
];

// Basic demo with TriggerInput
export const ComboboxDemo = <M>(h: Html.H<M>) =>
  Combobox(h, {
    key: "combobox-basic",
    id: "combobox_basic",
    defaultValue: "Apple",
    items: fruits,
    children: (combobox) =>
      View.children([
        Combobox.TriggerInput(h, combobox, { placeholder: "Please select" }),
        Combobox.Content(h, combobox, {
          children: [
            Combobox.Empty(h, combobox),
            Combobox.List(h, combobox, {
              children: (item: string) =>
                Combobox.Item(h, combobox, { value: item, children: item }),
            }),
          ],
        }),
      ]),
  });

// TODO(combobox): `Combobox.createItems` isn't ported; `{ value, label }` items give the same values and labels.
/** Demonstrates deriving Combobox values and labels from application objects. */
export const ComboboxCreateItemsDemo = <M>(h: Html.H<M>) =>
  Combobox(h, {
    key: "combobox-create-items",
    id: "combobox_create_items",
    defaultValue: null,
    items: databases,
    children: (combobox) =>
      View.children([
        Combobox.TriggerValue(h, combobox, {
          className: "w-[240px]",
          placeholder: "Select a database",
        }),
        Combobox.Content(h, combobox, {
          children: [
            Combobox.Input(h, combobox, { placeholder: "Search databases" }),
            Combobox.Empty(h, combobox, { children: "No databases found." }),
            Combobox.List(h, combobox, {
              children: (database: DatabaseItem) =>
                Combobox.Item(h, combobox, {
                  value: database,
                  children: database.label,
                }),
            }),
          ],
        }),
      ]),
  });

const languageList = <M>(h: Html.H<M>, combobox: ComboboxParts) =>
  Combobox.List(h, combobox, {
    children: (item: Language) =>
      Combobox.Item(h, combobox, {
        value: item,
        children: `${item.emoji} ${item.label}`,
      }),
  });

// Searchable inside popup with TriggerValue
export const ComboboxSearchableInsideDemo = <M>(h: Html.H<M>) =>
  Combobox(h, {
    key: "combobox-searchable-inside",
    id: "combobox_searchable_inside",
    defaultValue: languages[0],
    items: languages,
    children: (combobox) =>
      View.children([
        Combobox.TriggerValue(h, combobox, { className: "w-[200px]" }),
        Combobox.Content(h, combobox, {
          children: [
            Combobox.Input(h, combobox, { placeholder: "Search languages" }),
            Combobox.Empty(h, combobox),
            languageList(h, combobox),
          ],
        }),
      ]),
  });

/** Demonstrates using TriggerValue with a placeholder, behaving like a
 * searchable Select field. The placeholder is shown until a value is selected. */
export const ComboboxSearchableSelectDemo = <M>(h: Html.H<M>) =>
  Combobox(h, {
    key: "combobox-searchable-select",
    id: "combobox_searchable_select",
    defaultValue: null,
    items: languages,
    children: (combobox) =>
      View.children([
        Combobox.TriggerValue(h, combobox, {
          className: "w-[200px]",
          placeholder: "Select a language",
        }),
        Combobox.Content(h, combobox, {
          children: [
            Combobox.Input(h, combobox, { placeholder: "Search languages" }),
            Combobox.Empty(h, combobox),
            languageList(h, combobox),
          ],
        }),
      ]),
  });

// Grouped items demo
export const ComboboxGroupedDemo = <M>(h: Html.H<M>) =>
  Combobox(h, {
    key: "combobox-grouped",
    id: "combobox_grouped",
    defaultValue: null,
    items: servers,
    children: (combobox) =>
      View.children([
        Combobox.TriggerInput(h, combobox, {
          className: "w-[200px]",
          placeholder: "Select server",
        }),
        Combobox.Content(h, combobox, {
          children: [
            Combobox.Empty(h, combobox),
            Combobox.List(h, combobox, {
              children: (group: ServerLocationGroup) =>
                Combobox.Group(h, combobox, {
                  children: [
                    Combobox.GroupLabel(h, combobox, { children: group.value }),
                    Combobox.Collection(h, combobox, {
                      children: (item: ServerLocation) =>
                        Combobox.Item(h, combobox, {
                          value: item,
                          children: item.label,
                        }),
                    }),
                  ],
                }),
            }),
          ],
        }),
      ]),
  });

type BotItem = {
  value: string;
  label: string;
  author: string;
};

const bots: BotItem[] = [
  { value: "googlebot", label: "Googlebot", author: "Google" },
  { value: "bingbot", label: "Bingbot", author: "Microsoft" },
  { value: "yandexbot", label: "YandexBot", author: "Yandex" },
  { value: "duckduckbot", label: "DuckDuckBot", author: "DuckDuckGo" },
  { value: "baiduspider", label: "Baiduspider", author: "Baidu" },
  { value: "slurp", label: "Yahoo Slurp", author: "Yahoo" },
  { value: "applebot", label: "Applebot", author: "Apple" },
  { value: "facebookbot", label: "Facebookbot", author: "Meta" },
  { value: "twitterbot", label: "Twitterbot", author: "X" },
  { value: "linkedinbot", label: "LinkedInBot", author: "LinkedIn" },
  { value: "pinterestbot", label: "Pinterest", author: "Pinterest" },
  { value: "discordbot", label: "Discordbot", author: "Discord" },
  { value: "slackbot", label: "Slackbot", author: "Slack" },
  { value: "telegrambot", label: "TelegramBot", author: "Telegram" },
  { value: "whatsapp", label: "WhatsApp", author: "Meta" },
  { value: "semrushbot", label: "SemrushBot", author: "Semrush" },
  { value: "ahrefsbot", label: "AhrefsBot", author: "Ahrefs" },
  { value: "mj12bot", label: "MJ12bot", author: "Majestic" },
  { value: "dotbot", label: "DotBot", author: "Moz" },
  { value: "petalbot", label: "PetalBot", author: "Huawei" },
];

export const ComboboxMultipleDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex gap-2").children(
    Combobox(h, {
      key: "combobox-multiple",
      id: "combobox_multiple",
      defaultValue: [],
      items: bots,
      multiple: true,
      children: (combobox) =>
        View.children([
          Combobox.TriggerMultipleWithInput(h, combobox, {
            className: "w-[400px]",
            placeholder: "Select bots",
            renderItem: (selected: BotItem) =>
              Combobox.Chip(h, combobox, { children: selected.label }),
            inputSide: "right",
          }),
          Combobox.Content(h, combobox, {
            className: "max-h-[200px] overflow-y-auto",
            children: [
              Combobox.Empty(h, combobox),
              Combobox.List(h, combobox, {
                children: (item: BotItem) =>
                  Combobox.Item(h, combobox, {
                    value: item,
                    children: h.div.class("flex gap-2").children(
                      Text(h, { children: item.label }),
                      Text(h, {
                        variant: "secondary",
                        children: item.author,
                      }),
                    ),
                  }),
              }),
            ],
          }),
        ]),
    }),
    Button(h, { variant: "primary", children: "Submit" }),
  );

const databaseList = <M>(h: Html.H<M>, combobox: ComboboxParts) =>
  Combobox.Content(h, combobox, {
    children: [
      Combobox.Empty(h, combobox),
      Combobox.List(h, combobox, {
        children: (item: DatabaseItem) =>
          Combobox.Item(h, combobox, { value: item, children: item.label }),
      }),
    ],
  });

export const ComboboxWithFieldDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-80").children(
    Combobox(h, {
      key: "combobox-with-field",
      id: "combobox_with_field",
      items: databases,
      defaultValue: null,
      label: "Database",
      description: "Select your preferred database",
      children: (combobox) =>
        View.children([
          Combobox.TriggerInput(h, combobox, {
            placeholder: "Select database",
          }),
          databaseList(h, combobox),
        ]),
    }),
  );

export const ComboboxDisabledDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-start gap-4").children(
    Combobox(h, {
      key: "combobox-disabled-input",
      id: "combobox_disabled_input",
      value: "Apple",
      items: fruits,
      disabled: true,
      children: (combobox) =>
        View.children([
          Combobox.TriggerInput(h, combobox, {
            className: "w-[200px]",
            placeholder: "Select fruit",
          }),
          Combobox.Content(h, combobox, {
            children: [
              Combobox.Empty(h, combobox),
              Combobox.List(h, combobox, {
                children: (item: string) =>
                  Combobox.Item(h, combobox, { value: item, children: item }),
              }),
            ],
          }),
        ]),
    }),
    Combobox(h, {
      key: "combobox-disabled-value",
      id: "combobox_disabled_value",
      value: languages[0],
      items: languages,
      disabled: true,
      children: (combobox) =>
        View.children([
          Combobox.TriggerValue(h, combobox, { className: "w-[200px]" }),
          Combobox.Content(h, combobox, {
            children: [
              Combobox.Input(h, combobox, { placeholder: "Search" }),
              Combobox.Empty(h, combobox),
              languageList(h, combobox),
            ],
          }),
        ]),
    }),
  );

/** Demonstrates disabled individual items. The `disabled` prop on
 * `Combobox.Item` blocks click and keyboard selection, and renders the row
 * with muted text + a not-allowed cursor. Useful for surfacing options that
 * exist but the user can't pick (e.g. permission-gated, read-only, or
 * already in use elsewhere). */
export const ComboboxDisabledItemsDemo = <M>(h: Html.H<M>) => {
  type DatabaseItemWithDisabled = DatabaseItem & {
    disabled?: boolean;
    reason?: string;
  };

  const items: DatabaseItemWithDisabled[] = [
    { value: "postgres", label: "PostgreSQL" },
    { value: "mysql", label: "MySQL" },
    { value: "mariadb", label: "MariaDB", disabled: true, reason: "Beta" },
    { value: "mongodb", label: "MongoDB" },
    {
      value: "cassandra",
      label: "Apache Cassandra",
      disabled: true,
      reason: "Coming soon",
    },
    { value: "redis", label: "Redis" },
    { value: "d1", label: "Cloudflare D1" },
  ];

  return h.div.class("w-80").children(
    Combobox(h, {
      key: "combobox-disabled-items",
      id: "combobox_disabled_items",
      defaultValue: null,
      items,
      children: (combobox) =>
        View.children([
          Combobox.TriggerInput(h, combobox, {
            placeholder: "Select database",
          }),
          Combobox.Content(h, combobox, {
            children: [
              Combobox.Empty(h, combobox),
              Combobox.List(h, combobox, {
                children: (item: DatabaseItemWithDisabled) =>
                  Combobox.Item(h, combobox, {
                    value: item,
                    disabled: item.disabled,
                    children: h.span.children(
                      item.label,
                      item.reason &&
                        Text(h, {
                          variant: "secondary",
                          size: "xs",
                          as: "span",
                          children: [" — ", item.reason],
                        }),
                    ),
                  }),
              }),
            ],
          }),
        ]),
    }),
  );
};

export const ComboboxErrorDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-80").children(
    Combobox(h, {
      key: "combobox-error",
      id: "combobox_error",
      items: databases,
      defaultValue: null,
      label: "Database",
      error: { message: "Please select a database", match: true },
      children: (combobox) =>
        View.children([
          Combobox.TriggerInput(h, combobox, {
            placeholder: "Select database",
          }),
          databaseList(h, combobox),
        ]),
    }),
  );

/** Demonstrates the different size variants: xs, sm, base, and lg. */
export const ComboboxSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-center gap-4").children(
    ...(
      [
        ["sm", "Small (sm)"],
        ["base", "Base (default)"],
      ] as const
    ).map(([size, placeholder]) =>
      Combobox(h, {
        key: `combobox-size-${size}`,
        id: `combobox_size_${size}`,
        size,
        defaultValue: null,
        items: fruits.slice(0, 8),
        children: (combobox) =>
          View.children([
            Combobox.TriggerInput(h, combobox, { placeholder }),
            Combobox.Content(h, combobox, {
              children: [
                Combobox.Empty(h, combobox),
                Combobox.List(h, combobox, {
                  children: (item: string) =>
                    Combobox.Item(h, combobox, { value: item, children: item }),
                }),
              ],
            }),
          ]),
      }),
    ),
  );

/** Demonstrates size variants with TriggerValue (searchable inside). */
export const ComboboxSizesSearchableInsideDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-center gap-4").children(
    ...(
      [
        ["sm", languages[0], "w-[160px]"],
        ["base", languages[1], "w-[180px]"],
      ] as const
    ).map(([size, defaultValue, className]) =>
      Combobox(h, {
        key: `combobox-size-inside-${size}`,
        id: `combobox_size_inside_${size}`,
        size,
        defaultValue,
        items: languages,
        children: (combobox) =>
          View.children([
            Combobox.TriggerValue(h, combobox, { className }),
            Combobox.Content(h, combobox, {
              children: [
                Combobox.Input(h, combobox, { placeholder: "Search" }),
                Combobox.Empty(h, combobox),
                languageList(h, combobox),
              ],
            }),
          ]),
      }),
    ),
  );

export const ComboboxCustomTriggerDemo = <M>(h: Html.H<M>) =>
  Combobox(h, {
    key: "combobox-custom-trigger",
    id: "combobox_custom_trigger",
    defaultValue: languages[0],
    items: languages,
    children: (combobox) =>
      View.children([
        Combobox.Trigger(h, combobox, {
          render: Button(h, {
            variant: "ghost",
            size: "sm",
            children: [
              Combobox.Value(h, combobox, {
                children: (value: Language) =>
                  h.span
                    .class("truncate")
                    .children(`${value.emoji} ${value.label}`),
              }),
              Icon(h, CaretUpDownIcon, {
                size: 14,
                className: "shrink-0 text-kumo-subtle",
              }),
            ],
          }),
        }),
        Combobox.Content(h, combobox, {
          children: [
            Combobox.Input(h, combobox, { placeholder: "Search languages" }),
            Combobox.Empty(h, combobox),
            languageList(h, combobox),
          ],
        }),
      ]),
  });
