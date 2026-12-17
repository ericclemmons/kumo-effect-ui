// Fixture-only: an Autocomplete as Kumo's docs compose it.
// Matches AutocompleteDemo in kumo-effect-docs/reference/demos.ts.
import type { Html } from "effect/ui/html";
import { Autocomplete, type KumoAutocompleteSize } from "../components/autocomplete/autocomplete.ts";

type Item = string | { readonly value: string; readonly label: string };

const labelOf = (item: Item) => (typeof item === "string" ? item : item.label);

export const AutocompleteDemo = <M>(
  h: Html.H<M>,
  props: {
    readonly items: ReadonlyArray<Item>;
    readonly groups?: ReadonlyArray<{
      readonly value: string;
      readonly items: ReadonlyArray<{ readonly value: string; readonly label: string }>;
    }>;
    readonly placeholder?: string;
    readonly empty?: string;
    readonly size?: KumoAutocompleteSize;
    readonly root?: Record<string, unknown>;
  },
) => {
  const { items, groups, placeholder, empty, size, root = {} } = props;
  const item = (it: Item) => Autocomplete.Item(h, { value: it, children: labelOf(it) });
  return Autocomplete(h, {
    items: groups ?? items,
    ...root,
    children: [
      Autocomplete.InputGroup(h, { placeholder, size }),
      Autocomplete.Content(h, {
        children: [
          empty === undefined ? null : Autocomplete.Empty(h, { children: empty }),
          Autocomplete.List(h, {
            children: groups
              ? (group: { readonly value: string }) =>
                  Autocomplete.Group(h, {
                    children: [
                      Autocomplete.GroupLabel(h, { children: group.value }),
                      Autocomplete.Collection(h, { children: item }),
                    ],
                  })
              : item,
          }),
        ],
      }),
    ],
  } as never);
};
