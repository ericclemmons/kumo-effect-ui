import type { Html } from "effect/ui/html";

/**
 * Applies what Kumo's `<Tooltip render={…}>` adds to its trigger element:
 * Base UI's trigger attributes and the `cursor-default` class.
 *
 * TODO(overlays): this is the static half only. The overlays port replaces it
 * with the real Tooltip (hover/focus delay, portal, positioning, popup).
 */
export const tooltipTrigger = <
  B extends {
    attr(name: string, value: string | undefined): B;
    class(...tokens: ReadonlyArray<string>): B;
  },
>(
  h: Html.H<any>,
  element: B,
  _content: string | number,
): B =>
  element
    .class("cursor-default")
    .attr("id", h.id("tooltip-trigger"))
    .attr("data-base-ui-tooltip-trigger", "");
