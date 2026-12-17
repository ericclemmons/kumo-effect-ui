import {
  Combobox,
  type ComboboxParts,
  Icon,
  InputGroup,
  Select,
  Toolbar,
} from "@kumo-effect/kumo";
import {
  BookOpenIcon,
  DownloadSimpleIcon,
  FunnelSimpleIcon,
  GearSixIcon,
  MagnifyingGlassIcon,
  UploadSimpleIcon,
} from "@kumo-effect/kumo/icons";
import { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** Basic Toolbar with an InputGroup and adjacent action buttons. */
export const ToolbarDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    className: "w-full max-w-md",
    children: [
      Toolbar.InputGroup(h, {
        "aria-label": "Search DNS records",
        className: "flex-1",
        children: [
          InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
          InputGroup.Input(h, { placeholder: "Search DNS records" }),
        ],
      }),
      Toolbar.Button(h, { icon: FunnelSimpleIcon, "aria-label": "Filter" }),
      Toolbar.Button(h, { icon: GearSixIcon, "aria-label": "Settings" }),
    ],
  });

/** @deprecated Toolbar size customization remains for compatibility. */
export const ToolbarSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("grid gap-3").children(
    ...(["xs", "sm", "base", "lg"] as const).map((size) =>
      h.div.class("flex items-center gap-3").children(
        h.span.class("w-10 text-sm text-kumo-subtle").children(size),
        Toolbar(h, {
          key: size,
          size,
          className: "w-fit",
          children: [
            Toolbar.Input(h, {
              "aria-label": `${size} search`,
              placeholder: "Search...",
            }),
            Toolbar.Button(h, { children: "Apply" }),
          ],
        }),
      ),
    ),
  );

/** Toolbar can use the simpler Input shorthand. */
export const ToolbarMixedControlsDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    className: "w-full max-w-md",
    children: [
      Toolbar.Input(h, {
        "aria-label": "Search DNS records",
        placeholder: "Search DNS records",
        className: "flex-1",
      }),
      Toolbar.Button(h, { icon: FunnelSimpleIcon, "aria-label": "Filter" }),
      Toolbar.Button(h, { icon: GearSixIcon, "aria-label": "Settings" }),
    ],
  });

/** Toolbar can compose an InputGroup with adjacent actions. */
export const ToolbarInputGroupDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    className: "w-full max-w-lg",
    children: [
      Toolbar.InputGroup(h, {
        "aria-label": "Worker subdomain",
        className: "flex-1",
        children: [
          InputGroup.Input(h, { placeholder: "my-worker" }),
          InputGroup.Suffix(h, { children: ".workers.dev" }),
        ],
      }),
      Toolbar.Button(h, { children: "Visit" }),
    ],
  });

/** Toolbar buttons always use quiet toolbar styling. */
export const ToolbarActionsDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    children: [
      Toolbar.Button(h, { icon: UploadSimpleIcon, children: "Upload" }),
      Toolbar.Button(h, { icon: DownloadSimpleIcon, children: "Download" }),
    ],
  });

/** Toolbar links use LinkButton for navigation with toolbar styling. */
export const ToolbarLinksDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    children: [
      Toolbar.Link(h, {
        href: "/components/button",
        icon: BookOpenIcon,
        children: "Button documentation",
      }),
      Toolbar.Button(h, { icon: DownloadSimpleIcon, children: "Download" }),
    ],
  });

/** Toolbar items use aria-label for compact accessible names. */
export const ToolbarLabelsDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    className: "w-full max-w-lg",
    children: [
      Toolbar.Input(h, {
        "aria-label": "Search records",
        className: "flex-1",
        placeholder: "Search",
      }),
      Toolbar.Button(h, { icon: MagnifyingGlassIcon, "aria-label": "Search" }),
    ],
  });

/** Select composes its trigger with Toolbar.Button. */
export const ToolbarSelectDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    children: [
      Toolbar.Button(h, { icon: FunnelSimpleIcon, children: "Filter" }),
      Select(h, {
        key: "toolbar-select",
        "aria-label": "Sort records",
        defaultValue: "name",
        items: { name: "Name", created: "Created date", status: "Status" },
        render: Toolbar.Button(h, {}),
      }),
      Toolbar.Button(h, { icon: GearSixIcon, "aria-label": "View settings" }),
    ],
  });

const toolbarComboboxItems = ["All records", "Active", "Paused", "Failed"];

/** Combobox composes its editable trigger with Toolbar.Input. */
export const ToolbarComboboxDemo = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    className: "w-full max-w-md",
    children: [
      Toolbar.Button(h, { icon: FunnelSimpleIcon, children: "Status" }),
      Combobox(h, {
        key: "toolbar-combobox",
        items: toolbarComboboxItems,
        children: (combobox: ComboboxParts) =>
          View.children([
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
          ]),
      }),
    ],
  });
