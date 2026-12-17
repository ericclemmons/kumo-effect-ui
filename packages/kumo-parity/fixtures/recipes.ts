import type { FixtureNode, Interaction, PropValue, Target } from "./spec.ts";

/** Enum props crossed with each other (variant × size × shape). */
export const PRIMARY_AXES = ["variant", "size", "shape", "appearance"];

/** Enum props that never change rendering in a meaningful way, or need context we do not render. */
export const IGNORED_ENUMS = new Set([
  "type",
  "as",
  "referrerPolicy",
  "positionMethod",
  "lang",
  "role",
  "sticky",
  "layout",
]);

/** Boolean props rendered as states on every primary combination. */
export const STATE_PROPS = [
  "disabled",
  "loading",
  "checked",
  "indeterminate",
  "readOnly",
  "required",
  "masked",
];

/** Two square "countries", for the map base trees. */
const square = (name: string, west: number): PropValue => ({
  type: "Feature",
  properties: { name },
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [west, -30],
        [west + 40, -30],
        [west + 40, 30],
        [west, 30],
        [west, -30],
      ],
    ],
  },
});
const TINY_WORLD: PropValue = {
  type: "FeatureCollection",
  features: [square("West", -45), square("East", 5)],
};

/**
 * Base trees for the variant matrix, used when no docs demo has a usable node
 * or the demo node is not a good neutral base. `$` marks the matrix node: the
 * matrix sets props on the first node whose type equals the component.
 */
