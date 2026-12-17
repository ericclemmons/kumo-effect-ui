// Port of kumo-docs-astro/src/components/demos/RadioDemo.tsx.
// The React demos keep the value in useState; these use the uncontrolled mode
// (defaultValue), which looks and behaves the same. Each group has a key so
// groups on one page don't share state.
import { Badge, Radio } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

const durationItems = <M>(h: Html.H<M>) => [
  Radio.Item(h, { label: "1h", value: "1" }),
  Radio.Item(h, { label: "12h", value: "12" }),
  Radio.Item(h, { label: "24h", value: "24" }),
];

/** Shows a basic controlled radio group */
export const RadioBasicDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-basic",
    legend: "Notification preference",
    defaultValue: "email",
    children: [
      Radio.Item(h, { label: "Email", value: "email" }),
      Radio.Item(h, { label: "SMS", value: "sms" }),
      Radio.Item(h, { label: "Push notification", value: "push" }),
    ],
  });

/** Shows the default vertical radio group layout */
export const RadioDefaultDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-default",
    legend: "Account type",
    defaultValue: "personal",
    children: [
      Radio.Item(h, { label: "Personal", value: "personal" }),
      Radio.Item(h, { label: "Business", value: "business" }),
      Radio.Item(h, { label: "Enterprise", value: "enterprise" }),
    ],
  });

/** Shows a horizontal radio group layout */
export const RadioHorizontalDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-horizontal",
    legend: "Size",
    orientation: "horizontal",
    defaultValue: "md",
    children: [
      Radio.Item(h, { label: "Small", value: "sm" }),
      Radio.Item(h, { label: "Medium", value: "md" }),
      Radio.Item(h, { label: "Large", value: "lg" }),
    ],
  });

export const RadioSegmentedDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-segmented",
    appearance: "segmented",
    legend: "Duration preset",
    defaultValue: "1",
    children: durationItems(h),
  });

export const RadioAppearanceComparisonDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap gap-8").children(
    Radio.Group(h, {
      key: "radio-appearance-default",
      legend: "Default appearance",
      orientation: "horizontal",
      defaultValue: "1",
      children: durationItems(h),
    }),
    Radio.Group(h, {
      key: "radio-appearance-segmented",
      appearance: "segmented",
      legend: "Segmented appearance",
      defaultValue: "1",
      children: durationItems(h),
    }),
  );

export const RadioSegmentedDisabledDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap gap-8").children(
    Radio.Group(h, {
      key: "radio-segmented-disabled-group",
      appearance: "segmented",
      legend: "Disabled group",
      defaultValue: "12",
      disabled: true,
      children: durationItems(h),
    }),
    Radio.Group(h, {
      key: "radio-segmented-disabled-item",
      appearance: "segmented",
      legend: "Disabled item",
      defaultValue: "1",
      children: [
        Radio.Item(h, { label: "1h", value: "1" }),
        Radio.Item(h, { label: "12h", value: "12", disabled: true }),
        Radio.Item(h, { label: "24h", value: "24" }),
      ],
    }),
  );

export const RadioSegmentedLegendDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-segmented-legend",
    appearance: "segmented",
    defaultValue: "automatic",
    children: [
      Radio.Legend(h, {
        className: "text-sm font-normal text-kumo-subtle",
        children: "Configuration mode",
      }),
      Radio.Item(h, { label: "Automatic", value: "automatic" }),
      Radio.Item(h, { label: "Manual", value: "manual" }),
    ],
  });

export const RadioSegmentedLongLabelsDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-48 max-w-full").children(
    Radio.Group(h, {
      key: "radio-segmented-long-labels",
      appearance: "segmented",
      legend: "Processing preference",
      defaultValue: "automatic",
      children: [
        Radio.Item(h, { label: "Automatic processing", value: "automatic" }),
        Radio.Item(h, { label: "Manual configuration", value: "manual" }),
      ],
    }),
  );

/** Shows a radio group with helper description text */
export const RadioDescriptionDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-description",
    legend: "Shipping method",
    description: "Choose how you'd like to receive your order",
    defaultValue: "standard",
    children: [
      Radio.Item(h, { label: "Standard (5-7 days)", value: "standard" }),
      Radio.Item(h, { label: "Express (2-3 days)", value: "express" }),
      Radio.Item(h, { label: "Overnight", value: "overnight" }),
    ],
  });

/** Shows error state for both default and card radio groups */
export const RadioErrorDemo = <M>(h: Html.H<M>) =>
  h.div.class("grid grid-cols-2 gap-6").children(
    Radio.Group(h, {
      key: "radio-error-default",
      legend: "Payment method",
      error: "Please select a payment method to continue",
      children: [
        Radio.Item(h, {
          label: "Credit Card",
          value: "card",
          variant: "error",
        }),
        Radio.Item(h, { label: "PayPal", value: "paypal", variant: "error" }),
      ],
    }),
    Radio.Group(h, {
      key: "radio-error-card",
      legend: "Payment method",
      appearance: "card",
      error: "Please select a payment method to continue",
      children: [
        Radio.Item(h, {
          label: "Credit Card",
          description: "Pay with Visa, Mastercard, American Express, or Elo.",
          value: "card",
          variant: "error",
        }),
        Radio.Item(h, {
          label: "PayPal",
          description: "Pay with your PayPal account.",
          value: "paypal",
          variant: "error",
        }),
      ],
    }),
  );

