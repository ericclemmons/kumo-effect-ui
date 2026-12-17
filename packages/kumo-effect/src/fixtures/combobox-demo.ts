// Fixture-only: a Combobox in one of Kumo's documented compositions.
// Matches ComboboxDemo in kumo-effect-docs/reference/demos.ts.
import type { Html } from "effect/ui/html";
import { Button } from "../components/button/button.ts";
import { Icon, type IconData } from "../icons/icon.ts";
import {
  Combobox,
  type ComboboxParts,
} from "../components/combobox/combobox.ts";

type Item = string | { readonly value: string; readonly label: string };

const labelOf = (item: Item) => (typeof item === "string" ? item : item.label);

export const ComboboxDemo = <M>(
  h: Html.H<M>,
  props: {
    readonly trigger: "input" | "value" | "multiple";
    readonly items: ReadonlyArray<Item>;
    readonly groups?: ReadonlyArray<{
      readonly value: string;
      readonly items: ReadonlyArray<{
        readonly value: string;
        readonly label: string;
      }>;
    }>;
    readonly placeholder?: string;
    readonly empty?: string;
    readonly root?: Record<string, unknown>;
  },
) => {
  const { trigger, items, groups, placeholder, empty, root = {} } = props;
  return Combobox(h, {
    items: groups ?? items,
    ...root,
    children: (cb: ComboboxParts) => {
      const item = (it: Item) =>
        Combobox.Item(h, cb, { value: it, children: labelOf(it) });
      return [
        trigger === "input"
          ? Combobox.TriggerInput(h, cb, { placeholder })
          : trigger === "value"
            ? Combobox.TriggerValue(h, cb, { placeholder })
            : Combobox.TriggerMultipleWithInput(h, cb, {
                placeholder,
                renderItem: (it: Item) =>
                  Combobox.Chip(h, cb, { children: labelOf(it) }),
              }),
        Combobox.Content(h, cb, {
          children: [
            trigger === "value"
              ? Combobox.Input(h, cb, { placeholder: "Search" })
              : null,
            Combobox.Empty(h, cb, { children: empty }),
            Combobox.List(h, cb, {
              children: groups
                ? (group: { readonly value: string }) =>
                    Combobox.Group(h, cb, {
                      children: [
                        Combobox.GroupLabel(h, cb, { children: group.value }),
                        Combobox.Collection(h, cb, { children: item }),
                      ],
                    })
                : item,
            }),
          ],
        }),
      ];
    },
  } as never);
};

const languages = [
  { value: "en", label: "English", emoji: "🇬🇧" },
  { value: "fr", label: "French", emoji: "🇫🇷" },
  { value: "de", label: "German", emoji: "🇩🇪" },
];

/** Matches ComboboxCustomTriggerDemo in kumo-effect-docs/reference/demos.ts. */
export const ComboboxCustomTriggerDemo = <M>(
  h: Html.H<M>,
  props: { readonly open?: boolean; readonly caret?: IconData },
) => {
  const [first] = languages;
  return Combobox(h, {
    key: "custom-trigger",
    defaultValue: first,
    defaultOpen: props.open,
    items: languages,
    children: (cb: ComboboxParts) => [
      Combobox.Trigger(h, cb, {
        render: Button(h, {
          variant: "ghost",
          size: "sm",
          children: [
            Combobox.Value(h, cb, {
              children: h.span
                .class("truncate")
                .children(`${first!.emoji} ${first!.label}`),
            }),
            props.caret
              ? Icon(h, props.caret, {
                  size: 14,
                  className: "shrink-0 text-kumo-subtle",
                })
              : null,
          ],
        }) as any,
      }),
      Combobox.Content(h, cb, {
        children: [
          Combobox.Input(h, cb, { placeholder: "Search languages" }),
          Combobox.Empty(h, cb),
          Combobox.List(h, cb, {
            children: (item: (typeof languages)[number]) =>
              Combobox.Item(h, cb, {
                value: item,
                disabled: item.value === "de",
                children: `${item.emoji} ${item.label}`,
              }),
          }),
        ],
      }),
    ],
  } as never);
};
