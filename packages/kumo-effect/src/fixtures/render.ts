import * as echarts from "echarts";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import {
  Button,
  LinkButton,
  RefreshButton,
} from "../components/button/button.ts";
import { Chart } from "../components/chart/EChart.ts";
import { GlobeMap } from "../components/chart/GlobeMap.ts";
import { ChartLegend } from "../components/chart/Legend.ts";
import { BubbleMap, ChoroplethMap } from "../components/chart/Maps.ts";
import { SankeyChart } from "../components/chart/SankeyChart.ts";
import { TimeseriesChart } from "../components/chart/TimeseriesChart.ts";
import { Grid, GridItem } from "../components/grid/grid.ts";
import { Loader } from "../components/loader/loader.ts";
import { Pagination } from "../components/pagination/pagination.ts";
import { Table } from "../components/table/table.ts";
import { Dialog, type DialogParts } from "../components/dialog/dialog.ts";
import {
  DropdownMenu,
  type DropdownMenuParts,
} from "../components/dropdown/dropdown.ts";
import { MenuBar } from "../components/menubar/menubar.ts";
import { Popover, type PopoverParts } from "../components/popover/popover.ts";
import { Toasty } from "../components/toast/toast.ts";
import { Tooltip } from "../components/tooltip/tooltip.ts";
import { Checkbox } from "../components/checkbox/checkbox.ts";
import { DatePicker } from "../components/date-picker/date-picker.ts";
import { DateRangePicker } from "../components/date-range-picker/date-range-picker.ts";
import { Field } from "../components/field/field.ts";
import { InputGroup } from "../components/input-group/input-group.ts";
import { InputArea } from "../components/input/input-area.ts";
import { Input } from "../components/input/input.ts";
import { Label } from "../components/label/label.ts";
import { Radio } from "../components/radio/radio.ts";
import { Select } from "../components/select/select.ts";
import { SensitiveInput } from "../components/sensitive-input/sensitive-input.ts";
import { Slider } from "../components/slider/slider.ts";
import { Switch } from "../components/switch/switch.ts";
import { TagInput } from "../components/tag-input/tag-input.ts";
import { Icon, type IconData } from "../icons/icon.ts";
import * as Icons from "../icons/phosphor/index.ts";
import { AutocompleteDemo } from "./autocomplete-demo.ts";
import { ComboboxDemo } from "./combobox-demo.ts";
import { ToastDemo } from "./toast-demo.ts";
import type { Fixture, FixtureNode } from "./types.ts";

export type { Fixture, FixtureNode, FixtureStep } from "./types.ts";

type Renderer = <M>(h: Html.H<M>, props: Record<string, unknown>) => unknown;

/** Renders child fixture nodes, with `scope` adding renderers (a compound's parts). */
type RenderChildren = <M>(
  h: Html.H<M>,
  nodes: ReadonlyArray<FixtureNode>,
  scope: Scope,
) => Array<any>;
type Scope = Record<string, Renderer | LazyRenderer>;

/** A part that renders its children itself, later: they get a thunk. */
interface LazyRenderer {
  readonly lazy: <M>(
    h: Html.H<M>,
    props: Record<string, unknown>,
    children: () => any,
  ) => unknown;
}

/**
 * A compound root (`Popover`, `Dialog`, …): it gets its children unrendered
 * and renders them inside its view closure, where `Popover.Trigger` and the
 * other parts are bound to its parts.
 */
type CompoundRenderer = <M>(
  h: Html.H<M>,
  props: Record<string, unknown>,
  children: ReadonlyArray<FixtureNode>,
  render: RenderChildren,
) => unknown;

const childProps = (
  nodes: ReadonlyArray<FixtureNode>,
  component: string,
): Record<string, unknown> => {
  for (const node of nodes) {
    if (
      typeof node === "object" &&
      "component" in node &&
      node.component === component
    )
      return { ...node.props };
  }
  return {};
};

const pick = (record: Record<string, unknown>, keys: ReadonlyArray<string>) =>
  Object.fromEntries(
    keys
      .filter((key) => record[key] !== undefined)
      .map((key) => [key, record[key]]),
  );

const positionKeys = [
  "side",
  "align",
  "sideOffset",
  "alignOffset",
  "positionMethod",
];

