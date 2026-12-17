// Kumo's deprecated DateRangePicker: two month grids, hover preview, a
// timezone footer and a reset button. A `KumoDateRangePicker` instance keeps
// the viewed month, the range, the hovered day and the month inputs' drafts.
// Dates travel as epoch milliseconds so the original's `Date` arithmetic,
// time of day included, carries over unchanged.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { CaretLeftIcon } from "../../icons/phosphor/CaretLeft.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { GlobeHemisphereWestIcon } from "../../icons/phosphor/GlobeHemisphereWest.ts";
import { cn } from "../../utils/cn.ts";
import { hintKey, scopedHint } from "../../utils/scoped-key.ts";

export const KUMO_DATE_RANGE_PICKER_VARIANTS = {
  size: {
    sm: {
      classes: "p-3 gap-2",
      cellHeight: "h-[22px]",
      cellWidth: "w-6",
      calendarWidth: "w-[168px]",
      textSize: "text-xs",
      iconSize: 14,
      description: "Compact calendar for tight spaces",
    },
    base: {
      classes: "p-4 gap-2.5",
      cellHeight: "h-[26px]",
      cellWidth: "w-7",
      calendarWidth: "w-[196px]",
      textSize: "text-sm",
      iconSize: 16,
      description: "Default calendar size",
    },
    lg: {
      classes: "p-5 gap-3",
      cellHeight: "h-[32px]",
      cellWidth: "w-9",
      calendarWidth: "w-[252px]",
      textSize: "text-base",
      iconSize: 18,
      description: "Large calendar for prominent date selection",
    },
  },
  variant: {
    default: {
      classes: "bg-kumo-overlay",
      description: "Default calendar appearance",
    },
    subtle: {
      classes: "bg-kumo-base",
      description: "Subtle calendar with minimal background",
    },
  },
} as const;

export const KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS = {
  size: "base",
  variant: "default",
} as const;

export type KumoDateRangePickerSize =
  keyof typeof KUMO_DATE_RANGE_PICKER_VARIANTS.size;
export type KumoDateRangePickerVariant =
  keyof typeof KUMO_DATE_RANGE_PICKER_VARIANTS.variant;

export interface KumoDateRangePickerVariantsProps {
  /** @default "base" */
  readonly size?: KumoDateRangePickerSize | undefined;
  /** @default "default" */
  readonly variant?: KumoDateRangePickerVariant | undefined;
}

export function dateRangePickerVariants({
  size = KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS.size,
  variant = KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS.variant,
}: KumoDateRangePickerVariantsProps = {}) {
  return cn(
    "flex w-fit flex-col rounded-xl select-none",
    KUMO_DATE_RANGE_PICKER_VARIANTS.variant[variant].classes,
    KUMO_DATE_RANGE_PICKER_VARIANTS.size[size].classes,
  );
}

enum DateRangeCellMode {
  OUT_OF_RANGE,
  ENABLED,
  SELECTED_START_NODE,
  SELECTED_END_NODE,
  SELECTED,
  SELECTED_OUT_OF_RANGE,
}

const DAYS_OF_WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

const getMonthName = (date: Date, monthOffset?: number) => {
  const copyDate = new Date(date);
  copyDate.setMonth(copyDate.getMonth() + (monthOffset || 0));
  return copyDate.toLocaleString("default", { month: "long" });
};

const getDateYear = (date: Date, monthOffset?: number) => {
  const copyDate = new Date(date);
  copyDate.setMonth(copyDate.getMonth() + (monthOffset || 0));
  return copyDate.getFullYear();
};

const getMonthsStartingDay = (date: Date, monthOffset?: number) => {
  const copyDate = new Date(date);
  copyDate.setDate(1);
  copyDate.setMonth(copyDate.getMonth() + (monthOffset || 0));
  return copyDate.getDay();
};

const getNumberOfDaysInMonth = (date: Date, monthOffset?: number) => {
  const copyDate = new Date(date);
  copyDate.setDate(1);
  copyDate.setMonth(copyDate.getMonth() + (monthOffset || 0));
  copyDate.setMonth(copyDate.getMonth() + 1);
  copyDate.setDate(0);
  return copyDate.getDate();
};

