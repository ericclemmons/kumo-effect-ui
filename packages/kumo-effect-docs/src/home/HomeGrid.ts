import {
  Autocomplete,
  Badge,
  Banner,
  Button,
  ButtonGroup,
  Checkbox,
  ClipboardText,
  CloudflareLogo,
  Collapsible,
  Combobox,
  DatePicker,
  Flow,
  Grid,
  GridItem,
  Icon,
  Input,
  InputArea,
  Label,
  LayerCard,
  Link,
  Loader,
  Meter,
  Radio,
  Select,
  SensitiveInput,
  SkeletonLine,
  Slider,
  Switch,
  Table,
  TableOfContents,
  TagInput,
  Text,
  Toolbar,
} from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons/CaretDown";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons/MagnifyingGlass";
import { PlusIcon } from "@kumo-effect/kumo/icons/Plus";
import { WarningIcon } from "@kumo-effect/kumo/icons/Warning";
import { WarningOctagonIcon } from "@kumo-effect/kumo/icons/WarningOctagon";
import type { Html } from "effect/ui/html";
import { InputGroupDemo } from "../demos/InputGroupDemo.ts";
import {
  CodeHighlightedTile,
  CommandPaletteTile,
  DialogTile,
  DropdownTile,
  LayerDialogTile,
  PaginationTile,
  PopoverTile,
  TabsTile,
  ToastTile,
  TooltipTile,
} from "./overlayTiles.ts";

/**
 * One tile of the home page grid, in `HomeGrid.tsx` order. A group that
 * ports a component adds its tile's `demo`, copied from `HomeGrid.tsx`.
 * Tiles without a demo render the frame and name only.
 */
interface Tile {
  readonly name: string;
  readonly id: string;
  readonly demo?: <M>(h: Html.H<M>) => any;
}

