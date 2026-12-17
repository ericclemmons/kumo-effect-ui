// Fixture-only: a Combobox in one of Kumo's documented compositions.
// Matches ComboboxDemo in kumo-effect-docs/reference/demos.ts.
import type { Html } from "effect/ui/html";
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
