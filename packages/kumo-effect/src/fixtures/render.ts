import * as echartsCharts from "echarts/charts";
import * as echartsComponents from "echarts/components";
import * as echarts from "echarts/core";
import * as echartsFeatures from "echarts/features";
import * as echartsRenderers from "echarts/renderers";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import {
  ArtifactsEmpty,
  ArtifactsErrorBanner,
  ArtifactsErrorState,
  ArtifactsFileLabel,
  ArtifactsFileListRetry,
  ArtifactsListFooter,
  ArtifactsLoading,
  ArtifactsMatches,
  ArtifactsSearchMorph,
  ArtifactsSheetGroup,
  ArtifactsSheetSearch,
  ArtifactsSkeleton,
  ArtifactsSkeletonShape,
  ArtifactsSkeletonText,
} from "../blocks/artifacts/artifacts-shared.ts";
import { ArtifactsPlainCode } from "../blocks/artifacts/artifacts-code.ts";
import {
  ArtifactsMarkdownDemo,
  ArtifactsPreviewDemo,
  ArtifactsPreviewSlotDemo,
} from "./artifacts-previews-demo.ts";
import {
  ArtifactsDiff,
  ArtifactsDiffBrowser,
  ArtifactsDiffLines,
  ArtifactsDiffList,
  ArtifactsDiffToolbar,
} from "../blocks/artifacts/artifacts-diff.ts";
import { ArtifactsFileIcon } from "../blocks/artifacts/artifacts-file-icon.ts";
import { FileTree } from "../blocks/artifacts/file-tree.ts";
import { DeleteResource } from "../blocks/delete-resource/delete-resource.ts";
import { PageHeader } from "../blocks/page-header/page-header.ts";
import { ResourceListPage } from "../blocks/resource-list/resource-list.ts";
import { Badge } from "../components/badge/badge.ts";
import { Banner } from "../components/banner/banner.ts";
import { Breadcrumbs } from "../components/breadcrumbs/breadcrumbs.ts";
import {
  Button,
  LinkButton,
  RefreshButton,
} from "../components/button/button.ts";
import { Dialog, type DialogParts } from "../components/dialog/dialog.ts";
import {
  DropdownMenu,
  type DropdownMenuParts,
} from "../components/dropdown/dropdown.ts";
import { Loader } from "../components/loader/loader.ts";
import { MenuBar } from "../components/menubar/menubar.ts";
import { Pagination } from "../components/pagination/pagination.ts";
import { Popover, type PopoverParts } from "../components/popover/popover.ts";
import { Toasty } from "../components/toast/toast.ts";
import { Tooltip, TooltipProvider } from "../components/tooltip/tooltip.ts";
import { Checkbox } from "../components/checkbox/checkbox.ts";
import { DatePicker } from "../components/date-picker/date-picker.ts";
import { DateRangePicker } from "../components/date-range-picker/date-range-picker.ts";
import { Field } from "../components/field/field.ts";
import { InputGroup } from "../components/input-group/input-group.ts";
import { InputArea } from "../components/input/input-area.ts";
import { Input } from "../components/input/input.ts";
import { Label } from "../components/label/label.ts";
import { Radio } from "../components/radio/radio.ts";
import { Select, type SelectParts } from "../components/select/select.ts";
import { SensitiveInput } from "../components/sensitive-input/sensitive-input.ts";
import { Slider } from "../components/slider/slider.ts";
import { Switch } from "../components/switch/switch.ts";
import { TagInput } from "../components/tag-input/tag-input.ts";
import * as Icons from "../icons/phosphor/index.ts";
import { AutocompleteDemo } from "./autocomplete-demo.ts";
import { ComboboxCustomTriggerDemo, ComboboxDemo } from "./combobox-demo.ts";
import { ButtonGroup } from "../components/button-group/button-group.ts";
import { Chart } from "../components/chart/EChart.ts";
import { GlobeMap } from "../components/chart/GlobeMap.ts";
import { ChartLegend } from "../components/chart/Legend.ts";
import { BubbleMap, ChoroplethMap } from "../components/chart/Maps.ts";
import { SankeyChart } from "../components/chart/SankeyChart.ts";
import { TimeseriesChart } from "../components/chart/TimeseriesChart.ts";
import { ClipboardText } from "../components/clipboard-text/clipboard-text.ts";
import {
  CloudflareLogo,
  PoweredByCloudflare,
} from "../components/cloudflare-logo/cloudflare-logo.ts";
import { Code, CodeBlock } from "../components/code/code.ts";
import { Collapsible } from "../components/collapsible/collapsible.ts";
import { Empty } from "../components/empty/empty.ts";
import { Flow } from "../components/flow/flow.ts";
import { Grid, GridItem } from "../components/grid/grid.ts";
import { InlineCopyText } from "../components/inline-copy-text/inline-copy-text.ts";
import { LayerCard } from "../components/layer-card/layer-card.ts";
import {
  LayerDialog,
  type LayerDialogParts,
} from "../components/layer-dialog/layer-dialog.ts";
import { Link } from "../components/link/link.ts";
import { Meter } from "../components/meter/meter.ts";
import { SkeletonLine } from "../components/skeleton-line/skeleton-line.ts";
import {
  Sidebar,
  type SidebarCollapseParts,
  type SidebarParts,
} from "../components/sidebar/sidebar.ts";
import { Surface } from "../components/surface/surface.ts";
import { Table } from "../components/table/table.ts";
import { TableOfContents } from "../components/table-of-contents/table-of-contents.ts";
import { Tabs } from "../components/tabs/tabs.ts";
import { Text } from "../components/text/text.ts";
import { Toolbar } from "../components/toolbar/toolbar.ts";
import { Icon, type IconData, type IconOptions } from "../icons/icon.ts";
import { CommandPaletteDemo } from "./navigation-demos.ts";
import { ArtifactsFixture } from "./artifacts-fixture.ts";
import { ToastDemo } from "./toast-demo.ts";
import { ToolbarComboboxDemo, ToolbarSelectDemo } from "./toolbar-demo.ts";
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
/** Extra renderers by node type, checked before the built-in ones (used by `../parity.ts`). */
export type FixtureScope = Scope;

