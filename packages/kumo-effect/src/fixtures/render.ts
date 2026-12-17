import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import {
  Button,
  LinkButton,
  RefreshButton,
} from "../components/button/button.ts";
import { Checkbox } from "../components/checkbox/checkbox.ts";
import { DatePicker } from "../components/date-picker/date-picker.ts";
import { DateRangePicker } from "../components/date-range-picker/date-range-picker.ts";
import { Field } from "../components/field/field.ts";
import { InputGroup } from "../components/input-group/input-group.ts";
import { InputArea } from "../components/input/input-area.ts";
import { Input } from "../components/input/input.ts";
import { Label } from "../components/label/label.ts";
import { Loader } from "../components/loader/loader.ts";
import { Radio } from "../components/radio/radio.ts";
import { SensitiveInput } from "../components/sensitive-input/sensitive-input.ts";
import { Slider } from "../components/slider/slider.ts";
import { Switch } from "../components/switch/switch.ts";
import { TagInput } from "../components/tag-input/tag-input.ts";
import { Icon, type IconData } from "../icons/icon.ts";
import * as Icons from "../icons/phosphor/index.ts";
import type { Fixture, FixtureNode } from "./types.ts";

export type { Fixture, FixtureNode, FixtureStep } from "./types.ts";

type Renderer = <M>(h: Html.H<M>, props: Record<string, unknown>) => unknown;

/**
 * Every component the port renders, by its `@cloudflare/kumo` export name.
 * Add a component here when it is ported; the oracle fails a fixture whose
 * component is missing.
 */
const renderers: Record<string, Renderer> = {
  Button: (h, props) => Button(h, props as never),
  Checkbox: (h, props) => Checkbox(h, props as never),
  "Checkbox.Group": (h, props) => Checkbox.Group(h, props as never),
  "Checkbox.Item": (h, props) => Checkbox.Item(h, props as never),
  "Checkbox.Legend": (h, props) => Checkbox.Legend(h, props as never),
  DatePicker: (h, props) => DatePicker(h, props as never),
  DateRangePicker: (h, props) => DateRangePicker(h, props as never),
  Field: (h, props) => Field(h, props as never),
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
  LinkButton: (h, props) => LinkButton(h, props as never),
  RefreshButton: (h, props) => RefreshButton(h, props as never),
  Loader: (h, props) => Loader(h, props as never),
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
};

export const isRendered = (component: string): boolean =>
  component in renderers;

const iconData = (name: string): IconData | undefined => {
  const icons = Icons as Record<string, IconData>;
  return icons[name.endsWith("Icon") ? name : `${name}Icon`];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toProp = <M>(h: Html.H<M>, value: unknown): unknown => {
  if (
    isRecord(value) &&
    typeof value.icon === "string" &&
    Object.keys(value).length === 1
  ) {
    return iconData(value.icon);
  }
  if (isRecord(value) && typeof value.component === "string")
    return renderNode(h, value as FixtureNode);
  return value;
};

const renderNode = <M>(
  h: Html.H<M>,
  node: FixtureNode | ReadonlyArray<FixtureNode> | undefined,
): any => {
  if (node === undefined) return undefined;
  if (Array.isArray(node)) return node.map((child) => renderNode(h, child));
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
  const renderer = renderers[component];
  if (!renderer) throw new Error(`kumo-effect: ${component} isn't ported yet`);
  const resolved: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props))
    resolved[key] = toProp(h, value);
  if (children !== undefined) resolved.children = renderNode(h, children);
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
