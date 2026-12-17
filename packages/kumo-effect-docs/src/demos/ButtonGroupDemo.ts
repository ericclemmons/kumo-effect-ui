import { Button, ButtonGroup, Icon } from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

/**
 * Split button: a primary action joined with a dropdown trigger for related
 * secondary actions. The caret button uses `shape="square"` and an
 * `aria-label`.
 */
export const ButtonGroupSplitDemo = <M>(h: Html.H<M>) =>
  ButtonGroup(h, {
    "aria-label": "Deploy",
    children: [
      Button(h, { variant: "primary", children: "Deploy" }),
      // TODO(dropdown-menu): DropdownMenu.Trigger render={this Button}, with items
      // "Deploy to staging", "Deploy and tail logs", "Schedule deploy…".
      Button(h, {
        variant: "primary",
        shape: "square",
        "aria-label": "More deploy options",
        children: Icon(h, CaretDownIcon),
      }),
    ],
  });

/**
 * Split buttons work with any button variant — here the secondary style for a
 * lower-emphasis action.
 */
export const ButtonGroupSecondaryDemo = <M>(h: Html.H<M>) =>
  ButtonGroup(h, {
    "aria-label": "Save",
    children: [
      Button(h, { variant: "secondary", children: "Save" }),
      // TODO(dropdown-menu): DropdownMenu.Trigger render={this Button}, with items
      // "Save as draft", "Save and publish", "Save a copy…".
      Button(h, {
        variant: "secondary",
        shape: "square",
        "aria-label": "More save options",
        children: Icon(h, CaretDownIcon),
      }),
    ],
  });

/**
 * Match the `size` on both buttons to keep the split button aligned.
 */
export const ButtonGroupSizesDemo = <M>(h: Html.H<M>) => {
  const sizes = ["sm", "base", "lg"] as const;
  return h.div.class("flex flex-wrap items-center gap-4").children(
    ...sizes.map((size) =>
      ButtonGroup(h, {
        "aria-label": "Deploy",
        children: [
          Button(h, { size, variant: "primary", children: "Deploy" }),
          // TODO(dropdown-menu): DropdownMenu.Trigger render={this Button}, with items
          // "Deploy to staging", "Schedule deploy…".
          Button(h, {
            size,
            variant: "primary",
            shape: "square",
            "aria-label": "More deploy options",
            children: Icon(h, CaretDownIcon),
          }),
        ],
      }),
    ),
  );
};

/**
 * Disable both buttons when the whole split button is unavailable. The seam
 * between disabled buttons stays a single hairline, in the same position as
 * the enabled seam.
 */
export const ButtonGroupDisabledDemo = <M>(h: Html.H<M>) => {
  const variants = ["primary", "secondary", "destructive"] as const;
  return h.div.class("flex flex-wrap items-center gap-4").children(
    ...variants.map((variant) =>
      ButtonGroup(h, {
        "aria-label": "Deploy",
        children: [
          Button(h, { variant, disabled: true, children: "Deploy" }),
          // TODO(dropdown-menu): DropdownMenu.Trigger render={this Button}, with item "Deploy to staging".
          Button(h, {
            variant,
            shape: "square",
            "aria-label": "More deploy options",
            disabled: true,
            children: Icon(h, CaretDownIcon),
          }),
        ],
      }),
    ),
    ButtonGroup(h, {
      "aria-label": "Deploy",
      children: [
        Button(h, { variant: "primary", children: "Deploy" }),
        // TODO(dropdown-menu): DropdownMenu.Trigger render={this Button}, with item "Deploy to staging".
        Button(h, {
          variant: "primary",
          shape: "square",
          "aria-label": "More deploy options",
          disabled: true,
          children: Icon(h, CaretDownIcon),
        }),
      ],
    }),
  );
};