/** A part that renders its children itself, later: they get a thunk. */
interface LazyRenderer {
  readonly lazy: <M>(
    h: Html.H<M>,
    props: Record<string, unknown>,
    /** Renders the children, with `extra` renderers added to the scope. */
    children: (extra?: Scope) => any,
  ) => unknown;
  /** Props passed as fixture nodes, for parts the renderer binds itself. */
  readonly raw?: ReadonlyArray<string>;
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

/** `childProps`, searching nested children too, such as a Portal's Positioner. */
const deepChildProps = (
  nodes: ReadonlyArray<FixtureNode>,
  component: string,
): Record<string, unknown> => {
  for (const node of nodes) {
    if (typeof node !== "object" || !("component" in node)) continue;
    if (node.component === component) return { ...node.props };
    const nested = node.children ?? [];
    const found = deepChildProps(
      Array.isArray(nested) ? nested : [nested as FixtureNode],
      component,
    );
    if (Object.keys(found).length > 0) return found;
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
  "anchor",
];

const dropdownScope = (menu: DropdownMenuParts): Scope => ({
  "DropdownMenu.Trigger": (h, props) =>
    DropdownMenu.Trigger(h, menu, props as never),
  "DropdownMenu.Content": (h, props) =>
    DropdownMenu.Content(h, menu, props as never),
  "DropdownMenu.Item": (h, props) => DropdownMenu.Item(h, menu, props as never),
  "DropdownMenu.LinkItem": (h, props) =>
    DropdownMenu.LinkItem(h, menu, props as never),
  // A submenu's parts bind to the submenu inside it.
  "DropdownMenu.Sub": {
    lazy: (h, props, children) =>
      DropdownMenu.Sub(h, menu, {
        ...props,
        children: (sub: DropdownMenuParts) => [children(dropdownScope(sub))],
      } as never),
  },
  "DropdownMenu.SubTrigger": (h, props) =>
    DropdownMenu.SubTrigger(h, menu, props as never),
  "DropdownMenu.SubContent": (h, props) =>
    DropdownMenu.SubContent(h, menu, props as never),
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
});

const compounds: Record<string, CompoundRenderer> = {
  DropdownMenu: (h, props, children, render) =>
    DropdownMenu.Root(h, {
      ...(props as object),
      ...pick(childProps(children, "DropdownMenu.Content"), positionKeys),
      children: (menu: DropdownMenuParts) =>
        render(h, children, dropdownScope(menu)),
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
  "LayerDialog.Alert": (h, props, children, render) =>
    LayerDialog.Alert(h, {
      ...(props as object),
      children: (dialog: LayerDialogParts) =>
        render(h, children, {
          "LayerDialog.Trigger": (h, props) =>
            LayerDialog.Trigger(h, dialog, props as never),
          "LayerDialog.Content": (h, props) =>
            LayerDialog.Content(h, dialog, props as never),
          "LayerDialog.Title": (h, props) =>
            LayerDialog.Title(h, dialog, props as never),
          "LayerDialog.Description": (h, props) =>
            LayerDialog.Description(h, dialog, props as never),
          "LayerDialog.Body": (h, props) =>
            LayerDialog.Body(h, dialog, props as never),
          "LayerDialog.Actions": (h, props) =>
            LayerDialog.Actions(h, dialog, props as never),
          "LayerDialog.Action": {
            raw: ["menu"],
            lazy: (h, props, children) =>
              LayerDialog.Action(h, dialog, {
                ...props,
                children: children(),
                menu: props.menu
                  ? (menu: DropdownMenuParts) =>
                      render(
                        h,
                        props.menu as ReadonlyArray<FixtureNode>,
                        dropdownScope(menu),
                      )
                  : undefined,
              } as never),
          },
          "LayerDialog.Separator": (h, props) =>
            LayerDialog.Separator(h, props as never),
        }),
    } as never),
  "LayerDialog.Root": (h, props, children, render) =>
    LayerDialog.Root(h, {
      ...(props as object),
      children: (dialog: LayerDialogParts) =>
        render(h, children, {
          "LayerDialog.Trigger": (h, props) =>
            LayerDialog.Trigger(h, dialog, props as never),
          "LayerDialog.Content": (h, props) =>
            LayerDialog.Content(h, dialog, props as never),
          "LayerDialog.Title": (h, props) =>
            LayerDialog.Title(h, dialog, props as never),
          "LayerDialog.Description": (h, props) =>
            LayerDialog.Description(h, dialog, props as never),
          "LayerDialog.Body": (h, props) =>
            LayerDialog.Body(h, dialog, props as never),
          "LayerDialog.Actions": (h, props) =>
            LayerDialog.Actions(h, dialog, props as never),
          "LayerDialog.Action": {
            raw: ["menu"],
            lazy: (h, props, children) =>
              LayerDialog.Action(h, dialog, {
                ...props,
                children: children(),
                menu: props.menu
                  ? (menu: DropdownMenuParts) =>
                      render(
                        h,
                        props.menu as ReadonlyArray<FixtureNode>,
                        dropdownScope(menu),
                      )
                  : undefined,
              } as never),
          },
          "LayerDialog.Separator": (h, props) =>
            LayerDialog.Separator(h, props as never),
        }),
    } as never),
  Select: (h, props, children, render) =>
    Select(h, {
      ...(props as object),
      children: (select: SelectParts) =>
        render(h, children, {
          "Select.Option": (h, props) =>
            Select.Option(h, select, props as never),
          "Select.Group": (h, props) => Select.Group(h, select, props as never),
          "Select.GroupLabel": (h, props) =>
            Select.GroupLabel(h, select, props as never),
          "Select.Separator": (h, props) =>
            Select.Separator(h, select, props as never),
        }),
    } as never),
  "Sidebar.Provider": (h, props, children, render) =>
    Sidebar.Provider(h, {
      ...(props as object),
      children: (sidebar: SidebarParts) =>
        render(h, children, {
          Sidebar: (h, props) => Sidebar(h, sidebar, props as never),
          "Sidebar.MenuButton": (h, props) =>
            Sidebar.MenuButton(h, sidebar, props as never),
          "Sidebar.Trigger": (h, props) =>
            Sidebar.Trigger(h, sidebar, props as never),
          "Sidebar.Close": (h, props) =>
            Sidebar.Close(h, sidebar, props as never),
          "Sidebar.Rail": (h, props) =>
            Sidebar.Rail(h, sidebar, props as never),
          "Sidebar.ResizeHandle": (h, props) =>
            Sidebar.ResizeHandle(h, sidebar, props as never),
          "Sidebar.Collapsible": {
            lazy: (h, props, children) =>
              Sidebar.Collapsible(h, sidebar, {
                ...props,
                children: (collapse: SidebarCollapseParts) =>
                  children({
                    "Sidebar.CollapsibleTrigger": (h, props) =>
                      Sidebar.CollapsibleTrigger(h, collapse, props as never),
                    "Sidebar.CollapsibleContent": (h, props) =>
                      Sidebar.CollapsibleContent(h, collapse, props as never),
                    "Sidebar.MenuChevron": (h, props) =>
                      Sidebar.MenuChevron(h, collapse, props as never),
                  }),
              } as never),
          },
        }),
    } as never),
  TooltipProvider: (h, props, children, render) =>
    TooltipProvider(h, {
      props: pick(props, ["timeout"]),
      view: () => {
        const nodes = render(h, children, {});
        return nodes.length === 1 ? nodes[0] : nodes;
      },
    } as never),
  // Effect UI has no context, so the fixture hands the translations to the
  // components below as default props. Explicit props still win, as in Kumo.
  KumoLocaleProvider: (h, props, children, render) => {
    const { label } = (props.translations ?? {}) as {
      label?: { optional?: string; tooltip?: string };
    };
    return render(h, children, {
      Label: (h, props) =>
        Label(h, {
          ...pick(
            {
              optionalLabel: label?.optional,
              tooltipAriaLabel: label?.tooltip,
            },
            ["optionalLabel", "tooltipAriaLabel"],
          ),
          ...props,
        } as never),
    });
  },
  Popover: (h, props, children, render) =>
    Popover.Root(h, {
      ...(props as object),
      ...pick(childProps(children, "Popover.Content"), positionKeys),
      ...pick(deepChildProps(children, "Popover.Positioner"), positionKeys),
      children: (popover: PopoverParts) =>
        render(h, children, {
          "Popover.Trigger": (h, props) =>
            Popover.Trigger(h, popover, props as never),
          "Popover.Portal": (h, props) =>
            Popover.Portal(h, popover, props as never),
          "Popover.Backdrop": (h, props) =>
            Popover.Backdrop(h, popover, props as never),
          "Popover.Positioner": (h, props) =>
            Popover.Positioner(h, popover, props as never),
          "Popover.Popup": (h, props) =>
            Popover.Popup(h, popover, props as never),
          "Popover.Viewport": (h, props) =>
            Popover.Viewport(h, popover, props as never),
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
compounds["Popover.Root"] = compounds.Popover!;

/**
 * Every component the port renders, by its `@cloudflare/kumo` export name.
 * Add a component here when it is ported; the oracle fails a fixture whose
 * component is missing.
 */
const renderers: Record<string, Renderer> = {
  ArtifactsDiff: (h, props) => ArtifactsDiff(h, props as never),
  ArtifactsFixture: (h, props) => ArtifactsFixture(h, props as never),
  ArtifactsDiffBrowser: (h, props) => ArtifactsDiffBrowser(h, props as never),
  ArtifactsDiffLines: (h, props) => ArtifactsDiffLines(h, props as never),
  ArtifactsDiffList: (h, props) => ArtifactsDiffList(h, props as never),
  ArtifactsDiffToolbar: (h, props) => ArtifactsDiffToolbar(h, props as never),
  ArtifactsEmpty: (h, props) => ArtifactsEmpty(h, props as never),
  ArtifactsErrorBanner: (h, props) => ArtifactsErrorBanner(h, props as never),
  ArtifactsErrorState: (h, props) => ArtifactsErrorState(h, props as never),
  ArtifactsFileIcon: (h, props) => ArtifactsFileIcon(h, props as never),
  ArtifactsFileLabel: (h, props) => ArtifactsFileLabel(h, props as never),
  ArtifactsFileListRetry: (h, props) =>
    ArtifactsFileListRetry(h, props as never),
  ArtifactsListFooter: (h, props) => ArtifactsListFooter(h, props as never),
  ArtifactsLoading: (h, props) => ArtifactsLoading(h, props as never),
  ArtifactsMarkdownDemo: (h, props) => ArtifactsMarkdownDemo(h, props as never),
  ArtifactsMatches: (h, props) => ArtifactsMatches(h, props as never),
  ArtifactsPlainCode: (h, props) => ArtifactsPlainCode(h, props as never),
  ArtifactsPreviewDemo: (h, props) => ArtifactsPreviewDemo(h, props as never),
  ArtifactsPreviewSlotDemo: (h, props) =>
    ArtifactsPreviewSlotDemo(h, props as never),
  ArtifactsSearchMorph: (h, props) => ArtifactsSearchMorph(h, props as never),
  ArtifactsSheetGroup: (h, props) =>
    ArtifactsSheetGroup(h, {
      ...props,
      children: ([] as unknown[]).concat(props.children ?? []),
    } as never),
  ArtifactsSheetSearch: (h, props) => ArtifactsSheetSearch(h, props as never),
  ArtifactsSkeleton: (h, props) => ArtifactsSkeleton(h, props as never),
  ArtifactsSkeletonShape: (h, props) =>
    ArtifactsSkeletonShape(h, props as never),
  ArtifactsSkeletonText: (h, props) => ArtifactsSkeletonText(h, props as never),
  Badge: (h, props) => Badge(h, props as never),
  Banner: (h, props) => Banner(h, props as never),
  "Banner.Action": (h, props) => Banner.Action(h, props as never),
  Breadcrumbs: (h, props) => Breadcrumbs(h, props as never),
  "Breadcrumbs.Clipboard": (h, props) =>
    Breadcrumbs.Clipboard(h, props as never),
  "Breadcrumbs.Current": (h, props) => Breadcrumbs.Current(h, props as never),
  "Breadcrumbs.Link": (h, props) => Breadcrumbs.Link(h, props as never),
  "Breadcrumbs.Separator": (h) => Breadcrumbs.Separator(h),
  BubbleMap: (h, props) => BubbleMap(h, props as never),
  Button: (h, props) => Button(h, props as never),
  AutocompleteDemo: (h, props) => AutocompleteDemo(h, props as never),
  Checkbox: (h, props) => Checkbox(h, props as never),
  "Checkbox.Group": (h, props) => Checkbox.Group(h, props as never),
  "Checkbox.Item": (h, props) => Checkbox.Item(h, props as never),
  "Checkbox.Legend": (h, props) => Checkbox.Legend(h, props as never),
  ComboboxCustomTriggerDemo: (h, props) =>
    ComboboxCustomTriggerDemo(h, props as never),
  ComboboxDemo: (h, props) => ComboboxDemo(h, props as never),
  DatePicker: (h, props) => DatePicker(h, props as never),
  DeleteResource: (h, props) => DeleteResource(h, props as never),
  DateRangePicker: (h, props) => DateRangePicker(h, props as never),
  Field: (h, props) => Field(h, props as never),
  FileTree: (h, props) => FileTree(h, props as never),
  Input: (h, props) => Input(h, props as never),
  InputArea: (h, props) => InputArea(h, props as never),
  InputGroup: (h, props) => InputGroup(h, props as never),
  "InputGroup.Addon": (h, props) => InputGroup.Addon(h, props as never),
  "InputGroup.Button": (h, props) => InputGroup.Button(h, props as never),
  "InputGroup.Description": (h, props) =>
    InputGroup.Description(h, props as never),
  "InputGroup.Input": (h, props) => InputGroup.Input(h, props as never),
  "InputGroup.Label": (h, props) => InputGroup.Label(h, props as never),
  "InputGroup.Suffix": (h, props) => InputGroup.Suffix(h, props as never),
  Label: (h, props) => Label(h, props as never),
  ButtonGroup: (h, props) => ButtonGroup(h, props as never),
  Chart: (h, props) => Chart(h, props as never),
  "ChartLegend.LargeItem": (h, props) =>
    ChartLegend.LargeItem(h, props as never),
  "ChartLegend.SmallItem": (h, props) =>
    ChartLegend.SmallItem(h, props as never),
  ChoroplethMap: (h, props) => ChoroplethMap(h, props as never),
  ClipboardText: (h, props) => ClipboardText(h, props as never),
  CloudflareLogo: (h, props) => CloudflareLogo(h, props as never),
  CommandPaletteDemo: (h, props) => CommandPaletteDemo(h, props as never),
  Code: (h, props) => Code(h, props as never),
  "Code.Block": (h, props) => Code.Block(h, props as never),
  CodeBlock: (h, props) => CodeBlock(h, props as never),
  "Collapsible.DefaultPanel": (h, props) =>
    Collapsible.DefaultPanel(h, props as never),
  "Collapsible.DefaultTrigger": (h, props) =>
    Collapsible.DefaultTrigger(h, props as never),
  "Collapsible.Panel": (h, props) => Collapsible.Panel(h, props as never),
  "Collapsible.Root": (h, props) => Collapsible.Root(h, props as never),
  "Collapsible.Trigger": (h, props) => Collapsible.Trigger(h, props as never),
  Empty: (h, props) => Empty(h, props as never),
  Flow: (h, props) => Flow(h, props as never),
  "Flow.Anchor": (h, props) => Flow.Anchor(h, props as never),
  "Flow.List": (h, props) => Flow.List(h, props as never),
  "Flow.Node": (h, props) => Flow.Node(h, props as never),
  "Flow.Parallel": (h, props) => Flow.Parallel(h, props as never),
  GlobeMap: (h, props) => GlobeMap(h, props as never),
  Grid: (h, props) => Grid(h, props as never),
  GridItem: (h, props) => GridItem(h, props as never),
  InlineCopyText: (h, props) => InlineCopyText(h, props as never),
  LayerCard: (h, props) => LayerCard(h, props as never),
  "LayerCard.Primary": (h, props) => LayerCard.Primary(h, props as never),
  "LayerCard.Secondary": (h, props) => LayerCard.Secondary(h, props as never),
  Link: (h, props) => Link(h, props as never),
  "Link.ExternalIcon": (h, props) => Link.ExternalIcon(h, props as never),
  LinkButton: (h, props) => LinkButton(h, props as never),
  Loader: (h, props) => Loader(h, props as never),
  MenuBar: (h, props) => MenuBar(h, props as never),
  PageHeader: (h, props) => PageHeader(h, props as never),
  Pagination: (h, props) => Pagination(h, props as never),
  "Pagination.Controls": (h, props) => Pagination.Controls(h, props as never),
  "Pagination.Info": (h, props) => Pagination.Info(h, props as never),
  "Pagination.PageSize": (h, props) => Pagination.PageSize(h, props as never),
  "Pagination.Separator": (h, props) => Pagination.Separator(h, props as never),
  ToastDemo: (h, props) => ToastDemo(h, props as never),
  ToolbarComboboxDemo: (h, props) => ToolbarComboboxDemo(h, props as never),
  ToolbarSelectDemo: (h, props) => ToolbarSelectDemo(h, props as never),
  Toasty: (h, props) => Toasty(h, props as never),
  Tooltip: (h, props) => Tooltip(h, props as never),
  Radio: (h, props) => Radio(h, props as never),
  "Radio.Group": (h, props) => Radio.Group(h, props as never),
  "Radio.Item": (h, props) => Radio.Item(h, props as never),
  "Radio.Legend": (h, props) => Radio.Legend(h, props as never),
  SensitiveInput: (h, props) => SensitiveInput(h, props as never),
  Slider: (h, props) => Slider(h, props as never),
  Switch: (h, props) => Switch(h, props as never),
  "Switch.Group": (h, props) => Switch.Group(h, props as never),
  "Switch.Item": (h, props) => Switch.Item(h, props as never),
  "Switch.Legend": (h, props) => Switch.Legend(h, props as never),
  TagInput: (h, props) => TagInput(h, props as never),
  Meter: (h, props) => Meter(h, props as never),
  PoweredByCloudflare: (h, props) => PoweredByCloudflare(h, props as never),
  RefreshButton: (h, props) => RefreshButton(h, props as never),
  SankeyChart: (h, props) => SankeyChart(h, props as never),
  ResourceListPage: (h, props) => ResourceListPage(h, props as never),
  "Sidebar.Content": (h, props) => Sidebar.Content(h, props as never),
  "Sidebar.Footer": (h, props) => Sidebar.Footer(h, props as never),
  "Sidebar.Group": (h, props) => Sidebar.Group(h, props as never),
  "Sidebar.GroupLabel": (h, props) => Sidebar.GroupLabel(h, props as never),
  "Sidebar.Header": (h, props) => Sidebar.Header(h, props as never),
  "Sidebar.Loading": (h, props) => Sidebar.Loading(h, props as never),
  "Sidebar.Menu": (h, props) => Sidebar.Menu(h, props as never),
  "Sidebar.MenuBadge": (h, props) => Sidebar.MenuBadge(h, props as never),
  "Sidebar.MenuChevron": (h, props) =>
    Sidebar.MenuChevron(h, undefined, props as never),
  "Sidebar.MenuItem": (h, props) => Sidebar.MenuItem(h, props as never),
  "Sidebar.MenuSub": (h, props) => Sidebar.MenuSub(h, props as never),
  "Sidebar.MenuSubButton": (h, props) =>
    Sidebar.MenuSubButton(h, props as never),
  "Sidebar.MenuSubItem": (h, props) => Sidebar.MenuSubItem(h, props as never),
  "Sidebar.Separator": (h, props) => Sidebar.Separator(h, props as never),
  "Sidebar.SlidingView": (h, props) => Sidebar.SlidingView(h, props as never),
  "Sidebar.SlidingViews": (h, props) => Sidebar.SlidingViews(h, props as never),
  SkeletonLine: (h, props) => SkeletonLine(h, props as never),
  Surface: (h, props) => Surface(h, props as never),
  Table: (h, props) => Table(h, props as never),
  "Table.Body": (h, props) => Table.Body(h, props as never),
  "Table.Cell": (h, props) => Table.Cell(h, props as never),
  "Table.CheckCell": (h, props) => Table.CheckCell(h, props as never),
  "Table.CheckHead": (h, props) => Table.CheckHead(h, props as never),
  "Table.Footer": (h, props) => Table.Footer(h, props as never),
  "Table.Head": (h, props) => Table.Head(h, props as never),
  "Table.Header": (h, props) => Table.Header(h, props as never),
  "Table.ResizeHandle": (h, props) => Table.ResizeHandle(h, props as never),
  "Table.Row": (h, props) => Table.Row(h, props as never),
  TableOfContents: (h, props) => TableOfContents(h, props as never),
  "TableOfContents.Group": (h, props) =>
    TableOfContents.Group(h, props as never),
  "TableOfContents.Item": (h, props) => TableOfContents.Item(h, props as never),
  "TableOfContents.List": (h, props) => TableOfContents.List(h, props as never),
  "TableOfContents.Title": (h, props) =>
    TableOfContents.Title(h, props as never),
  Tabs: (h, props) => Tabs(h, props as never),
  Text: (h, props) => Text(h, props as never),
  TimeseriesChart: (h, props) => TimeseriesChart(h, props as never),
  "Toolbar.Button": (h, props) => Toolbar.Button(h, props as never),
  "Toolbar.Input": (h, props) => Toolbar.Input(h, props as never),
  "Toolbar.InputGroup": (h, props) => Toolbar.InputGroup(h, props as never),
  "Toolbar.Link": (h, props) => Toolbar.Link(h, props as never),
  Toolbar: (h, props) => Toolbar(h, props as never),
};

export const isRendered = (component: string): boolean =>
  // A lowercase `component` is an HTML element, which `renderNode` draws.
  /^[a-z]/.test(component) || component in renderers || component in compounds;

const iconData = (name: string): IconData | undefined => {
  const icons = Icons as Record<string, IconData>;
  return icons[name.endsWith("Icon") ? name : `${name}Icon`];
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" &&
  v !== null &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));

// `{ module: "echarts" }` stands for the consumer's ECharts import: the full
// package, registered on first use rather than at import, so a page that
// loads this renderer without drawing a fixture chart (the docs site)
// registers only what its own charts import.
const fullEcharts = () => {
  echarts.use(
    [
      echartsCharts,
      echartsComponents,
      echartsFeatures,
      echartsRenderers,
    ].flatMap((group) => Object.values(group)) as Parameters<
      typeof echarts.use
    >[0],
  );
  return echarts;
};
const modules: Record<string, () => unknown> = { echarts: fullEcharts };

const iconNode = <M>(
  h: Html.H<M>,
  name: string,
  props: Record<string, unknown> = {},
) => {
  const data = iconData(name);
  if (!data) return null;
  const { className, ...rest } = props;
  return Icon(h, data, {
    ...(rest as IconOptions),
    ...(className !== undefined ? { className: className as string } : {}),
  });
};

const toProp = <M>(
  h: Html.H<M>,
  value: unknown,
  scope: Scope = {},
): unknown => {
  // `{ node }`: a rendered node; arrays and plain records are walked.
  if (isRecord(value) && "node" in value)
    return renderNode(h, value.node as FixtureNode, scope);
  if (Array.isArray(value)) return value.map((item) => toProp(h, item, scope));
  if (
    isRecord(value) &&
    typeof value.module === "string" &&
    Object.keys(value).length === 1
  ) {
    return modules[value.module]?.();
  }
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
  if (isRecord(value) && typeof value.icon === "string") {
    return iconNode(
      h,
      value.icon,
      value.props as Record<string, unknown> | undefined,
    );
  }
  if (isRecord(value) && typeof value.component === "string")
    return renderNode(h, value as FixtureNode, scope);
  return value;
};

/**
 * `scope` with `extra` on top. Inherits instead of spreading, so a Proxy scope
 * (the oracle's intrinsic elements) still resolves below a compound.
 */
const extend = (scope: Scope, extra: Scope): Scope =>
  Object.assign(Object.create(scope) as Scope, extra);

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
  if ("icon" in node)
    return iconNode(
      h,
      node.icon,
      node.props as Record<string, unknown> | undefined,
    );
  const {
    component,
    props: given = {},
    children: own,
  } = node as Exclude<FixtureNode, string | number | { icon: string }>;
  // Base UI renders a part's children inside its `render` element
  // (`<Popover.Trigger render={<Button />}>Open</Popover.Trigger>`).
  const target = given.render;
  // TableOfContents.Item instead clones `render` with its own children,
  // wrapped in a <span>, as React's `cloneElement(render, …)` does, and
  // Collapsible.Trigger takes only the element's attributes and classes.
  const moves =
    own !== undefined &&
    component !== "TableOfContents.Item" &&
    component !== "Collapsible.Trigger" &&
    isRecord(target) &&
    typeof target.component === "string" &&
    target.children === undefined;
  const props = moves
    ? { ...given, render: { ...target, children: own } }
    : given;
  const children = moves ? undefined : own;
  const scoped = scope[component];
  const raw = scoped && "raw" in scoped ? (scoped.raw ?? []) : [];
  const resolved: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props))
    resolved[key] = raw.includes(key) ? value : toProp(h, value, scope);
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
      // Keep the caller's renderers available below the compound's own parts.
      (h2, inner, partScope) =>
        renderChildren(h2, inner, extend(scope, partScope)),
    );
  }
  // A lowercase `component` is an HTML element, such as a demo's `main`.
  if (/^[a-z]/.test(component)) {
    const { className, ...attrs } = resolved;
    return (h as any)[component]
      .attrs({ ...attrs, class: className })
      .children(renderNode(h, children, scope));
  }
  const renderer = scope[component] ?? renderers[component];
  if (!renderer) throw new Error(`kumo-effect: ${component} isn't ported yet`);
  if ("lazy" in renderer)
    return renderer.lazy(h, resolved, (extra) =>
      renderNode(h, children, extra ? extend(scope, extra) : scope),
    );
  if (children !== undefined)
    resolved.children = renderNode(h, children, scope);
  return renderer(h, resolved);
};

/** Renders one oracle fixture. Throws when its component isn't ported. */
export const renderFixture = <M>(
  h: Html.H<M>,
  fixture: Fixture,
  scope: Scope = {},
): View.Input<M, never> =>
  renderNode(
    h,
    {
      component: fixture.component,
      ...(fixture.props ? { props: fixture.props } : {}),
      ...(fixture.children !== undefined ? { children: fixture.children } : {}),
    },
    scope,
  );
