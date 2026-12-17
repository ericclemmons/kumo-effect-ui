import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { SkeletonLine } from "../skeleton-line/skeleton-line.ts";

/** Content props shared by both legend item variants when data is present */
interface LegendItemContentProps<M> {
  /** Series name shown as a label */
  readonly name: string;
  /** Hex color string for the series indicator dot */
  readonly color: string;
  /** Formatted value string to display */
  readonly value: string;
  /** Optional unit label shown after the value (e.g. `"ms"`, `"%"`) */
  readonly unit?: string | undefined;
  /** When `true`, renders the item at 50% opacity to indicate a deselected state */
  readonly inactive?: boolean | undefined;
  /** Message sent when a pointer enters the legend item. */
  readonly onPointerEnter?: View.Handler<M, Html.PointerPayload> | undefined;
  /** Message sent when a pointer leaves the legend item. */
  readonly onPointerLeave?: View.Handler<M, Html.PointerPayload> | undefined;
  /** Message sent when the legend item is clicked (or activated with Enter or Space). */
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
}

/**
 * Legend item props. When `loading` is `true`, the item renders skeleton
 * placeholders; otherwise pass `name`, `color`, and `value`.
 */
export type LegendItemProps<M> = { readonly className?: string | undefined } & (
  | ({ readonly loading: true } & Partial<LegendItemContentProps<M>>)
  | ({ readonly loading?: boolean | undefined } & LegendItemContentProps<M>)
);

// oxlint-disable-next-line typescript/no-explicit-any -- builders of any element
const interactive = <M, B>(
  builder: B,
  props: Partial<LegendItemContentProps<M>>,
): B => {
  let b: any = builder;
  if (props.onPointerEnter) b = b.on("pointerenter", props.onPointerEnter);
  if (props.onPointerLeave) b = b.on("pointerleave", props.onPointerLeave);
  if (props.onClick) {
    b = b.on("click", props.onClick);
    // Enter and Space click the item, as Kumo's `onInteractiveKeyDown` does.
    b = b.on(
      "keydown",
      (event: { key: string; target: unknown }) => {
        if (event.key !== "Enter" && event.key !== " ") return undefined;
        (event.target as HTMLElement | null)?.click?.();
        return undefined;
      },
      {
        preventDefault: (event: { key: string }) =>
          event.key === "Enter" || event.key === " ",
      },
    );
  }
  return b;
};

const dot = <M>(
  h: Html.H<M>,
  color: string | undefined,
  inactive: boolean | undefined,
) =>
  h.span
    .class(cn("inline-block size-2 rounded-full", { "opacity-50": inactive }))
    .style({ backgroundColor: color } as Html.Style);

/**
 * Large legend item — stacked layout with a colored dot + series name on top
 * and a large value with an optional small unit below.
 */
const LargeItem = <M>(h: Html.H<M>, props: LegendItemProps<M>) => {
  const { color, value, name, unit, inactive, loading, onClick, className } =
    props;
  if (loading) {
    return h.div
      .attr("aria-hidden", "true")
      .class(cn("inline-flex min-w-42 flex-col gap-2 py-2", className))
      .children(
        h.div
          .class("flex items-center gap-2")
          .children(
            h.span.class("inline-block size-2 rounded-full bg-kumo-fill"),
            SkeletonLine(h, { className: "h-3 w-[8ch]" }),
          ),
        SkeletonLine(h, { className: "h-5 w-[5ch]" }),
      );
  }
  return interactive(
    h.div
      .attrs({ role: "button", tabindex: onClick ? "0" : "-1" })
      .class(
        cn(
          "inline-flex min-w-42 flex-col gap-2 py-2",
          { "cursor-pointer": !!onClick },
          className,
        ),
      ),
    props,
  ).children(
    h.div
      .class("flex items-center gap-2")
      .children(
        dot(h, color, inactive),
        h.span
          .class(cn("text-xs", { "opacity-50": inactive }))
          .children(name ?? ""),
      ),
    h.div
      .class("flex items-baseline gap-0.5")
      .children(
        h.span
          .class(
            cn("text-lg leading-none font-medium", { "opacity-50": inactive }),
          )
          .children(value ?? ""),
        unit
          ? h.span
              .class(
                cn("text-xs leading-none text-kumo-subtle", {
                  "opacity-50": inactive,
                }),
              )
              .children(unit)
          : null,
      ),
  );
};

/**
 * Small legend item — inline layout with a colored dot, series name, and value
 * on a single row.
 */
const SmallItem = <M>(h: Html.H<M>, props: LegendItemProps<M>) => {
  const { color, value, name, inactive, loading, onClick, className } = props;
  if (loading) {
    return h.div
      .attr("aria-hidden", "true")
      .class(cn("inline-flex h-4 items-center gap-2", className))
      .children(
        h.span.class("inline-block size-2 rounded-full bg-kumo-fill"),
        SkeletonLine(h, { className: "h-3 w-[5ch]" }),
        SkeletonLine(h, { className: "h-3 w-[3ch]" }),
      );
  }
  return interactive(
    h.div
      .attrs({ role: "button", tabindex: onClick ? "0" : "-1" })
      .class(
        cn(
          "inline-flex h-4 items-center gap-2",
          { "cursor-pointer": !!onClick },
          className,
        ),
      ),
    props,
  ).children(
    dot(h, color, inactive),
    h.span
      .class(cn("text-xs", { "opacity-50": inactive }))
      .children(name ?? ""),
    h.span
      .class(cn("text-xs font-medium", { "opacity-50": inactive }))
      .children(value ?? ""),
  );
};

/**
 * ChartLegend — pre-built legend item components for use alongside a chart.
 *
 * ```ts
 * ChartLegend.SmallItem(h, { name: "Requests", color: "#086FFF", value: "1,234" })
 * ChartLegend.LargeItem(h, { name: "Latency", color: "#CF7EE9", value: "42", unit: "ms", inactive: true })
 * ChartLegend.SmallItem(h, { loading: true })
 * ```
 */
export const ChartLegend = { SmallItem, LargeItem };
