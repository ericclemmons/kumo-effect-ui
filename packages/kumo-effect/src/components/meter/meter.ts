import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { scopedHint } from "../../utils/scoped-key.ts";
import { type CommonProps, passThrough } from "../../utils/props.ts";

/** Meter variant definitions (currently empty, reserved for future additions). */
export const KUMO_METER_VARIANTS = {} as const;
export const KUMO_METER_DEFAULT_VARIANTS = {} as const;
export interface KumoMeterVariantsProps {}

export function meterVariants(_props: KumoMeterVariantsProps = {}) {
  return cn("flex w-full flex-col gap-2");
}

/** Meter props. Mirrors `@cloudflare/kumo`'s `MeterProps` (Base UI `Meter.Root` props included). */
export interface MeterProps extends CommonProps, KumoMeterVariantsProps {
  readonly value: number;
  /** @default 0 */
  readonly min?: number | undefined;
  /** @default 100 */
  readonly max?: number | undefined;
  /** Number format for the value. Without it, the value shows as a percentage of the range. */
  readonly format?: Intl.NumberFormatOptions | undefined;
  readonly locale?: Intl.LocalesArgument | undefined;
  readonly getAriaValueText?:
    | ((formattedValue: string, value: number) => string)
    | undefined;
  /** Custom formatted value text (e.g. "750 / 1,000") displayed instead of percentage. */
  readonly customValue?: string | undefined;
  readonly label: string;
  /** @default true */
  readonly showValue?: boolean | undefined;
  readonly trackClassName?: string | undefined;
  readonly indicatorClassName?: string | undefined;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

// Base UI's visually hidden "x" keeps VoiceOver reading the meter.
const VISUALLY_HIDDEN: Html.Style = {
  clipPath: "inset(50%)",
  overflow: "hidden",
  whiteSpace: "nowrap",
  border: "0",
  padding: "0",
  width: "1px",
  height: "1px",
  margin: "0",
  position: "fixed",
  top: "0",
  left: "0",
};

/**
 * Progress bar showing a measured value within a known range (e.g. quota
 * usage). Markup and ARIA follow Base UI's `Meter`.
 */
export const Meter = <M>(h: Html.H<M>, props: MeterProps) => {
  const {
    value,
    min = 0,
    max = 100,
    format,
    locale,
    getAriaValueText,
    customValue,
    label,
    showValue = true,
    className,
    trackClassName,
    indicatorClassName,
    style,
  } = props;
  const raw = ((value - min) * 100) / (max - min);
  const percentage = clamp(Number.isNaN(raw) ? 0 : raw, 0, 100);
  const clamped = clamp(Number.isNaN(value) ? min : value, min, max);
  const formatted = format
    ? new Intl.NumberFormat(locale, format).format(clamped)
    : new Intl.NumberFormat(locale, { style: "percent" }).format(
        percentage / 100,
      );
  const valueClasses = "text-sm font-medium text-kumo-default tabular-nums";

  // Each Meter in a view gets its own label id, as React's useId does.
  const labelId = autoId(h, "meter-label", scopedHint(h, "meter", label));
  let root = h.div
    .attrs({
      "aria-labelledby": labelId,
      "aria-valuemax": String(max),
      "aria-valuemin": String(min),
      "aria-valuenow": String(clamped),
      "aria-valuetext": getAriaValueText
        ? getAriaValueText(formatted, value)
        : formatted,
      role: "meter",
      ...passThrough(props),
    })
    .class(cn("flex w-full flex-col gap-2", className));
  if (style) root = root.style(style);
  return root.children(
    h.div
      .class("flex items-center justify-between gap-4")
      .children(
        h.span
          .id(labelId)
          .attr("role", "presentation")
          .class("text-xs text-kumo-subtle")
          .children(label),
        customValue
          ? h.span.class(valueClasses).children(customValue)
          : showValue
            ? h.span
                .attr("aria-hidden", "true")
                .class(valueClasses)
                .children(formatted)
            : null,
      ),
    h.div
      .class(
        cn(
          "relative h-2 w-full overflow-hidden rounded-full bg-kumo-fill",
          trackClassName,
        ),
      )
      .children(
        h.div
          .style({
            insetInlineStart: "0",
            height: "inherit",
            width: `${percentage}%`,
          })
          .class(
            cn(
              "absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-kumo-brand via-kumo-brand to-kumo-brand transition-[width] duration-300 ease-out",
              indicatorClassName,
            ),
          ),
      ),
    h.span.attr("role", "presentation").style(VISUALLY_HIDDEN).children("x"),
  );
};
