import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export interface CalloutProps<M, C extends View.Children<M>> {
  /** Accepted for parity with `Callout.astro`, which ignores it too. */
  readonly type?: "info" | "warning" | "error" | undefined;
  readonly children: C;
}

/** Port of `Callout.astro`. */
export const Callout = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  { children }: CalloutProps<M, C>,
) =>
  h.div
    .class("my-6 border-l-2 border-kumo-recessed pl-4 text-kumo-subtle")
    .children(children);
