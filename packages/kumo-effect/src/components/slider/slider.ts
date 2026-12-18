// Slider draws the kit's headless `Slider` (keys, pointer drag, the range
// inputs) inside a `KumoSlider` instance that keeps an uncontrolled value and
// turns the kit's events into the caller's.
//
// Base UI's edge-aligned thumbs measure the control after mount and write the
// thumb's center as `--position`. Here `--position` is the same formula in
// CSS, `thumb/2 + (100% − thumb) × fraction`, so thumbs sit right on first
// paint. The thumb's, track's and indicator's inline styles therefore differ
// from Base UI's markup, and so does the range input's style attribute.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Slider as KitSlider } from "effect/ui/kit";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { hintKey, restartScopedKeys, scopedHint } from "../../utils/scoped-key.ts";
import { passThrough, type PassThroughAttributes } from "../../utils/props.ts";

export const KUMO_SLIDER_VARIANTS = {
  size: {
    sm: {
      classes: "h-6 rounded-md",
      description: "Compact slider for dense layouts",
    },
    base: {
      classes: "h-8 rounded-lg",
      description: "Default slider size",
    },
  },
} as const;

export const KUMO_SLIDER_DEFAULT_VARIANTS = {
  size: "base",
} as const;

export type KumoSliderSize = keyof typeof KUMO_SLIDER_VARIANTS.size;

export interface KumoSliderVariantsProps {
  readonly size?: KumoSliderSize | undefined;
}

export function sliderVariants({
  size = KUMO_SLIDER_DEFAULT_VARIANTS.size,
}: KumoSliderVariantsProps = {}) {
  return cn(
    "bg-kumo-recessed p-[3px] ring ring-kumo-line",
    KUMO_SLIDER_VARIANTS.size[size].classes,
  );
}

export type SliderValue = number | ReadonlyArray<number>;

const Value = Schema.Union([Schema.Number, Schema.Array(Schema.Number)]);

const Message = UiSchema.TaggedEnum({
  Moved: { value: Value },
  Committed: { value: Value },
});
const Events = UiSchema.TaggedEnum({
  ValueChanged: { value: Value },
  ValueCommitted: { value: Value },
});

// The thumb is `w-4`.
const THUMB = "1rem";

const round = (fraction: number) => Number(fraction.toFixed(5));
const position = (fraction: number) =>
  `calc(${THUMB} / 2 + (100% - ${THUMB}) * ${round(fraction)})`;
const span = (fraction: number) =>
  `calc((100% - ${THUMB}) * ${round(fraction)})`;

const formatNumber = (
  value: number,
  locale: string | undefined,
  format: Intl.NumberFormatOptions | undefined,
) => new Intl.NumberFormat(locale, format).format(value);

