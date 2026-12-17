// Fixture-only: an Autocomplete as Kumo's docs compose it.
// Matches AutocompleteDemo in kumo-effect-docs/reference/demos.ts.
import type { Html } from "effect/ui/html";
import {
  Autocomplete,
  type AutocompleteParts,
  type KumoAutocompleteSize,
} from "../components/autocomplete/autocomplete.ts";

type Item = string | { readonly value: string; readonly label: string };

const labelOf = (item: Item) => (typeof item === "string" ? item : item.label);

export const AutocompleteDemo = <M>(
  h: Html.H<M>,
  props: {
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
    readonly size?: KumoAutocompleteSize;
    readonly root?: Record<string, unknown>;
  },
) => {
  const { items, groups, placeholder, empty, size, root = {} } = props;
  return Autocomplete(h, {
    items: groups ?? items,
    ...root,
    children: (ac: AutocompleteParts) => {
      const item = (it: Item) =>
        Autocomplete.Item(h, ac, { value: it, children: labelOf(it) });
      return [
        Autocomplete.InputGroup(h, ac, { placeholder, size }),
        Autocomplete.Content(h, ac, {
          children: [
            empty === undefined
              ? null
              : Autocomplete.Empty(h, ac, { children: empty }),
            Autocomplete.List(h, ac, {
              children: groups
                ? (group: { readonly value: string }) =>
                    Autocomplete.Group(h, ac, {
                      children: [
                        Autocomplete.GroupLabel(h, ac, {
                          children: group.value,
                        }),
                        Autocomplete.Collection(h, ac, { children: item }),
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
