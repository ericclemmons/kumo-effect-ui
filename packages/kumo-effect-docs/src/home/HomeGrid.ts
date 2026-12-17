import {
  Badge,
  Banner,
  Button,
  ButtonGroup,
  ClipboardText,
  CloudflareLogo,
  Collapsible,
  Flow,
  Grid,
  GridItem,
  Icon,
  LayerCard,
  Link,
  Loader,
  Meter,
  SkeletonLine,
  Table,
  TableOfContents,
  Text,
} from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons/CaretDown";
import { PlusIcon } from "@kumo-effect/kumo/icons/Plus";
import { WarningIcon } from "@kumo-effect/kumo/icons/Warning";
import { WarningOctagonIcon } from "@kumo-effect/kumo/icons/WarningOctagon";
import type { Html } from "effect/ui/html";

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
  { name: "Input", id: "input" },
  { name: "Tag Input", id: "tag-input" },
  { name: "Select", id: "select" },
  { name: "Toolbar", id: "toolbar" },
  { name: "Autocomplete", id: "autocomplete" },
  { name: "Combobox", id: "combobox" },
  { name: "Switch", id: "switch" },
  { name: "Dialog", id: "dialog" },
  { name: "Tooltip", id: "tooltip" },
  { name: "Dropdown", id: "dropdown" },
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
  { name: "Checkbox", id: "checkbox" },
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
  { name: "LayerDialog", id: "layer-dialog" },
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
  { name: "CodeHighlighted", id: "code-highlighted" },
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
  { name: "Tabs", id: "tabs" },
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
  { name: "Toast", id: "toast" },
  { name: "Pagination", id: "pagination" },
  { name: "InputArea", id: "input-area" },
  { name: "InputGroup", id: "input-group" },
  {
    name: "Meter",
    id: "meter",
    demo: (h) =>
      Meter(h, { value: 75, label: "My meter", customValue: "100 / 5,000" }),
  },
  { name: "Slider", id: "slider" },
  { name: "DatePicker", id: "date-picker" },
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
  { name: "CommandPalette", id: "command-palette" },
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
  { name: "Label", id: "label" },
  { name: "Popover", id: "popover" },
  { name: "Radio", id: "radio" },
  { name: "SensitiveInput", id: "sensitive-input" },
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