const compounds: Record<string, CompoundRenderer> = {
  DropdownMenu: (h, props, children, render) =>
    DropdownMenu.Root(h, {
      ...(props as object),
      ...pick(childProps(children, "DropdownMenu.Content"), positionKeys),
      children: (menu: DropdownMenuParts) =>
        render(h, children, {
          "DropdownMenu.Trigger": (h, props) =>
            DropdownMenu.Trigger(h, menu, props as never),
          "DropdownMenu.Content": (h, props) =>
            DropdownMenu.Content(h, menu, props as never),
          "DropdownMenu.Item": (h, props) =>
            DropdownMenu.Item(h, menu, props as never),
          "DropdownMenu.CheckboxItem": (h, props) =>
            DropdownMenu.CheckboxItem(h, menu, props as never),
          "DropdownMenu.RadioGroup": {
            lazy: (h, props, children) =>
              DropdownMenu.RadioGroup(h, menu, { ...props, children } as never),
          },
          "DropdownMenu.RadioItem": {
            lazy: (h, props, children) =>
              DropdownMenu.RadioItem(h, menu, { ...props, children } as never),
          },
          "DropdownMenu.RadioItemIndicator": (h, props) =>
            DropdownMenu.RadioItemIndicator(h, menu, props as never),
          "DropdownMenu.Label": (h, props) =>
            DropdownMenu.Label(h, menu, props as never),
          "DropdownMenu.Separator": (h, props) =>
            DropdownMenu.Separator(h, menu, props as never),
          "DropdownMenu.Shortcut": (h, props) =>
            DropdownMenu.Shortcut(h, props as never),
          "DropdownMenu.Group": {
            lazy: (h, props, children) =>
              DropdownMenu.Group(h, menu, { ...props, children } as never),
          },
        }),
    } as never),
  "Dialog.Root": (h, props, children, render) =>
    Dialog.Root(h, {
      ...(props as object),
      children: (dialog: DialogParts) =>
        render(h, children, {
          "Dialog.Trigger": (h, props) =>
            Dialog.Trigger(h, dialog, props as never),
          Dialog: (h, props) => Dialog.Content(h, dialog, props as never),
          "Dialog.Title": (h, props) => Dialog.Title(h, dialog, props as never),
          "Dialog.Description": (h, props) =>
            Dialog.Description(h, dialog, props as never),
          "Dialog.Close": (h, props) => Dialog.Close(h, dialog, props as never),
        }),
    } as never),
  Popover: (h, props, children, render) =>
    Popover.Root(h, {
      ...(props as object),
      ...pick(childProps(children, "Popover.Content"), positionKeys),
      children: (popover: PopoverParts) =>
        render(h, children, {
          "Popover.Trigger": (h, props) =>
            Popover.Trigger(h, popover, props as never),
          "Popover.Content": (h, props) =>
            Popover.Content(h, popover, props as never),
          "Popover.Arrow": (h, props) =>
            Popover.Arrow(h, popover, props as never),
          "Popover.Title": (h, props) =>
            Popover.Title(h, popover, props as never),
          "Popover.Description": (h, props) =>
            Popover.Description(h, popover, props as never),
          "Popover.Close": (h, props) =>
            Popover.Close(h, popover, props as never),
        }),
    } as never),
};

/**
 * Every component the port renders, by its `@cloudflare/kumo` export name.
 * Add a component here when it is ported; the oracle fails a fixture whose
 * component is missing.
 */
const renderers: Record<string, Renderer> = {
  BubbleMap: (h, props) => BubbleMap(h, props as never),
  Button: (h, props) => Button(h, props as never),
  Chart: (h, props) => Chart(h, props as never),
  "ChartLegend.LargeItem": (h, props) =>
    ChartLegend.LargeItem(h, props as never),
  "ChartLegend.SmallItem": (h, props) =>
    ChartLegend.SmallItem(h, props as never),
  ChoroplethMap: (h, props) => ChoroplethMap(h, props as never),
  GlobeMap: (h, props) => GlobeMap(h, props as never),
  Grid: (h, props) => Grid(h, props as never),
  GridItem: (h, props) => GridItem(h, props as never),
  AutocompleteDemo: (h, props) => AutocompleteDemo(h, props as never),
  Checkbox: (h, props) => Checkbox(h, props as never),
  "Checkbox.Group": (h, props) => Checkbox.Group(h, props as never),
  "Checkbox.Item": (h, props) => Checkbox.Item(h, props as never),
  "Checkbox.Legend": (h, props) => Checkbox.Legend(h, props as never),
  ComboboxDemo: (h, props) => ComboboxDemo(h, props as never),
  DatePicker: (h, props) => DatePicker(h, props as never),
  DateRangePicker: (h, props) => DateRangePicker(h, props as never),
  Field: (h, props) => Field(h, props as never),
  Input: (h, props) => Input(h, props as never),
  InputArea: (h, props) => InputArea(h, props as never),
  InputGroup: (h, props) => InputGroup(h, props as never),
  "InputGroup.Addon": (h, props) => InputGroup.Addon(h, props as never),
  "InputGroup.Button": (h, props) => InputGroup.Button(h, props as never),
  "InputGroup.Description": (h, props) => InputGroup.Description(h, props as never),
  "InputGroup.Input": (h, props) => InputGroup.Input(h, props as never),
  "InputGroup.Label": (h, props) => InputGroup.Label(h, props as never),
  "InputGroup.Suffix": (h, props) => InputGroup.Suffix(h, props as never),
  Label: (h, props) => Label(h, props as never),
  LinkButton: (h, props) => LinkButton(h, props as never),
  RefreshButton: (h, props) => RefreshButton(h, props as never),
  Pagination: (h, props) => Pagination(h, props as never),
  "Pagination.Controls": (h, props) => Pagination.Controls(h, props as never),
  "Pagination.Info": (h, props) => Pagination.Info(h, props as never),
  "Pagination.PageSize": (h, props) => Pagination.PageSize(h, props as never),
  "Pagination.Separator": (h, props) => Pagination.Separator(h, props as never),
  SankeyChart: (h, props) => SankeyChart(h, props as never),
  Table: (h, props) => Table(h, props as never),
  "Table.Body": (h, props) => Table.Body(h, props as never),
  "Table.Cell": (h, props) => Table.Cell(h, props as never),
  "Table.Footer": (h, props) => Table.Footer(h, props as never),
  "Table.Head": (h, props) => Table.Head(h, props as never),
  "Table.Header": (h, props) => Table.Header(h, props as never),
  "Table.ResizeHandle": (h, props) => Table.ResizeHandle(h, props as never),
  "Table.Row": (h, props) => Table.Row(h, props as never),
  TimeseriesChart: (h, props) => TimeseriesChart(h, props as never),
  Loader: (h, props) => Loader(h, props as never),
  MenuBar: (h, props) => MenuBar(h, props as never),
  ToastDemo: (h, props) => ToastDemo(h, props as never),
  Toasty: (h, props) => Toasty(h, props as never),
  Tooltip: (h, props) => Tooltip(h, props as never),
  Radio: (h, props) => Radio(h, props as never),
  "Radio.Group": (h, props) => Radio.Group(h, props as never),
  "Radio.Item": (h, props) => Radio.Item(h, props as never),
  "Radio.Legend": (h, props) => Radio.Legend(h, props as never),
  Select: (h, props) => Select(h, props as never),
  SensitiveInput: (h, props) => SensitiveInput(h, props as never),
  Slider: (h, props) => Slider(h, props as never),
  Switch: (h, props) => Switch(h, props as never),
  "Switch.Group": (h, props) => Switch.Group(h, props as never),
  "Switch.Item": (h, props) => Switch.Item(h, props as never),
  "Switch.Legend": (h, props) => Switch.Legend(h, props as never),
  TagInput: (h, props) => TagInput(h, props as never),
};