const tiles: ReadonlyArray<Tile> = [
  {
    name: "Button",
    id: "button",
    demo: (h) =>
      h.div.class("grid gap-3").children(
        Button(h, { icon: PlusIcon, children: "Create Worker" }),
        Button(h, {
          variant: "primary",
          icon: PlusIcon,
          children: "Create Worker",
        }),
        Button(h, { loading: true, children: "Create Worker" }),
      ),
  },
  {
    name: "Button Group",
    id: "button-group",
    demo: (h) =>
      ButtonGroup(h, {
        children: [
          Button(h, { variant: "primary", children: "Deploy" }),
          Button(h, {
            variant: "primary",
            shape: "square",
            "aria-label": "More options",
            children: Icon(h, CaretDownIcon),
          }),
        ],
      }),
  },
  {
    name: "Input",
    id: "input",
    demo: (h) =>
      h.div
        .class("grid gap-3")
        .children(
          Input(h, { placeholder: "Type something..." }),
          Input(h, { variant: "error", value: "Invalid!" }),
        ),
  },
  {
    name: "Tag Input",
    id: "tag-input",
    demo: (h) =>
      TagInput(h, {
        key: "home-tag-input",
        className: "w-[280px] max-w-full",
        defaultValue: ["frontend", "priority"],
        placeholder: "Add a label",
      }),
  },
  {
    name: "Select",
    id: "select",
    demo: (h) =>
      Select(h, {
        key: "home-select",
        "aria-label": "Select version",
        className: "w-[200px]",
        placeholder: "Select version",
        renderValue: (v: string) => {
          const labels: Record<string, string> = {
            all: "All deployed versions",
            active: "Active versions",
            specific: "Specific versions",
          };
          if (!v) return "Select a version...";
          return labels[v];
        },
        children: (select) => [
          Select.Option(h, select, {
            value: "all",
            children: "All deployed versions",
          }),
          Select.Option(h, select, {
            value: "active",
            children: "Active versions",
          }),
          Select.Option(h, select, {
            value: "specific",
            children: "Specific versions",
          }),
        ],
      }),
  },
  {
    name: "Toolbar",
    id: "toolbar",
    demo: (h) =>
      Toolbar(h, {
        className: "max-w-full",
        children: [
          Toolbar.Input(h, {
            "aria-label": "Search DNS records",
            placeholder: "Search...",
          }),
          Toolbar.Button(h, {
            icon: MagnifyingGlassIcon,
            "aria-label": "Search",
          }),
          Toolbar.Button(h, { icon: PlusIcon, "aria-label": "Add" }),
        ],
      }),
  },
  {
    name: "Autocomplete",
    id: "autocomplete",
    demo: (h) =>
      Autocomplete(h, {
        key: "home-autocomplete",
        id: "home_autocomplete",
        items: ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange"],
        children: (autocomplete) => [
          Autocomplete.InputGroup(h, autocomplete, {
            placeholder: "Search fruits…",
          }),
          Autocomplete.Content(h, autocomplete, {
            children: Autocomplete.List(h, autocomplete, {
              children: (item: string) =>
                Autocomplete.Item(h, autocomplete, {
                  value: item,
                  children: item,
                }),
            }),
          }),
        ],
      }),
  },
  {
    name: "Combobox",
    id: "combobox",
    demo: (h) =>
      Combobox(h, {
        key: "home-combobox",
        id: "home_combobox",
        defaultValue: null,
        items: [
          { id: "bug", value: "bug" },
          { id: "docs", value: "documentation" },
          { id: "enhancement", value: "enhancement" },
          { id: "help-wanted", value: "help wanted" },
          { id: "good-first-issue", value: "good first issue" },
        ],
        children: (combobox) => [
          Combobox.TriggerInput(h, combobox, {
            placeholder: "Select an issue...",
          }),
          Combobox.Content(h, combobox, {
            children: Combobox.List(h, combobox, {
              children: (item: { id: string; value: string }) =>
                Combobox.Item(h, combobox, {
                  value: item.value,
                  children: item.value,
                }),
            }),
          }),
        ],
      }),
  },
  {
    name: "Switch",
    id: "switch",
    // TODO(switch): without a label, Kumo puts the hidden checkbox after the button, not inside it.
    demo: (h) => Switch(h, { key: "home-switch", defaultChecked: true }),
  },
  { name: "Dialog", id: "dialog", demo: DialogTile },
  { name: "Tooltip", id: "tooltip", demo: TooltipTile },
  { name: "Dropdown", id: "dropdown", demo: DropdownTile },
  {
    name: "Collapsible",
    id: "collapsible",
    demo: (h) =>
      Collapsible.Root(h, {
        key: "home",
        children: [
          Collapsible.DefaultTrigger(h, { children: "What is Kumo?" }),
          Collapsible.DefaultPanel(h, {
            children: Text(h, {
              children: "Kumo is Cloudflare's component library.",
            }),
          }),
        ],
      }),
  },
  {
    name: "Checkbox",
    id: "checkbox",
    demo: (h) =>
      Checkbox(h, {
        key: "home-checkbox",
        label: "Max bandwidth",
        defaultChecked: true,
      }),
  },
  {
    name: "LayerCard",
    id: "layer-card",
    demo: (h) =>
      LayerCard(h, {
        className: "w-[200px]",
        children: [
          LayerCard.Secondary(h, { children: "Next Steps" }),
          LayerCard.Primary(h, { children: "Hello" }),
        ],
      }),
  },
  { name: "LayerDialog", id: "layer-dialog", demo: LayerDialogTile },
  { name: "Loader", id: "loader", demo: (h) => Loader(h, {}) },
  {
    name: "SkeletonLine",
    id: "skeleton-line",
    demo: (h) =>
      h.div
        .class("mr-auto flex w-full max-w-[200px] flex-col gap-2")
        .children(
          SkeletonLine(h, { minWidth: 50, maxWidth: 100 }),
          SkeletonLine(h, { minWidth: 100 }),
          SkeletonLine(h, { minWidth: 50, maxWidth: 75 }),
        ),
  },
  {
    name: "CodeHighlighted",
    id: "code-highlighted",
    demo: CodeHighlightedTile,
  },
  {
    name: "Banner",
    id: "banner",
    demo: (h) =>
      h.div.class("flex flex-col gap-2").children(
        Banner(h, { description: "This is a default banner." }),
        Banner(h, {
          icon: Icon(h, WarningIcon, { weight: "fill" }),
          title: "This is an alert banner.",
          variant: "alert",
        }),
        Banner(h, {
          icon: Icon(h, WarningOctagonIcon, { weight: "fill" }),
          title: "This is an error banner.",
          variant: "error",
        }),
      ),
  },
  { name: "Tabs", id: "tabs", demo: TabsTile },
  {
    name: "Badge",
    id: "badge",
    demo: (h) =>
      h.div
        .class("flex flex-col gap-2")
        .children(
          Badge(h, { variant: "blue", children: "Blue" }),
          Badge(h, { variant: "green", children: "Green" }),
          Badge(h, { variant: "orange", children: "Orange" }),
          Badge(h, { variant: "neutral", children: "Neutral" }),
          Badge(h, { variant: "red", children: "Red" }),
        ),
  },
  {
    name: "CloudflareLogo",
    id: "cloudflare-logo",
    demo: (h) => CloudflareLogo(h, { className: "w-48 max-w-full" }),
  },
  { name: "Toast", id: "toast", demo: ToastTile },
  { name: "Pagination", id: "pagination", demo: PaginationTile },
  {
    name: "InputArea",
    id: "input-area",
    demo: (h) => InputArea(h, { placeholder: "Enter your name" }),
  },
  { name: "InputGroup", id: "input-group", demo: (h) => InputGroupDemo(h) },
  {
    name: "Meter",
    id: "meter",
    demo: (h) =>
      Meter(h, { value: 75, label: "My meter", customValue: "100 / 5,000" }),
  },
  {
    name: "Slider",
    id: "slider",
    demo: (h) =>
      Slider(h, {
        key: "home-slider",
        defaultValue: [25, 75],
        getAriaLabel: (index) => (index === 0 ? "Minimum" : "Maximum"),
        className: "w-48",
      }),
  },
  {
    name: "DatePicker",
    id: "date-picker",
    demo: (h) =>
      h.div
        .class("scale-85 bg-kumo-base p-4")
        .children(DatePicker(h, { key: "home-date-picker", mode: "single" })),
  },
  {
    name: "Breadcrumbs",
    id: "breadcrumbs",
    demo: (h) =>
      h.div
        .class("flex items-center gap-1 text-sm")
        .children(
          h.span.class("text-kumo-subtle").children("Home"),
          h.span.class("text-kumo-inactive").children("/"),
          h.span.class("text-kumo-subtle").children("Docs"),
          h.span.class("text-kumo-inactive").children("/"),
          h.span.class("font-medium").children("Page"),
        ),
  },
  {
    name: "ClipboardText",
    id: "clipboard-text",
    demo: (h) => ClipboardText(h, { text: "npx kumo add button" }),
  },
  {
    name: "CommandPalette",
    id: "command-palette",
    demo: CommandPaletteTile,
  },
  {
    name: "Flow",
    id: "flow",
    demo: (h) =>
      Flow(h, {
        children: [
          Flow.Node(h, { children: "Step 1" }),
          Flow.Node(h, { children: "Step 2" }),
        ],
      }),
  },
  {
    name: "Link",
    id: "link",
    demo: (h) =>
      h.div.class("flex flex-col gap-2 text-sm").children(
        Link(h, { href: "#", children: "Default link" }),
        Link(h, {
          href: "#",
          variant: "current",
          children: "Current color link",
        }),
        Link(h, { href: "#", variant: "plain", children: "Plain link" }),
      ),
  },
  {
    name: "Empty",
    id: "empty",
    demo: (h) =>
      h.div
        .class("flex flex-col items-center gap-1 text-center")
        .children(
          h.span.class("text-sm font-medium").children("No results"),
          h.span
            .class("text-xs text-kumo-subtle")
            .children("Try a different search"),
        ),
  },
  {
    name: "Grid",
    id: "grid",
    demo: (h) =>
      Grid(h, {
        variant: "side-by-side",
        gap: "sm",
        className: "w-[140px]",
        children: ["1", "2", "3", "4"].map((n) =>
          GridItem(h, {
            className: "rounded bg-kumo-control p-3 text-center text-xs",
            children: n,
          }),
        ),
      }),
  },
  {
    name: "Label",
    id: "label",
    demo: (h) =>
      h.div
        .class("flex flex-col gap-2")
        .children(
          Label(h, { children: "Default Label" }),
          Label(h, { showOptional: true, children: "Optional Field" }),
          Label(h, { tooltip: "More info", children: "With Tooltip" }),
        ),
  },
  { name: "Popover", id: "popover", demo: PopoverTile },
  {
    name: "Radio",
    id: "radio",
    demo: (h) =>
      Radio.Group(h, {
        key: "home-radio",
        legend: "Select option",
        defaultValue: "option1",
        children: [
          Radio.Item(h, { value: "option1", label: "Option 1" }),
          Radio.Item(h, { value: "option2", label: "Option 2" }),
        ],
      }),
  },
  {
    name: "SensitiveInput",
    id: "sensitive-input",
    demo: (h) =>
      SensitiveInput(h, {
        key: "home-sensitive-input",
        value: "super-secret-api-key",
        readOnly: true,
      }),
  },
  {
    name: "Table",
    id: "table",
    demo: (h) => {
      const row = (
        name: string,
        variant: "success" | "neutral",
        label: string,
      ) =>
        Table.Row(h, {
          children: [
            Table.Cell(h, { children: name }),
            Table.Cell(h, {
              className: "text-center",
              children: Badge(h, {
                appearance: "dot",
                variant,
                children: label,
              }),
            }),
          ],
        });
      return LayerCard(h, {
        className: "w-full max-w-[280px] p-0",
        children: Table(h, {
          className: "text-sm",
          children: [
            Table.Header(h, {
              variant: "compact",
              children: Table.Row(h, {
                children: [
                  Table.Head(h, { children: "Name" }),
                  Table.Head(h, {
                    className: "text-center",
                    children: "Status",
                  }),
                ],
              }),
            }),
            Table.Body(h, {
              children: [
                row("Worker 1", "success", "Active"),
                row("Worker 2", "neutral", "Paused"),
                row("Worker 3", "success", "Active"),
              ],
            }),
          ],
        }),
      });
    },
  },
  {
    name: "TableOfContents",
    id: "table-of-contents",
    demo: (h) =>
      TableOfContents(h, {
        children: [
          TableOfContents.Title(h, { children: "On this page" }),
          TableOfContents.List(h, {
            children: [
              TableOfContents.Item(h, {
                active: true,
                children: "Introduction",
              }),
              TableOfContents.Item(h, { children: "Installation" }),
              TableOfContents.Item(h, { children: "Usage" }),
            ],
          }),
        ],
      }),
  },
  {
    name: "Text",
    id: "text",
    demo: (h) =>
      h.div.class("flex flex-col gap-1").children(
        Text(h, { size: "lg", bold: true, children: "Large Bold Text" }),
        Text(h, { size: "base", children: "Regular text content" }),
        // React spreads `color` onto the element as an attribute.
        Text(h, {
          size: "sm",
          attrs: { color: "subtle" },
          children: "Small subtle text",
        }),
      ),
  },
];

/** Port of `HomeGrid.tsx`: every component in a square tile linking to its page. */
export const HomeGrid = <M>(h: Html.H<M>) =>
  h.ul
    .attr("data-vr-home-grid", "true")
    .class(
      "grid auto-rows-min grid-cols-1 gap-px bg-kumo-hairline md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4",
    )
    .children(
      ...tiles.map((tile) =>
        h.li
          .key(tile.name)
          .class(
            "relative flex aspect-square w-full min-w-0 items-center justify-center self-stretch bg-kumo-canvas",
          )
          .children(
            h.a
              .attr("href", `/components/${tile.id}`)
              .class(
                "absolute top-4 left-4 text-base font-medium text-kumo-subtle hover:text-kumo-default",
              )
              .children(tile.name),
            h.div
              .class(
                "flex w-full min-w-0 items-center justify-center p-8 leading-normal tracking-normal",
              )
              .children(tile.demo?.(h)),
          ),
      ),
    );
