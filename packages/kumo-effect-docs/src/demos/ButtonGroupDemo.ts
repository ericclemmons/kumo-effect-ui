import { Button, ButtonGroup, DropdownMenu, Icon } from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";
import { untitled } from "../lib/untitled.ts";

type ButtonProps = Parameters<typeof Button>[1];

// The caret half of a split button: a square Button that opens a menu.
const splitMenu = <M>(
  h: Html.H<M>,
  key: string,
  button: Omit<ButtonProps, "children">,
  items: ReadonlyArray<string>,
) =>
  DropdownMenu.Root(h, {
    key,
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: untitled(
          Button(h, {
            ...button,
            shape: "square",
            children: Icon(h, CaretDownIcon),
          } as ButtonProps),
        ),
      }),
      DropdownMenu.Content(h, menu, {
        children: items.map((item) =>
          DropdownMenu.Item(h, menu, { children: item }),
        ),
      }),
    ],
  });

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
      splitMenu(
        h,
        "deploy",
        { variant: "primary", "aria-label": "More deploy options" },
        ["Deploy to staging", "Deploy and tail logs", "Schedule deploy…"],
      ),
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
      splitMenu(
        h,
        "save",
        { variant: "secondary", "aria-label": "More save options" },
        ["Save as draft", "Save and publish", "Save a copy…"],
      ),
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
          splitMenu(
            h,
            `deploy-${size}`,
            { size, variant: "primary", "aria-label": "More deploy options" },
            ["Deploy to staging", "Schedule deploy…"],
          ),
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
          splitMenu(
            h,
            `deploy-${variant}`,
            { variant, "aria-label": "More deploy options", disabled: true },
            ["Deploy to staging"],
          ),
        ],
      }),
    ),
    ButtonGroup(h, {
      "aria-label": "Deploy",
      children: [
        Button(h, { variant: "primary", children: "Deploy" }),
        splitMenu(
          h,
          "deploy",
          {
            variant: "primary",
            "aria-label": "More deploy options",
            disabled: true,
          },
          ["Deploy to staging"],
        ),
      ],
    }),
  );
};