export const isRendered = (component: string): boolean =>
  component in renderers || component in compounds;

const iconData = (name: string): IconData | undefined => {
  const icons = Icons as Record<string, IconData>;
  return icons[name.endsWith("Icon") ? name : `${name}Icon`];
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" &&
  v !== null &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));

// `{ module: "echarts" }` stands for the consumer's ECharts import.
const modules: Record<string, unknown> = { echarts };

const toProp = <M>(
  h: Html.H<M>,
  value: unknown,
  scope: Scope = {},
): unknown => {
  // `{ node }`: a rendered node; arrays and plain records are walked.
  if (
    isRecord(value) &&
    typeof value.module === "string" &&
    Object.keys(value).length === 1
  ) {
    return modules[value.module];
  }
  if (isRecord(value) && "node" in value)
    return renderNode(h, value.node as FixtureNode, scope);
  if (Array.isArray(value)) return value.map((item) => toProp(h, item, scope));
  if (
    isRecord(value) &&
    typeof value.icon !== "string" &&
    typeof value.component !== "string"
  )
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, toProp(h, v, scope)]),
    );
  if (
    isRecord(value) &&
    typeof value.icon === "string" &&
    Object.keys(value).length === 1
  ) {
    return iconData(value.icon);
  }
  if (isRecord(value) && typeof value.component === "string")
    return renderNode(h, value as FixtureNode, scope);
  return value;
};

const renderChildren: RenderChildren = (h, nodes, scope) =>
  nodes.map((node) => renderNode(h, node, scope));

const renderNode = <M>(
  h: Html.H<M>,
  node: FixtureNode | ReadonlyArray<FixtureNode> | undefined,
  scope: Scope = {},
): any => {
  if (node === undefined) return undefined;
  if (Array.isArray(node))
    return node.map((child) => renderNode(h, child, scope));
  if (typeof node === "string" || typeof node === "number") return String(node);
  if ("icon" in node) {
    const data = iconData(node.icon);
    return data ? Icon(h, data) : null;
  }
  const {
    component,
    props = {},
    children,
  } = node as Exclude<FixtureNode, string | number | { icon: string }>;
  const resolved: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props))
    resolved[key] = toProp(h, value, scope);
  const compound = compounds[component];
  if (compound) {
    const nodes =
      children === undefined
        ? []
        : Array.isArray(children)
          ? children
          : [children];
    return compound(
      h,
      resolved,
      nodes as ReadonlyArray<FixtureNode>,
      renderChildren,
    );
  }
  const renderer = scope[component] ?? renderers[component];
  if (!renderer) throw new Error(`kumo-effect: ${component} isn't ported yet`);
  if ("lazy" in renderer)
    return renderer.lazy(h, resolved, () => renderNode(h, children, scope));
  if (children !== undefined)
    resolved.children = renderNode(h, children, scope);
  return renderer(h, resolved);
};

/** Renders one oracle fixture. Throws when its component isn't ported. */
export const renderFixture = <M>(
  h: Html.H<M>,
  fixture: Fixture,
): View.Input<M, never> =>
  renderNode(h, {
    component: fixture.component,
    ...(fixture.props ? { props: fixture.props } : {}),
    ...(fixture.children !== undefined ? { children: fixture.children } : {}),
  });
