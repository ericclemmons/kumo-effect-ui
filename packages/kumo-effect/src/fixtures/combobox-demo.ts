// Fixture-only: a Combobox in one of Kumo's documented compositions.
// Matches ComboboxDemo in kumo-effect-docs/reference/demos.ts.
import type { Html } from "effect/ui/html";
import { Combobox } from "../components/combobox/combobox.ts";

type Item = string | { readonly value: string; readonly label: string };

const labelOf = (item: Item) => (typeof item === "string" ? item : item.label);

export const ComboboxDemo = <M>(
  h: Html.H<M>,
  props: {
    readonly trigger: "input" | "value" | "multiple";
    readonly items: ReadonlyArray<Item>;
    readonly groups?: ReadonlyArray<{
      readonly value: string;
      readonly items: ReadonlyArray<{ readonly value: string; readonly label: string }>;
    }>;
    readonly placeholder?: string;
    readonly empty?: string;
    readonly root?: Record<string, unknown>;
  },
) => {
  const { trigger, items, groups, placeholder, empty, root = {} } = props;
  const item = (it: Item) => Combobox.Item(h, { value: it, children: labelOf(it) });
  return Combobox(h, {
    items: groups ?? items,
    ...root,
    children: [
      trigger === "input"
        ? Combobox.TriggerInput(h, { placeholder })
        : trigger === "value"
          ? Combobox.TriggerValue(h, { placeholder })
          : Combobox.TriggerMultipleWithInput(h, {
              placeholder,
              renderItem: (it: Item) => Combobox.Chip(h, { children: labelOf(it) }),
            }),
      Combobox.Content(h, {
        children: [
          trigger === "value" ? Combobox.Input(h, { placeholder: "Search" }) : null,
          Combobox.Empty(h, { children: empty }),
          Combobox.List(h, {
            children: groups
              ? (group: { readonly value: string }) =>
                  Combobox.Group(h, {
                    children: [Combobox.GroupLabel(h, { children: group.value }), Combobox.Collection(h, { children: item })],
                  })
              : item,
          }),
        ],
      }),
    ],
  } as never);
};