export const BASE_TREES: Record<string, FixtureNode> = {
  Button: { type: "Button", children: ["Button"] },
  Badge: { type: "Badge", children: ["Badge"] },
  Banner: {
    type: "Banner",
    props: {
      title: "Update available",
      description: "A new version is ready to install.",
    },
  },
  Checkbox: { type: "Checkbox", props: { label: "Checkbox" } },
  Switch: { type: "Switch", props: { label: "Switch" } },
  Input: {
    type: "Input",
    props: { label: "Label", placeholder: "Placeholder" },
  },
  InputArea: {
    type: "InputArea",
    props: { label: "Label", placeholder: "Placeholder" },
  },
  SensitiveInput: {
    type: "SensitiveInput",
    props: { label: "API Key", defaultValue: "sk_live_abc123xyz789" },
  },
  Select: {
    type: "Select",
    props: {
      label: "Fruit",
      className: "w-[200px]",
      placeholder: "Choose...",
      items: { apple: "Apple", banana: "Banana", cherry: "Cherry" },
    },
  },
  Loader: { type: "Loader" },
  Empty: {
    type: "Empty",
    props: {
      title: "No packages found",
      description: "Get started by installing your first package.",
    },
  },
  Text: { type: "Text", children: ["The quick brown fox"] },
  Link: { type: "Link", props: { href: "#" }, children: ["Link"] },
  Tabs: {
    type: "Tabs",
    props: {
      tabs: [
        { value: "tab1", label: "Tab 1" },
        { value: "tab2", label: "Tab 2" },
        { value: "tab3", label: "Tab 3" },
      ],
      selectedValue: "tab1",
    },
  },
  Meter: { type: "Meter", props: { label: "Storage used", value: 65 } },
  Slider: {
    type: "Slider",
    props: { label: "Volume", defaultValue: 40, className: "w-72" },
  },
  ClipboardText: { type: "ClipboardText", props: { text: "0c239dd2" } },
  Surface: {
    type: "Surface",
    props: { className: "rounded-lg p-4" },
    children: ["Surface"],
  },
  Breadcrumbs: {
    type: "Breadcrumbs",
    children: [
      { type: "Breadcrumbs.Link", props: { href: "#" }, children: ["Home"] },
      { type: "Breadcrumbs.Separator" },
      { type: "Breadcrumbs.Current", children: ["Current"] },
    ],
  },
  Pagination: {
    type: "Pagination",
    props: { page: 1, perPage: 10, totalCount: 100 },
  },
  TagInput: {
    type: "TagInput",
    props: {
      label: "Labels",
      defaultValue: ["frontend", "priority"],
      placeholder: "Add a label",
    },
  },
  Toolbar: {
    type: "Toolbar",
    children: [
      {
        type: "Toolbar.Button",
        props: { icon: { $icon: "FunnelSimpleIcon" }, "aria-label": "Filter" },
      },
      {
        type: "Toolbar.Button",
        props: { icon: { $icon: "GearSixIcon" }, "aria-label": "Settings" },
      },
    ],
  },
  // Charts: their docs demos compute data at runtime, so they get static trees.
  Chart: {
    type: "Chart",
    props: {
      echarts: { $module: "echarts" },
      height: 240,
      options: {
        animation: false,
        xAxis: { type: "category", data: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
        yAxis: { type: "value" },
        series: [{ type: "line", data: [120, 200, 150, 80, 70] }],
      },
    },
  },
  TimeseriesChart: {
    type: "TimeseriesChart",
    props: {
      echarts: { $module: "echarts" },
      height: 240,
      data: [
        {
          name: "Requests",
          color: "#086FFF",
          data: [
            [1768478400000, 120],
            [1768482000000, 200],
            [1768485600000, 150],
            [1768489200000, 80],
          ],
        },
      ],
    },
  },
  SankeyChart: {
    type: "SankeyChart",
    props: {
      echarts: { $module: "echarts" },
      height: 240,
      nodes: [{ name: "Visits" }, { name: "Cached" }, { name: "Origin" }],
      links: [
        { source: "Visits", target: "Cached", value: 70 },
        { source: "Visits", target: "Origin", value: 30 },
      ],
    },
  },
  BubbleMap: {
    type: "BubbleMap",
    props: {
      echarts: { $module: "echarts" },
      geoJson: TINY_WORLD,
      mapName: "parity-world",
      data: [
        { name: "A", lng: -20, lat: 10, value: 40 },
        { name: "B", lng: 20, lat: -10, value: 10 },
      ],
    },
  },
  ChoroplethMap: {
    type: "ChoroplethMap",
    props: {
      echarts: { $module: "echarts" },
      geoJson: TINY_WORLD,
      mapName: "parity-world",
      data: [
        { name: "West", value: 40 },
        { name: "East", value: 10 },
      ],
    },
  },
  GlobeMap: {
    type: "GlobeMap",
    props: {
      height: 320,
      autoRotate: false,
      markers: [{ longitude: -122.4, latitude: 37.8, name: "SFO" }],
    },
  },
};

/** Props set on an enclosing node of the matrix base, for example to render overlays open. */
export const MATRIX_ROOT_PROPS: Record<
  string,
  { type: string; props: Record<string, PropValue> }
> = {
  Dialog: { type: "Dialog.Root", props: { defaultOpen: true } },
  Popover: { type: "Popover.Root", props: { defaultOpen: true } },
  DropdownMenu: { type: "DropdownMenu", props: { defaultOpen: true } },
};

/** Components whose primary matrix also gets pointer and keyboard pseudo-states. */
export const INTERACTIVE = new Set([
  "Button",
  "Checkbox",
  "Switch",
  "Input",
  "InputArea",
  "SensitiveInput",
  "Select",
  "Link",
  "Tabs",
  "Slider",
  "ClipboardText",
  "TagInput",
  "Toolbar",
  "Pagination",
  "Breadcrumbs",
  "Radio",
  "Combobox",
]);

const FOCUSABLE =
  "#root :is(button, a[href], input:not([type=hidden]), textarea, select, [tabindex]:not([tabindex='-1']), [role=switch], [role=checkbox], [role=combobox], [role=slider], [role=tab])";
const first: Target = { css: FOCUSABLE };

/** Pointer and keyboard pseudo-states, driven by real input events. */
export const PSEUDO_STATES: Interaction[] = [
  { name: "hover", steps: [{ kind: "hover", target: first }] },
  { name: "focus-visible", steps: [{ kind: "press", key: "Tab" }] },
  { name: "active", steps: [{ kind: "mousedown", target: first }] },
];

/** Scripted keyboard and pointer flows, attached to the first docs demo of each component. */
export const SCRIPTS: Record<string, Interaction[]> = {
  Select: [
    { name: "open", steps: [{ kind: "click", target: { role: "combobox" } }] },
    {
      name: "keyboard",
      steps: [
        { kind: "focus", target: { role: "combobox" } },
        { kind: "press", key: "ArrowDown" },
        { kind: "press", key: "ArrowDown" },
        { kind: "press", key: "Enter" },
      ],
    },
    {
      name: "typeahead",
      steps: [
        { kind: "click", target: { role: "combobox" } },
        { kind: "type", text: "c" },
      ],
    },
    {
      name: "escape",
      steps: [
        { kind: "click", target: { role: "combobox" } },
        { kind: "press", key: "Escape" },
      ],
    },
  ],
  DropdownMenu: [
    { name: "open", steps: [{ kind: "click", target: { role: "button" } }] },
    {
      name: "keyboard",
      steps: [
        { kind: "focus", target: { role: "button" } },
        { kind: "press", key: "Enter" },
        { kind: "press", key: "ArrowDown" },
        { kind: "press", key: "ArrowDown" },
      ],
    },
    {
      name: "escape",
      steps: [
        { kind: "click", target: { role: "button" } },
        { kind: "press", key: "Escape" },
      ],
    },
  ],
  Popover: [
    { name: "open", steps: [{ kind: "click", target: { role: "button" } }] },
    {
      name: "escape",
      steps: [
        { kind: "click", target: { role: "button" } },
        { kind: "press", key: "Escape" },
      ],
    },
  ],
  Tooltip: [
    { name: "hover", steps: [{ kind: "hover", target: { role: "button" } }] },
    { name: "focus", steps: [{ kind: "press", key: "Tab" }] },
  ],
  Dialog: [
    { name: "open", steps: [{ kind: "click", target: { role: "button" } }] },
    {
      name: "tab-trap",
      steps: [
        { kind: "click", target: { role: "button" } },
        { kind: "press", key: "Tab", times: 3 },
      ],
    },
    {
      name: "escape",
      steps: [
        { kind: "click", target: { role: "button" } },
        { kind: "press", key: "Escape" },
      ],
    },
  ],
  LayerDialog: [
    { name: "open", steps: [{ kind: "click", target: { role: "button" } }] },
    {
      name: "escape",
      steps: [
        { kind: "click", target: { role: "button" } },
        { kind: "press", key: "Escape" },
      ],
    },
  ],
  Tabs: [
    {
      name: "arrows",
      steps: [
        { kind: "press", key: "Tab" },
        { kind: "press", key: "ArrowRight" },
        { kind: "press", key: "ArrowRight" },
        { kind: "press", key: "Enter" },
      ],
    },
    {
      name: "click",
      steps: [{ kind: "click", target: { role: "tab", nth: 1 } }],
    },
  ],
  Radio: [
    {
      name: "arrows",
      steps: [
        { kind: "press", key: "Tab" },
        { kind: "press", key: "ArrowDown" },
        { kind: "press", key: "ArrowDown" },
      ],
    },
    {
      name: "click",
      steps: [{ kind: "click", target: { role: "radio", nth: 1 } }],
    },
  ],
  Checkbox: [
    {
      name: "toggle",
      steps: [
        { kind: "click", target: { role: "checkbox" } },
        { kind: "press", key: " " },
      ],
    },
  ],
  Switch: [
    {
      name: "toggle",
      steps: [
        { kind: "click", target: { role: "switch" } },
        { kind: "press", key: " " },
      ],
    },
  ],
  Collapsible: [
    {
      name: "toggle",
      steps: [
        { kind: "click", target: { role: "button" } },
        { kind: "press", key: "Enter" },
      ],
    },
  ],
  Slider: [
    {
      name: "keys",
      steps: [
        { kind: "press", key: "Tab" },
        { kind: "press", key: "ArrowRight", times: 3 },
        { kind: "press", key: "End" },
        { kind: "press", key: "Home" },
      ],
    },
  ],
  Input: [
    {
      name: "type",
      steps: [
        { kind: "click", target: { role: "textbox" } },
        { kind: "type", text: "hello" },
      ],
    },
  ],
  InputArea: [
    {
      name: "type",
      steps: [
        { kind: "click", target: { role: "textbox" } },
        { kind: "type", text: "hello\nworld" },
      ],
    },
  ],
  TagInput: [
    {
      name: "add-remove",
      steps: [
        { kind: "click", target: { css: "#root input" } },
        { kind: "type", text: "backend" },
        { kind: "press", key: "Enter" },
        { kind: "press", key: "Backspace" },
      ],
    },
  ],
  SensitiveInput: [
    {
      name: "reveal",
      steps: [
        { kind: "press", key: "Tab" },
        { kind: "press", key: "Tab" },
        { kind: "press", key: "Enter" },
      ],
    },
  ],
  Toolbar: [
    {
      name: "arrows",
      steps: [
        { kind: "press", key: "Tab" },
        { kind: "press", key: "ArrowRight" },
        { kind: "press", key: "ArrowRight" },
      ],
    },
  ],
  Pagination: [
    {
      name: "next",
      steps: [{ kind: "click", target: { role: "button", name: "Next page" } }],
    },
  ],
};
