// Fixture-only: kumo-docs-astro's Toolbar demos that render a Select trigger
// or a Combobox input as a toolbar item. Matches ToolbarSelectDemo and
// ToolbarComboboxDemo in kumo-effect-docs/reference/demos.ts.
import type { Html } from "effect/ui/html";
import {
  Combobox,
  type ComboboxParts,
} from "../components/combobox/combobox.ts";
import { Select } from "../components/select/select.ts";
import { Toolbar } from "../components/toolbar/toolbar.ts";

export const ToolbarSelectDemo = <M>(
  h: Html.H<M>,
  props: { readonly open?: boolean },
) =>
  Toolbar(h, {
    children: [
      Toolbar.Button(h, { children: "Filter" }),
      Select(h, {
        key: "toolbar-select",
        "aria-label": "Sort records",
        defaultValue: "name",
        defaultOpen: props.open,
        items: { name: "Name", created: "Created date", status: "Status" },
        render: Toolbar.Button(h, {}),
      }),
    ],
  });

const statuses = ["All records", "Active", "Paused", "Failed"];

export const ToolbarComboboxDemo = <M>(
  h: Html.H<M>,
  props: { readonly open?: boolean },
) =>
  Toolbar(h, {
    className: "w-full max-w-md",
    children: [
      Toolbar.Button(h, { children: "Status" }),
      Combobox(h, {
        key: "toolbar-combobox",
        items: statuses,
        defaultOpen: props.open,
        children: (combobox: ComboboxParts) => [
          Combobox.TriggerInput(h, combobox, {
            "aria-label": "Filter status",
            className: "flex-1",
            placeholder: "Filter status…",
            render: Toolbar.Input(h, {}),
          }),
          Combobox.Content(h, combobox, {
            children: [
              Combobox.List(h, combobox, {
                children: (item: string) =>
                  Combobox.Item(h, combobox, { value: item, children: item }),
              }),
              Combobox.Empty(h, combobox, {
                children: "No matching statuses.",
              }),
            ],
          }),
        ],
      } as never),
    ],
  });
