import { Button, Icon, Tooltip, TooltipProvider } from "@kumo-effect/kumo";
import { InfoIcon, PlusIcon, TranslateIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";
import { untitled } from "../lib/untitled.ts";

export const TooltipHeroDemo = <M>(h: Html.H<M>) =>
  TooltipProvider(h, {
    view: () =>
      Tooltip(h, {
        content: "Add new item",
        render: untitled(
          Button(h, {
            shape: "square",
            icon: PlusIcon,
            "aria-label": "Add new item",
          }),
        ),
      }),
  });

export const TooltipBasicDemo = <M>(h: Html.H<M>) =>
  TooltipProvider(h, {
    view: () =>
      Tooltip(h, {
        content: "Add",
        render: untitled(
          Button(h, { shape: "square", icon: PlusIcon, "aria-label": "Add" }),
        ),
      }),
  });

export const TooltipMultipleDemo = <M>(h: Html.H<M>) =>
  TooltipProvider(h, {
    view: () =>
      h.div.class("flex gap-2").children(
        Tooltip(h, {
          key: "add",
          content: "Add",
          render: untitled(
            Button(h, { shape: "square", icon: PlusIcon, "aria-label": "Add" }),
          ),
        }),
        Tooltip(h, {
          key: "language",
          content: "Change language",
          render: untitled(
            Button(h, {
              shape: "square",
              icon: TranslateIcon,
              "aria-label": "Change language",
            }),
          ),
        }),
      ),
  });

/**
 * Without `render`, Tooltip wraps children in an internal button element.
 * Defensive styles are applied by default, but you can fully customize
 * the trigger by passing className - your styles override the defaults.
 */
export const TooltipCustomTriggerDemo = <M>(h: Html.H<M>) =>
  TooltipProvider(h, {
    view: () =>
      Tooltip(h, {
        content: "Click to learn more",
        className:
          "inline-flex items-center gap-1.5 rounded-full bg-kumo-brand px-3 py-1.5 text-sm font-medium text-white shadow-md transition-transform hover:scale-105 active:scale-95",
        children: [
          Icon(h, InfoIcon, { className: "size-4" }),
          h.span.children("Help"),
        ],
      }),
  });

const longContent =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco.";

const secondaryTooltip = <M>(
  h: Html.H<M>,
  label: string,
  props: {
    readonly side?: "bottom" | undefined;
    readonly content: string;
    readonly delay?: number | undefined;
    readonly closeDelay?: number | undefined;
  },
) =>
  Tooltip(h, {
    key: label,
    ...props,
    render: untitled(Button(h, { variant: "secondary", children: label })),
  });

/**
 * Demonstrates that long tooltip content respects available viewport space.
 * Tooltips near the edge of the viewport constrain their width to
 * `--available-width` so they don't overflow.
 */
export const TooltipOverflowDemo = <M>(h: Html.H<M>) =>
  TooltipProvider(h, {
    view: () =>
      h.div.class("flex w-full justify-between").children(
        ...["Near left edge", "Centered", "Near right edge"].map((label) =>
          secondaryTooltip(h, label, {
            content: longContent,
            side: "bottom",
          }),
        ),
      ),
  });

export const TooltipDelayDemo = <M>(h: Html.H<M>) =>
  TooltipProvider(h, {
    view: () =>
      h.div.class("flex gap-4").children(
        secondaryTooltip(h, "1s open delay", {
          content: "Opens after 1 second",
          delay: 1000,
        }),
        secondaryTooltip(h, "500ms close delay", {
          content: "Stays open 500ms after leaving",
          closeDelay: 500,
        }),
        secondaryTooltip(h, "Instant + 1s close", {
          content: "Instant open, stays 1s",
          delay: 0,
          closeDelay: 1000,
        }),
      ),
  });
