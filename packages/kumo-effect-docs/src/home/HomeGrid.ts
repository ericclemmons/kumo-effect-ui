import { Button, Loader, TableOfContents } from "@kumo-effect/kumo";
import { PlusIcon } from "@kumo-effect/kumo/icons/Plus";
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
      h.div
        .class("grid gap-3")
        .children(
          Button(h, { icon: PlusIcon, children: "Create Worker" }),
          Button(h, {
            variant: "primary",
            icon: PlusIcon,
            children: "Create Worker",
          }),
          Button(h, { loading: true, children: "Create Worker" }),
        ),
  },
  { name: "Button Group", id: "button-group" },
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
  { name: "Collapsible", id: "collapsible" },
  { name: "Checkbox", id: "checkbox" },
  { name: "LayerCard", id: "layer-card" },
  { name: "LayerDialog", id: "layer-dialog" },
  { name: "Loader", id: "loader", demo: (h) => Loader(h, {}) },
  { name: "SkeletonLine", id: "skeleton-line" },
  { name: "CodeHighlighted", id: "code-highlighted" },
  { name: "Banner", id: "banner" },
  { name: "Tabs", id: "tabs" },
  { name: "Badge", id: "badge" },
  { name: "CloudflareLogo", id: "cloudflare-logo" },
  { name: "Toast", id: "toast" },
  { name: "Pagination", id: "pagination" },
  { name: "InputArea", id: "input-area" },
  { name: "InputGroup", id: "input-group" },
  { name: "Meter", id: "meter" },
  { name: "Slider", id: "slider" },
  { name: "DatePicker", id: "date-picker" },
  { name: "Breadcrumbs", id: "breadcrumbs" },
  { name: "ClipboardText", id: "clipboard-text" },
  { name: "CommandPalette", id: "command-palette" },
  { name: "Flow", id: "flow" },
  { name: "Link", id: "link" },
  { name: "Empty", id: "empty" },
  { name: "Grid", id: "grid" },
  { name: "Label", id: "label" },
  { name: "Popover", id: "popover" },
  { name: "Radio", id: "radio" },
  { name: "SensitiveInput", id: "sensitive-input" },
  { name: "Table", id: "table" },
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
  { name: "Text", id: "text" },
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
