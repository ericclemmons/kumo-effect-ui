// Port of kumo-docs-astro/src/components/demos/CheckboxDemo.tsx.
// The React demos keep the value in useState; these use the uncontrolled mode
// (defaultChecked / defaultValue), which looks and behaves the same.
import { Checkbox } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const CheckboxBasicDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "Accept terms and conditions" });

export const CheckboxDefaultDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "Enable notifications" });

export const CheckboxCheckedDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "I agree", defaultChecked: true });

export const CheckboxIndeterminateDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "Select all", indeterminate: true });

export const CheckboxLabelFirstDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "Remember me", controlFirst: false });

export const CheckboxDisabledDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "Disabled option", disabled: true });

export const CheckboxErrorDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "Invalid option", variant: "error" });

const notificationItems = <M>(h: Html.H<M>) => [
  Checkbox.Item(h, { value: "email", label: "Email notifications" }),
  Checkbox.Item(h, { value: "sms", label: "SMS notifications" }),
  Checkbox.Item(h, { value: "push", label: "Push notifications" }),
];

export const CheckboxGroupDemo = <M>(h: Html.H<M>) =>
  Checkbox.Group(h, {
    key: "checkbox-group",
    legend: "Email preferences",
    description: "Choose how you'd like to receive updates",
    defaultValue: ["email"],
    children: notificationItems(h),
  });

/** Shows Checkbox.Legend with sr-only to visually hide the legend while keeping it accessible, useful when a parent Field already provides a visible label */
export const CheckboxLegendSrOnlyDemo = <M>(h: Html.H<M>) =>
  Checkbox.Group(h, {
    key: "checkbox-legend-sr-only",
    defaultValue: ["email"],
    children: [
      Checkbox.Legend(h, {
        className: "sr-only",
        children: "Notification preferences",
      }),
      ...notificationItems(h),
    ],
  });

/** Shows Checkbox.Legend with custom styling for full control over legend presentation */
export const CheckboxLegendCustomDemo = <M>(h: Html.H<M>) =>
  Checkbox.Group(h, {
    key: "checkbox-legend-custom",
    defaultValue: ["email"],
    children: [
      Checkbox.Legend(h, {
        className: "text-sm font-normal text-kumo-subtle",
        children: "Notification preferences",
      }),
      ...notificationItems(h),
    ],
  });

export const CheckboxGroupErrorDemo = <M>(h: Html.H<M>) =>
  Checkbox.Group(h, {
    legend: "Required preferences",
    error: "Please select at least one notification method",
    value: [],
    children: [
      Checkbox.Item(h, { value: "email", label: "Email", variant: "error" }),
      Checkbox.Item(h, { value: "sms", label: "SMS", variant: "error" }),
    ],
  });

const productItems = <M>(h: Html.H<M>) => [
  Checkbox.Item(h, {
    value: "gateway",
    label: "Web traffic",
    description: "Uploads and downloads through Gateway HTTP policies.",
  }),
  Checkbox.Item(h, {
    value: "ai",
    label: "AI prompts",
    description: "Prompts sent to AI apps, and the responses they return.",
  }),
  Checkbox.Item(h, {
    value: "casb",
    label: "SaaS and cloud storage",
    description: "Files stored in connected apps and cloud accounts.",
  }),
  Checkbox.Item(h, {
    value: "email",
    label: "Outbound email",
    description: "Email leaving your organization.",
  }),
];

export const CheckboxCardDemo = <M>(h: Html.H<M>) =>
  Checkbox.Group(h, {
    key: "checkbox-card",
    legend: "Where should this profile scan?",
    appearance: "card",
    defaultValue: ["gateway"],
    children: productItems(h),
  });

export const CheckboxCardHorizontalDemo = <M>(h: Html.H<M>) =>
  Checkbox.Group(h, {
    key: "checkbox-card-horizontal",
    legend: "Where should this profile scan?",
    appearance: "card",
    orientation: "horizontal",
    defaultValue: ["gateway"],
    children: productItems(h),
  });