const KumoSlider = Html.component({
  name: "KumoSlider",
  props: Schema.Struct({
    controlled: Schema.Boolean,
    value: Value,
    min: Schema.Number,
    max: Schema.Number,
    step: Schema.Number,
    largeStep: Schema.optional(Schema.Number),
    minStepsBetweenValues: Schema.optional(Schema.Number),
    disabled: Schema.Boolean,
    size: Schema.Literals(["sm", "base"]),
    className: Schema.optional(Schema.String),
    label: Schema.optional(Schema.String),
    format: Schema.optional(Schema.Unknown),
    locale: Schema.optional(Schema.String),
    name: Schema.optional(Schema.String),
    ariaLabels: Schema.Array(Schema.NullOr(Schema.String)),
    rootId: Schema.String,
    labelId: Schema.String,
    thumbIds: Schema.Array(Schema.String),
    inputIds: Schema.Array(Schema.String),
    attrs: Schema.Record(Schema.String, Schema.String),
  }),
  model: Schema.Struct({ value: Value }),
  message: Message,
  events: Events,
}).make({
  init: ($) => ({ value: $.props.value }),
  update: ($, message) =>
    Message.match(message, {
      Moved: ({ value }) =>
        ($.props.controlled ? $.set($.model) : $.evolve({ value })).emit(
          Events.ValueChanged({ value }),
        ),
      Committed: ({ value }) =>
        $.set($.model).emit(Events.ValueCommitted({ value })),
    }),
  view: (h, model) => {
    const p = h.props;
    const value = p.controlled ? p.value : model.value;
    const values = typeof value === "number" ? [value] : value;
    const isRange = values.length > 1;
    const format = p.format as Intl.NumberFormatOptions | undefined;
    const textSize = p.size === "sm" ? "text-xs" : "text-sm";
    const innerRadius = p.size === "sm" ? "rounded" : "rounded-md";
    const fraction = (v: number) =>
      p.max === p.min
        ? 0
        : (Math.min(Math.max(v, p.min), p.max) - p.min) / (p.max - p.min);
    const [first = p.min] = values;
    const last = values[values.length - 1] ?? p.min;
    const formatted = values.map((v) => formatNumber(v, p.locale, format));
    const valueText = (index: number) =>
      isRange && values.length === 2
        ? `${formatted[index]} ${index === 0 ? "start" : "end"} range`
        : format
          ? formatted[index]
          : undefined;

    return KitSlider(h, {
      props: {
        value: typeof value === "number" ? value : [...value],
        min: p.min,
        max: p.max,
        step: p.step,
        ...(p.largeStep !== undefined ? { largeStep: p.largeStep } : {}),
        ...(p.minStepsBetweenValues !== undefined
          ? { minStepsBetweenValues: p.minStepsBetweenValues }
          : {}),
        disabled: p.disabled,
      },
      onEmit: {
        Moved: ({ value: next }) => Message.Moved({ value: next }),
        Committed: ({ value: next }) => Message.Committed({ value: next }),
      },
      view: restartScopedKeys(h, (slider) =>
        slider
          .root(h.div)
          .attrs({
            id: p.rootId,
            "aria-labelledby": p.label !== undefined ? p.labelId : undefined,
            ...p.attrs,
          })
          .class(
            cn(
              "flex w-full flex-col gap-2 data-disabled:opacity-50",
              p.className,
            ),
          )
          .children(
            p.label !== undefined
              ? h.div
                  .attrs({
                    id: p.labelId,
                    "data-orientation": "horizontal",
                    "data-disabled": p.disabled ? "" : undefined,
                  })
                  .class(cn("font-medium text-kumo-default", textSize))
                  .children(p.label)
              : null,
            h.div.class(sliderVariants({ size: p.size })).children(
              slider
                .control(h.div.attr("data-base-ui-slider-control", ""))
                .class("h-full")
                .children(
                  slider
                    .track(h.div.attr("style", "position:relative"))
                    .class("relative h-full")
                    .children(
                      slider
                        .indicator(
                          h.div.attrs({
                            "data-base-ui-slider-indicator": "",
                            style: isRange
                              ? `position:relative;height:inherit;--start-position:${position(fraction(first))};--relative-size:${span(fraction(last) - fraction(first))};inset-inline-start:var(--start-position);width:var(--relative-size);--end-position:${position(fraction(last))}`
                              : `position:relative;height:inherit;--start-position:${position(fraction(first))};inset-inline-start:0px;width:var(--start-position)`,
                          }),
                        )
                        .class(
                          cn(
                            "box-content! bg-kumo-overlay pr-2 shadow-sm ring ring-kumo-line",
                            isRange && "-ml-2 pl-2",
                            innerRadius,
                          ),
                        ),
                      ...values.map((v, index) =>
                        slider.thumb({
                          index: isRange ? index : undefined,
                          element: h.div
                            .attrs({
                              id: p.thumbIds[index],
                              style: `position:absolute;inset-inline-start:var(--position);top:50%;translate:-50% -50%;${
                                slider.activeThumbIndex === index
                                  ? `z-index:${isRange ? 2 : 1};`
                                  : ""
                              }--position:${position(fraction(v))}`,
                            })
                            .class(
                              cn(
                                "group h-full w-4 cursor-grab outline-none has-focus-visible:ring-2 has-focus-visible:ring-kumo-focus has-focus-visible:outline-hidden data-disabled:cursor-not-allowed data-dragging:cursor-grabbing",
                                innerRadius,
                              ),
                            )
                            .children(
                              h.span
                                .attr("aria-hidden", "true")
                                .class(
                                  "absolute top-1/2 left-1/2 h-1/2 w-0.5 -translate-1/2 rounded-full bg-kumo-contrast/25",
                                ),
                              h.span
                                .attr("aria-hidden", "true")
                                .class(
                                  cn(
                                    "absolute top-full left-1/2 mt-[11px] -translate-x-1/2 rounded bg-kumo-contrast px-1.5 font-medium whitespace-nowrap text-kumo-inverse tabular-nums group-data-disabled:bg-kumo-fill group-data-disabled:text-kumo-default",
                                    textSize,
                                  ),
                                )
                                .children(
                                  slider
                                    .value(h.output)
                                    .attr(
                                      "for",
                                      p.inputIds
                                        .slice(0, values.length)
                                        .join(" "),
                                    )
                                    .children(formatted[index] ?? ""),
                                ),
                            ),
                          input: h.input.attrs({
                            id: p.inputIds[index],
                            name: p.name,
                            "aria-label": p.ariaLabels[index] ?? undefined,
                            "aria-labelledby":
                              p.label !== undefined &&
                              p.ariaLabels[index] == null
                                ? p.labelId
                                : undefined,
                            "aria-valuetext": valueText(index),
                            // Base UI's hiding box; the kit appends its own
                            // (absolute, margin -1px) after this.
                            style:
                              "position:fixed !important;margin:0 !important;top:0;left:0",
                          } as Record<string, string | undefined>),
                        }),
                      ),
                    ),
                ),
            ),
            h.div
              .attr("aria-hidden", "true")
              .class(
                cn(
                  "flex justify-between text-kumo-subtle tabular-nums",
                  textSize,
                ),
              )
              .children(
                h.span.children(formatNumber(p.min, p.locale, format)),
                h.span.children(formatNumber(p.max, p.locale, format)),
              ),
          )),
    });
  },
});