/** Shows disabled state for both default and card radio groups */
export const RadioDisabledDemo = <M>(h: Html.H<M>) =>
  h.div.class("grid grid-cols-2 gap-6").children(
    Radio.Group(h, {
      key: "radio-disabled-group",
      legend: "Disabled group",
      disabled: true,
      defaultValue: "a",
      children: [
        Radio.Item(h, { label: "Option A", value: "a" }),
        Radio.Item(h, { label: "Option B", value: "b" }),
      ],
    }),
    Radio.Group(h, {
      key: "radio-disabled-item",
      legend: "Individual disabled",
      defaultValue: "available",
      children: [
        Radio.Item(h, { label: "Available", value: "available" }),
        Radio.Item(h, {
          label: "Unavailable",
          value: "unavailable",
          disabled: true,
        }),
      ],
    }),
    Radio.Group(h, {
      key: "radio-disabled-card-group",
      legend: "Disabled card group",
      appearance: "card",
      disabled: true,
      defaultValue: "a",
      children: [
        Radio.Item(h, {
          label: "Option A",
          description: "This option is disabled.",
          value: "a",
        }),
        Radio.Item(h, {
          label: "Option B",
          description: "This option is disabled.",
          value: "b",
        }),
      ],
    }),
    Radio.Group(h, {
      key: "radio-disabled-card-item",
      legend: "Individual disabled card",
      appearance: "card",
      defaultValue: "available",
      children: [
        Radio.Item(h, {
          label: "Available",
          description: "This option can be selected.",
          value: "available",
        }),
        Radio.Item(h, {
          label: "Unavailable",
          description: "This option is not available.",
          value: "unavailable",
          disabled: true,
        }),
      ],
    }),
  );

/** Shows radio group with labels positioned before the radio control */
export const RadioControlPositionDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-control-position",
    legend: "Preferences",
    controlPosition: "end",
    defaultValue: "a",
    children: [
      Radio.Item(h, { label: "Label before radio", value: "a" }),
      Radio.Item(h, { label: "Another option", value: "b" }),
    ],
  });

const planItems = <M>(h: Html.H<M>) => [
  Radio.Item(h, {
    label: "Free",
    description:
      "For personal or hobby projects that aren't business-critical.",
    value: "free",
  }),
  Radio.Item(h, {
    label: "Pro",
    description: "For professional websites that aren't business-critical.",
    value: "pro",
  }),
  Radio.Item(h, {
    label: "Business",
    description: "For small businesses operating online.",
    value: "business",
  }),
  Radio.Item(h, {
    label: "Contract",
    description:
      "For mission-critical applications that are core to your business.",
    value: "contract",
  }),
];

/** Shows radio card appearance with Cloudflare plan options */
export const RadioCardDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-card",
    legend: "Choose a plan",
    appearance: "card",
    defaultValue: "free",
    children: planItems(h),
  });

/** Shows Radio.Legend with sr-only to visually hide the legend while keeping it accessible, useful when a parent Field already provides a visible label */
export const RadioLegendSrOnlyDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-legend-sr-only",
    defaultValue: "all",
    children: [
      Radio.Legend(h, { className: "sr-only", children: "Paths" }),
      Radio.Item(h, { label: "Allow all paths", value: "all" }),
      Radio.Item(h, { label: "Restrict to specific paths", value: "specific" }),
    ],
  });

/** Shows Radio.Legend with custom styling for full control over legend presentation */
export const RadioLegendCustomDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-legend-custom",
    defaultValue: "email",
    children: [
      Radio.Legend(h, {
        className: "text-sm font-normal text-kumo-subtle",
        children: "Notification preference",
      }),
      Radio.Item(h, { label: "Email", value: "email" }),
      Radio.Item(h, { label: "SMS", value: "sms" }),
      Radio.Item(h, { label: "Push notification", value: "push" }),
    ],
  });

/** Shows radio card appearance with the control positioned on the left via controlPosition="start" */
export const RadioCardControlStartDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-card-control-start",
    legend: "Choose a plan",
    appearance: "card",
    controlPosition: "start",
    defaultValue: "free",
    children: planItems(h).slice(0, 2),
  });

/**
 * Shows Radio.Group with typed values: a numeric union and a TypeScript enum.
 * The port's Radio values are strings, so the numbers and enum members are
 * written as their string values.
 */
export const RadioTypedValueDemo = <M>(h: Html.H<M>) =>
  h.div.class("grid grid-cols-2 gap-6").children(
    Radio.Group(h, {
      key: "radio-typed-page-size",
      legend: "Items per page",
      defaultValue: "10",
      children: [
        Radio.Item(h, { label: "10", value: "10" }),
        Radio.Item(h, { label: "25", value: "25" }),
        Radio.Item(h, { label: "50", value: "50" }),
      ],
    }),
    Radio.Group(h, {
      key: "radio-typed-theme",
      legend: "Theme",
      defaultValue: "system",
      children: [
        Radio.Item(h, { label: "Light", value: "light" }),
        Radio.Item(h, { label: "Dark", value: "dark" }),
        Radio.Item(h, { label: "System", value: "system" }),
      ],
    }),
  );

export const RadioRichLabelDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-rich-label",
    legend: "Choose a plan",
    appearance: "card",
    defaultValue: "pro",
    children: [
      Radio.Item(h, {
        label: h.span
          .class("flex items-center gap-2")
          .children("Free", Badge(h, { variant: "neutral", children: "$0" })),
        description: "For personal or hobby projects.",
        value: "free",
      }),
      Radio.Item(h, {
        label: h.span
          .class("flex items-center gap-2")
          .children(
            "Pro",
            Badge(h, { variant: "primary", children: "Popular" }),
          ),
        description: "For professional websites.",
        value: "pro",
      }),
    ],
  });

/** Shows radio card appearance in horizontal layout */
export const RadioCardHorizontalDemo = <M>(h: Html.H<M>) =>
  Radio.Group(h, {
    key: "radio-card-horizontal",
    legend: "Choose a plan",
    appearance: "card",
    orientation: "horizontal",
    defaultValue: "free",
    children: planItems(h),
  });
