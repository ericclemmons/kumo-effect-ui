import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";

/**
 * ButtonGroup has no visual variants — it's a horizontal layout wrapper. The
 * required exports are kept for the Kumo variant standard.
 */
export const KUMO_BUTTON_GROUP_VARIANTS = {} as const;

export const KUMO_BUTTON_GROUP_DEFAULT_VARIANTS = {} as const;

/** Base classes shared by every ButtonGroup. */
export const KUMO_BUTTON_GROUP_STYLING = {
  baseClasses: cn(
    // `isolate` keeps child z-index changes contained; `w-max` shrinks the
    // group to its content so it doesn't stretch across its container.
    "relative isolate inline-flex w-max flex-row",
    // Give every child a stacking context so keyboard-focused controls can
    // lift above the adjacent seam, including tooltip-wrapped buttons.
    "[&>*]:relative [&>*:focus-visible]:z-10 [&>*:has(:focus-visible)]:z-10",
    // Each kumo Button carries its own `shadow-xs`. Inside a group those
    // shadows overlap at the seams and make the middle button look elevated /
    // boxed. Drop the per-button shadows so the group reads as one flat,
    // uniform control (the shared rings provide all the definition needed).
    "[&>*>:is(button,a)]:shadow-none [&>:is(button,a)]:shadow-none",
    // Join controls by child position rather than element type so mixed Button
    // and LinkButton groups retain the correct outer corners. The one-level
    // descendant selectors support Button's tooltip wrapper.
    "[&>*:not(:first-child):is(button,a)]:rounded-s-none",
    "[&>*:is(button,a):has(~_:is(button,a))]:rounded-e-none",
    "[&>*:not(:first-child)>:is(button,a)]:rounded-s-none",
    "[&>*:not(:last-child)>:is(button,a)]:rounded-e-none",
    // Disabled buttons are translucent (opacity-50), so the overlapping rings
    // stack at the seam and read darker than the outer edge, like an active
    // divider. Clip the overlapped pixel (and end-side ring) of the button
    // before a disabled one, so the seam is drawn once by the disabled
    // button's own start ring — the same position as the enabled seam.
    // Keep focus rings intact. `clip-path` is physical, so RTL clips the
    // left side instead (the overlap from `-ms-px` flips in RTL).
    "[&>:is(button,a):has(+button:disabled,+*>button:disabled):not(:focus-visible)]:[clip-path:inset(-1px_1px_-1px_-1px)]",
    "[&>*:has(+button:disabled,+*>button:disabled)>:is(button,a):not(:focus-visible)]:[clip-path:inset(-1px_1px_-1px_-1px)]",
    "rtl:[&>:is(button,a):has(+button:disabled,+*>button:disabled):not(:focus-visible)]:[clip-path:inset(-1px_-1px_-1px_1px)]",
    "rtl:[&>*:has(+button:disabled,+*>button:disabled)>:is(button,a):not(:focus-visible)]:[clip-path:inset(-1px_-1px_-1px_1px)]",
  ),
} as const;

export interface ButtonGroupProps<M> extends CommonProps {
  /** The tightly-coupled controls to join, typically a split button. */
  readonly children?: Children<M> | undefined;
}

/**
 * Joins a small set of tightly-coupled buttons into a single control, most
 * commonly a split button. Renders `role="group"`; pair it with an `aria-label`.
 */
export const ButtonGroup = <M>(
  h: Html.H<M>,
  props: ButtonGroupProps<M> = {},
) => {
  const el = h.div
    .attrs({
      ...passThrough(props),
      role: "group",
      "data-kumo-component": "ButtonGroup",
    })
    .class(cn(KUMO_BUTTON_GROUP_STYLING.baseClasses, props.className));
  return (props.style ? el.style(props.style) : el).children(
    props.children ?? null,
  );
};
