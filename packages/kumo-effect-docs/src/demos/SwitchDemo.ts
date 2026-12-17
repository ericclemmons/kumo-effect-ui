// Port of kumo-docs-astro/src/components/demos/SwitchDemo.tsx.
// The React demos that keep `checked` in useState use the uncontrolled mode
// here, which looks and behaves the same. The ones with a no-op
// onCheckedChange pass `checked` alone.
import { Switch } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const SwitchBasicDemo = <M>(h: Html.H<M>) =>
  Switch(h, { label: "Switch" });

export const SwitchOffDemo = <M>(h: Html.H<M>) =>
  Switch(h, { label: "Switch", checked: false });

export const SwitchOnDemo = <M>(h: Html.H<M>) =>
  Switch(h, { label: "Switch", checked: true });

export const SwitchDisabledDemo = <M>(h: Html.H<M>) =>
  Switch(h, { label: "Disabled", checked: false, disabled: true });

/** Neutral variant - monochrome switch for subtle, less prominent toggles */
export const SwitchNeutralDemo = <M>(h: Html.H<M>) =>
  Switch(h, { label: "Neutral switch", variant: "neutral" });

/** Neutral variant in different states */
export const SwitchNeutralStatesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    Switch(h, { label: "Neutral off", variant: "neutral", checked: false }),
    Switch(h, { label: "Neutral on", variant: "neutral", checked: true }),
    Switch(h, {
      label: "Neutral disabled",
      variant: "neutral",
      checked: false,
      disabled: true,
    }),
  );

/** All variants comparison — 2×2 grid showing off/on for default and neutral */
export const SwitchVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("grid grid-cols-2 gap-x-8 gap-y-4")
    .children(
      Switch(h, { label: "Default off", checked: false }),
      Switch(h, { label: "Default on", checked: true }),
      Switch(h, { label: "Neutral off", variant: "neutral", checked: false }),
      Switch(h, { label: "Neutral on", variant: "neutral", checked: true }),
    );

/** Switch with a custom id prop — clicking the label should still toggle the switch. */
export const SwitchCustomIdDemo = <M>(h: Html.H<M>) =>
  Switch(h, { id: "my-custom-switch", label: "Custom ID" });

const notificationItems = <M>(h: Html.H<M>, keyPrefix: string) => [
  Switch.Item(h, { key: `${keyPrefix}-email`, label: "Email notifications" }),
  Switch.Item(h, { key: `${keyPrefix}-sms`, label: "SMS notifications" }),
  Switch.Item(h, { key: `${keyPrefix}-push`, label: "Push notifications" }),
];

/** Shows a Switch.Group with a legend for grouping related switches */
export const SwitchGroupDemo = <M>(h: Html.H<M>) =>
  Switch.Group(h, {
    legend: "Notification settings",
    children: notificationItems(h, "switch-group"),
  });

/** Shows Switch.Legend with sr-only to visually hide the legend while keeping it accessible, useful when a parent Field already provides a visible label */
export const SwitchLegendSrOnlyDemo = <M>(h: Html.H<M>) =>
  Switch.Group(h, {
    children: [
      Switch.Legend(h, {
        className: "sr-only",
        children: "Notification settings",
      }),
      ...notificationItems(h, "switch-legend-sr-only"),
    ],
  });

/** Shows Switch.Legend with custom styling for full control over legend presentation */
export const SwitchLegendCustomDemo = <M>(h: Html.H<M>) =>
  Switch.Group(h, {
    children: [
      Switch.Legend(h, {
        className: "text-sm font-normal text-kumo-subtle",
        children: "Notification settings",
      }),
      ...notificationItems(h, "switch-legend-custom"),
    ],
  });

/** All sizes comparison */
export const SwitchSizesDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col gap-4")
    .children(
      Switch(h, { label: "Small", size: "sm", checked: true }),
      Switch(h, { label: "Base (default)", size: "base", checked: true }),
      Switch(h, { label: "Large", size: "lg", checked: true }),
    );