const getDateFromIndex = (date: Date, monthOffset: number, index: number) => {
  const startingDay = getMonthsStartingDay(date, monthOffset);
  if (index < startingDay) {
    const previousMonth = new Date(date);
    previousMonth.setMonth(previousMonth.getMonth() + monthOffset);
    previousMonth.setDate(1);
    previousMonth.setDate(previousMonth.getDate() - (startingDay - index));
    return previousMonth;
  } else if (
    index >
    getNumberOfDaysInMonth(date, monthOffset) + startingDay - 1
  ) {
    const nextMonth = new Date(date);
    nextMonth.setMonth(nextMonth.getMonth() + monthOffset);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(
      index - getNumberOfDaysInMonth(date, monthOffset) - startingDay + 1,
    );
    return nextMonth;
  } else {
    const newDate = new Date(date);
    newDate.setMonth(newDate.getMonth() + monthOffset);
    newDate.setDate(index - startingDay + 1);
    return newDate;
  }
};

const isDateEqual = (date1: Date | null, date2: Date | null) => {
  if (!date1 || !date2) return false;
  return date1.toDateString() === date2.toDateString();
};

const cellMode = (
  viewingMonth: Date,
  offset: number,
  index: number,
  startDate: Date | null,
  endDate: Date | null,
  hoveringDate: Date | null,
) => {
  const date = getDateFromIndex(viewingMonth, offset, index);
  const startingDay = getMonthsStartingDay(viewingMonth, offset);
  const lastIndex =
    getNumberOfDaysInMonth(viewingMonth, offset) + startingDay - 1;
  const inRange = Boolean(
    startDate && endDate && date >= startDate && date <= endDate,
  );
  if (inRange && (index > lastIndex || index < startingDay))
    return DateRangeCellMode.SELECTED_OUT_OF_RANGE;
  if (index < startingDay || index > lastIndex)
    return DateRangeCellMode.OUT_OF_RANGE;
  if (isDateEqual(date, startDate))
    return DateRangeCellMode.SELECTED_START_NODE;
  if (isDateEqual(date, endDate)) return DateRangeCellMode.SELECTED_END_NODE;
  if (inRange) return DateRangeCellMode.SELECTED;
  if (
    startDate &&
    !endDate &&
    hoveringDate &&
    hoveringDate > startDate &&
    date <= hoveringDate &&
    date > startDate
  ) {
    return DateRangeCellMode.SELECTED;
  }
  return DateRangeCellMode.ENABLED;
};

const backgroundColor = (mode: DateRangeCellMode) => {
  switch (mode) {
    case DateRangeCellMode.OUT_OF_RANGE:
      return "bg-transparent";
    case DateRangeCellMode.ENABLED:
      return "bg-transparent";
    case DateRangeCellMode.SELECTED_START_NODE:
      return "!bg-kumo-contrast rounded-tl-[5px] rounded-bl-[5px]";
    case DateRangeCellMode.SELECTED_END_NODE:
      return "!bg-kumo-contrast rounded-tr-[5px] rounded-br-[5px]";
    case DateRangeCellMode.SELECTED:
      return "bg-kumo-interact";
    case DateRangeCellMode.SELECTED_OUT_OF_RANGE:
      return "bg-kumo-fill";
  }
};

const textColor = (mode: DateRangeCellMode) => {
  switch (mode) {
    case DateRangeCellMode.OUT_OF_RANGE:
    case DateRangeCellMode.SELECTED_OUT_OF_RANGE:
      return "!text-kumo-subtle";
    case DateRangeCellMode.SELECTED_START_NODE:
    case DateRangeCellMode.SELECTED_END_NODE:
      return "!text-kumo-inverse";
    default:
      return "text-kumo-default";
  }
};

const ariaLabel = (date: Date, mode: DateRangeCellMode) => {
  const dateStr = date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  switch (mode) {
    case DateRangeCellMode.SELECTED_START_NODE:
      return `${dateStr}, selected as start date`;
    case DateRangeCellMode.SELECTED_END_NODE:
      return `${dateStr}, selected as end date`;
    case DateRangeCellMode.SELECTED:
      return `${dateStr}, within selected range`;
    default:
      return dateStr;
  }
};

const Message = UiSchema.TaggedEnum({
  ClickedDay: { time: Schema.Number },
  HoveredDay: { time: Schema.Number },
  ClickedPrevious: {},
  ClickedNext: {},
  EditedMonth: { calendar: Schema.Number, value: Schema.String },
  LeftMonth: { calendar: Schema.Number },
  ClickedReset: {},
});
const Events = UiSchema.TaggedEnum({
  StartChanged: { time: Schema.NullOr(Schema.Number) },
  EndChanged: { time: Schema.NullOr(Schema.Number) },
});

const NullableTime = Schema.NullOr(Schema.Number);