/** Slider props. Mirrors `@cloudflare/kumo`'s `SliderProps`. */
export interface SliderProps<M>
  extends KumoSliderVariantsProps, PassThroughAttributes {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly label?: string | undefined;
  readonly getAriaLabel?: ((index: number) => string) | undefined;
  readonly value?: SliderValue | undefined;
  readonly defaultValue?: SliderValue | undefined;
  readonly onValueChange?: ((value: SliderValue) => M | undefined) | undefined;
  readonly onValueCommitted?:
    | ((value: SliderValue) => M | undefined)
    | undefined;
  /** @default 0 */
  readonly min?: number | undefined;
  /** @default 100 */
  readonly max?: number | undefined;
  /** @default 1 */
  readonly step?: number | undefined;
  readonly largeStep?: number | undefined;
  readonly minStepsBetweenValues?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly name?: string | undefined;
  readonly format?: Intl.NumberFormatOptions | undefined;
  readonly locale?: string | undefined;
  readonly className?: string | undefined;
  readonly id?: string | undefined;
}

/**
 * Horizontal slider with one thumb, or two for a range.
 *
 * ```ts
 * Slider(h, { label: "Volume", value: model.volume, onValueChange: (value) => Msg.SetVolume({ value }) })
 * ```
 */
export const Slider = <M>(h: Html.H<M>, props: SliderProps<M>) => {
  const {
    label,
    min = 0,
    max = 100,
    step = 1,
    size = KUMO_SLIDER_DEFAULT_VARIANTS.size,
  } = props;
  const value = props.value ?? props.defaultValue ?? min;
  const count = typeof value === "number" ? 1 : value.length;
  const { id: _id, ...rest } = passThrough(props);
  const hint = scopedHint(h, "slider", props.name, label, rest["aria-label"]);
  const key = props.key ?? hintKey(hint);
  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) attrs[k] = v;
  const indexes = Array.from({ length: count }, (_, index) => index);
  return (KumoSlider as any)(h, {
    key,
    props: {
      controlled: props.value !== undefined,
      value: typeof value === "number" ? value : [...value],
      min,
      max,
      step,
      ...(props.largeStep !== undefined ? { largeStep: props.largeStep } : {}),
      ...(props.minStepsBetweenValues !== undefined
        ? { minStepsBetweenValues: props.minStepsBetweenValues }
        : {}),
      disabled: Boolean(props.disabled),
      size,
      ...(props.className !== undefined ? { className: props.className } : {}),
      ...(label !== undefined ? { label } : {}),
      ...(props.format !== undefined ? { format: props.format } : {}),
      ...(props.locale !== undefined ? { locale: props.locale } : {}),
      ...(props.name !== undefined ? { name: props.name } : {}),
      ariaLabels: indexes.map((index) => props.getAriaLabel?.(index) ?? null),
      rootId: props.id ?? autoId(h, "slider", hint),
      labelId: autoId(h, "slider-label", hint),
      thumbIds: indexes.map((index) =>
        autoId(h, "slider-thumb", `${hint ?? ""}-${index}`),
      ),
      inputIds: indexes.map((index) =>
        autoId(h, "slider-input", `${hint ?? ""}-${index}`),
      ),
      attrs,
    },
    onEmit: {
      ValueChanged: ({ value: next }: { value: SliderValue }) =>
        props.onValueChange?.(next),
      ValueCommitted: ({ value: next }: { value: SliderValue }) =>
        props.onValueCommitted?.(next),
    },
  });
};