const KumoDateRangePicker = Html.component({
  name: "KumoDateRangePicker",
  props: Schema.Struct({
    size: Schema.Literals(["sm", "base", "lg"]),
    variant: Schema.Literals(["default", "subtle"]),
    timezone: Schema.String,
    className: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({
    viewingMonth: Schema.Number,
    startDate: NullableTime,
    endDate: NullableTime,
    hoveringDate: NullableTime,
    // What the user typed in each month input, until the month changes.
    drafts: Schema.Tuple([
      Schema.NullOr(Schema.String),
      Schema.NullOr(Schema.String),
    ]),
  }),
  message: Message,
  events: Events,
}).make({
  init: () => ({
    viewingMonth: Date.now(),
    startDate: null,
    endDate: null,
    hoveringDate: null,
    drafts: [null, null],
  }),
  update: ($, message) => {
    const m = $.model;
    const viewing = new Date(m.viewingMonth);
    // React keys each month input by its month and year, so a new month
    // remounts the input and drops what was typed.
    const showMonth = (next: Date) => {
      const same = (offset: number) =>
        getMonthName(next, offset) === getMonthName(viewing, offset) &&
        getDateYear(next, offset) === getDateYear(viewing, offset);
      return $.evolve({
        viewingMonth: next.getTime(),
        drafts: [same(0) ? m.drafts[0] : null, same(1) ? m.drafts[1] : null],
      });
    };
    const adjustMonth = (monthOffset: number) => {
      const newDate = new Date(viewing);
      newDate.setMonth(newDate.getMonth() + monthOffset);
      return showMonth(newDate);
    };
    return Message.match(message, {
      ClickedDay: ({ time }) => {
        if (m.startDate === null || time < m.startDate) {
          return $.evolve({ startDate: time, hoveringDate: time }).emit(
            Events.StartChanged({ time }),
          );
        }
        return $.evolve({ endDate: time }).emit(Events.EndChanged({ time }));
      },
      HoveredDay: ({ time }) =>
        m.startDate !== null && m.endDate === null && time > m.startDate
          ? $.evolve({ hoveringDate: time })
          : $.set(m),
      ClickedPrevious: () => adjustMonth(-1),
      ClickedNext: () => adjustMonth(1),
      EditedMonth: ({ calendar, value }) =>
        $.evolve({
          drafts: calendar === 0 ? [value, m.drafts[1]] : [m.drafts[0], value],
        }),
      LeftMonth: ({ calendar }) => {
        const value = m.drafts[calendar];
        if (value == null || value.length === 0) return $.set(m);
        const date = new Date(value);
        // Not in the original, which shows "Invalid Date NaN" here.
        if (Number.isNaN(date.getTime())) return $.set(m);
        if (calendar === 1) date.setMonth(date.getMonth() - 1);
        return showMonth(date);
      },
      ClickedReset: () =>
        $.evolve({ startDate: null, endDate: null })
          .emit(Events.StartChanged({ time: null }))
          .emit(Events.EndChanged({ time: null })),
    });
  },
  view: (h, model) => {
    const p = h.props;
    const sizeConfig = KUMO_DATE_RANGE_PICKER_VARIANTS.size[p.size];
    const viewingMonth = new Date(model.viewingMonth);
    const toDate = (time: number | null) =>
      time === null ? null : new Date(time);
    const startDate = toDate(model.startDate);
    const endDate = toDate(model.endDate);
    const hoveringDate = toDate(model.hoveringDate);

    const dayCell = (offset: number, index: number) => {
      const date = getDateFromIndex(viewingMonth, offset, index);
      const mode = cellMode(
        viewingMonth,
        offset,
        index,
        startDate,
        endDate,
        hoveringDate,
      );
      const time = date.getTime();
      return h.button
        .attrs({
          type: "button",
          "aria-label": ariaLabel(date, mode),
          id: date.toDateString(),
        })
        .class(
          cn(
            sizeConfig.cellHeight,
            sizeConfig.cellWidth,
            sizeConfig.textSize,
            "cursor-pointer text-center text-kumo-default transition-all duration-[50]",
            `leading-[${sizeConfig.cellHeight.replace("h-[", "").replace("]", "")}]`,
            mode !== DateRangeCellMode.OUT_OF_RANGE &&
              mode !== DateRangeCellMode.SELECTED_OUT_OF_RANGE
              ? "hover:bg-kumo-interact"
              : "",
            backgroundColor(mode),
            textColor(mode),
          ),
        )
        .on("click", Message.ClickedDay({ time }))
        .on("pointerenter", Message.HoveredDay({ time }))
        .on("focus", Message.HoveredDay({ time }))
        .children(String(date.getDate()));
    };

    const monthHeader = (offset: number) =>
      h.div.children(
        h.div.class("mb-3 text-center").children(
          h.input
            .attr("aria-label", "Edit month and year")
            .value(
              model.drafts[offset] ??
                `${getMonthName(viewingMonth, offset)} ${getDateYear(viewingMonth, offset)}`,
            )
            .class(
              cn(
                "w-full rounded-md border-none bg-transparent py-1.5 text-center font-semibold text-kumo-default transition-all duration-200 focus:ring-[1.5px] focus:ring-kumo-focus/50 focus:outline-hidden",
                sizeConfig.textSize,
              ),
            )
            .on("input", ({ value }) =>
              Message.EditedMonth({ calendar: offset, value }),
            )
            .on("blur", Message.LeftMonth({ calendar: offset })),
        ),
        h.div
          .class("mt-2 grid grid-cols-7 gap-1")
          .children(
            ...DAYS_OF_WEEK.map((day) =>
              h.div
                .class(
                  cn(
                    "h-[22px] text-center text-kumo-subtle",
                    sizeConfig.cellWidth,
                    sizeConfig.textSize,
                  ),
                )
                .children(day),
            ),
          ),
      );

    const calendar = (offset: number) =>
      h.div.class(cn("relative", sizeConfig.calendarWidth)).children(
        offset === 0
          ? h.button
              .attrs({ type: "button", "aria-label": "Previous month" })
              .class(
                "absolute top-0 left-0 cursor-pointer rounded bg-kumo-interact/85 p-1.5 hover:bg-kumo-interact",
              )
              .on("click", Message.ClickedPrevious())
              .children(Icon(h, CaretLeftIcon, { size: sizeConfig.iconSize }))
          : h.button
              .attrs({ type: "button", "aria-label": "Next month" })
              .class(
                "absolute top-0 right-0 cursor-pointer rounded bg-kumo-interact/85 p-1.5 hover:bg-kumo-interact",
              )
              .on("click", Message.ClickedNext())
              .children(Icon(h, CaretRightIcon, { size: sizeConfig.iconSize })),
        monthHeader(offset),
        h.div
          .class("grid grid-cols-7 gap-0 gap-y-0.5")
          .children(
            ...Array.from({ length: 42 }, (_, index) => dayCell(offset, index)),
          ),
      );

    return h.div
      .class(
        cn(
          dateRangePickerVariants({ size: p.size, variant: p.variant }),
          p.className,
        ),
      )
      .children(
        h.div.class("flex gap-4").children(calendar(0), calendar(1)),
        h.div
          .class(
            cn("flex items-center gap-2 text-kumo-subtle", sizeConfig.textSize),
          )
          .children(
            Icon(h, GlobeHemisphereWestIcon, { size: sizeConfig.iconSize }),
            h.span.class("flex-1").children("Timezone: ", p.timezone),
            h.button
              .attr("type", "button")
              .class(
                "cursor-pointer font-semibold text-kumo-default underline underline-offset-2",
              )
              .on("click", Message.ClickedReset())
              .children("Reset Dates"),
          ),
      );
  },
});

/**
 * DateRangePicker props. Mirrors `@cloudflare/kumo`'s `DateRangePickerProps`.
 *
 * @deprecated Use `DatePicker` with `mode: "range"` instead.
 */
export interface DateRangePickerProps<
  M,
> extends KumoDateRangePickerVariantsProps {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  /** Receives `null` on reset. */
  readonly onStartDateChange?:
    | ((date: Date | null) => M | undefined)
    | undefined;
  /** Receives `null` on reset. */
  readonly onEndDateChange?: ((date: Date | null) => M | undefined) | undefined;
  /** @default "New York, NY, USA (GMT-4)" */
  readonly timezone?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Dual-calendar date range selector.
 *
 * @deprecated Use `DatePicker` with `mode: "range"` instead.
 */
export const DateRangePicker = <M>(
  h: Html.H<M>,
  props: DateRangePickerProps<M> = {},
) => {
  const toDate = (time: number | null) =>
    time === null ? null : new Date(time);
  return (KumoDateRangePicker as any)(h, {
    key: props.key ?? hintKey(scopedHint(h, "date-range-picker")),
    props: {
      size: props.size ?? KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS.size,
      variant: props.variant ?? KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS.variant,
      timezone: props.timezone ?? "New York, NY, USA (GMT-4)",
      ...(props.className !== undefined ? { className: props.className } : {}),
    },
    onEmit: {
      StartChanged: ({ time }: { time: number | null }) =>
        props.onStartDateChange?.(toDate(time)),
      EndChanged: ({ time }: { time: number | null }) =>
        props.onEndDateChange?.(toDate(time)),
    },
  });
};
