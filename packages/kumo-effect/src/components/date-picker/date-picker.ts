// Kumo's DatePicker styles react-day-picker 9. This port redraws DayPicker's
// markup (en-US labels, Gregorian calendar) and its behavior: single,
// multiple and range selection, matchers, month navigation and the grid's
// keyboard focus. A `KumoDatePicker` instance keeps the displayed month, the
// focused day and an uncontrolled selection. Days travel as local
// `YYYY-MM-DD` strings.
//
// Not ported: week numbers, custom components and
// formatters, time zones, RTL, and the month-change animation (the
// `data-animated-*` attributes are there, the transition isn't).
import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { CaretDownIcon } from "../../icons/phosphor/CaretDown.ts";
import { CaretLeftIcon } from "../../icons/phosphor/CaretLeft.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";
import { hintKey, scopedHint } from "../../utils/scoped-key.ts";
import { buttonVariants } from "../button/button.ts";

// --- Dates ------------------------------------------------------------------

const DAY_MS = 86_400_000;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = endOfMonth(target).getDate();
  return new Date(
    target.getFullYear(),
    target.getMonth(),
    Math.min(d.getDate(), last),
  );
};
const startOfWeek = (d: Date, weekStartsOn: number) =>
  addDays(d, -((d.getDay() - weekStartsOn + 7) % 7));
const endOfWeek = (d: Date, weekStartsOn: number) =>
  addDays(startOfWeek(d, weekStartsOn), 6);
const dayNumber = (d: Date) =>
  Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
const differenceInCalendarDays = (a: Date, b: Date) =>
  dayNumber(a) - dayNumber(b);
const differenceInCalendarMonths = (a: Date, b: Date) =>
  (a.getFullYear() - b.getFullYear()) * 12 + a.getMonth() - b.getMonth();
const isSameDay = (a: Date, b: Date) => differenceInCalendarDays(a, b) === 0;
const isSameMonth = (a: Date, b: Date) =>
  differenceInCalendarMonths(a, b) === 0;

const ordinal = (n: number) => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};
// date-fns `PPPP` in en-US.
const formatLong = (d: Date) =>
  `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${ordinal(d.getDate())}, ${d.getFullYear()}`;
const formatCaption = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

// --- Matchers ---------------------------------------------------------------

/** react-day-picker's `Matcher`. */
export type Matcher =
  | boolean
  | Date
  | ReadonlyArray<Date>
  | { readonly from: Date | undefined; readonly to?: Date | undefined }
  | { readonly before: Date; readonly after: Date }
  | { readonly before: Date }
  | { readonly after: Date }
  | { readonly dayOfWeek: number | ReadonlyArray<number> }
  | ((date: Date) => boolean);

export interface DateRange {
  readonly from: Date | undefined;
  readonly to?: Date | undefined;
}

const rangeIncludesDate = (
  range: DateRange,
  date: Date,
  excludeEnds: boolean,
) => {
  let { from, to } = range;
  if (from && to) {
    if (differenceInCalendarDays(to, from) < 0) [from, to] = [to, from];
    return (
      differenceInCalendarDays(date, from) >= (excludeEnds ? 1 : 0) &&
      differenceInCalendarDays(to, date) >= (excludeEnds ? 1 : 0)
    );
  }
  if (!excludeEnds && to) return isSameDay(to, date);
  if (!excludeEnds && from) return isSameDay(from, date);
  return false;
};

const matches = (
  date: Date,
  matchers: Matcher | ReadonlyArray<Matcher> | undefined,
): boolean => {
  if (matchers === undefined) return false;
  const list: ReadonlyArray<unknown> = Array.isArray(matchers)
    ? matchers
    : [matchers];
  return list.some((matcher: any) => {
    if (typeof matcher === "boolean") return matcher;
    if (matcher instanceof Date) return isSameDay(date, matcher);
    if (Array.isArray(matcher))
      return matcher.some((d: Date) => isSameDay(date, d));
    if (typeof matcher === "function") return matcher(date);
    if (typeof matcher !== "object" || matcher === null) return false;
    if ("from" in matcher) return rangeIncludesDate(matcher, date, false);
    if ("dayOfWeek" in matcher) {
      return Array.isArray(matcher.dayOfWeek)
        ? matcher.dayOfWeek.includes(date.getDay())
        : matcher.dayOfWeek === date.getDay();
    }
    if ("before" in matcher && "after" in matcher) {
      const isDayBefore = differenceInCalendarDays(matcher.before, date) > 0;
      const isDayAfter = differenceInCalendarDays(matcher.after, date) < 0;
      return matcher.before > matcher.after
        ? isDayAfter && isDayBefore
        : isDayBefore || isDayAfter;
    }
    if ("after" in matcher)
      return differenceInCalendarDays(date, matcher.after) > 0;
    if ("before" in matcher)
      return differenceInCalendarDays(matcher.before, date) > 0;
    return false;
  });
};

// --- Selection --------------------------------------------------------------

type Mode = "single" | "multiple" | "range";
// The selection as the instance keeps it: an ISO day, ISO days, or an ISO range.
type IsoSelection =
  | string
  | ReadonlyArray<string>
  | { readonly from?: string; readonly to?: string }
  | null;

const toIsoSelection = (
  mode: Mode | undefined,
  selected: unknown,
): IsoSelection => {
  if (selected == null) return null;
  if (mode === "multiple") return (selected as ReadonlyArray<Date>).map(toIso);
  if (mode === "range") {
    const range = selected as DateRange;
    return {
      ...(range.from ? { from: toIso(range.from) } : {}),
      ...(range.to ? { to: toIso(range.to) } : {}),
    };
  }
  return toIso(selected as Date);
};

const fromIsoSelection = (
  mode: Mode | undefined,
  selection: IsoSelection,
): unknown => {
  if (selection === null) return undefined;
  if (mode === "multiple")
    return (selection as ReadonlyArray<string>).map(fromIso);
  if (mode === "range") {
    const range = selection as { from?: string; to?: string };
    return {
      from: range.from ? fromIso(range.from) : undefined,
      to: range.to ? fromIso(range.to) : undefined,
    };
  }
  return fromIso(selection as string);
};

interface SelectOptions {
  readonly mode: Mode | undefined;
  readonly required: boolean;
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly excludeDisabled: boolean;
  readonly disabled: Matcher | ReadonlyArray<Matcher> | undefined;
}

// react-day-picker's `useSingle`, `useMulti` and `useRange` with `addToRange`.
// Returns `undefined` when the click changes nothing.
const select = (
  o: SelectOptions,
  selected: unknown,
  date: Date,
): { value: unknown } | undefined => {
  if (o.mode === "single") {
    const current = selected as Date | undefined;
    return {
      value:
        !o.required && current && isSameDay(date, current) ? undefined : date,
    };
  }
  if (o.mode === "multiple") {
    const current = (selected as ReadonlyArray<Date> | undefined) ?? [];
    const isSelected = current.some((d) => isSameDay(d, date));
    if (isSelected) {
      if (current.length === o.min) return undefined;
      if (o.required && current.length === 1) return undefined;
      return { value: current.filter((d) => !isSameDay(d, date)) };
    }
    return { value: current.length === o.max ? [date] : [...current, date] };
  }
  if (o.mode === "range") {
    const min = o.min ?? 0;
    const max = o.max ?? 0;
    const { from, to } = (selected as DateRange | undefined) ?? {
      from: undefined,
      to: undefined,
    };
    let range: DateRange | undefined;
    if (!from && !to) range = { from: date, to: min > 0 ? undefined : date };
    else if (from && !to) {
      if (isSameDay(from, date))
        range =
          min === 0
            ? { from, to: date }
            : o.required
              ? { from, to: undefined }
              : undefined;
      else if (date < from) range = { from: date, to: from };
      else range = { from, to: date };
    } else if (from && to) {
      if (isSameDay(from, date) && isSameDay(to, date))
        range = o.required ? { from, to } : undefined;
      else if (isSameDay(from, date))
        range = { from, to: min > 0 ? undefined : date };
      else if (isSameDay(to, date))
        range = { from: date, to: min > 0 ? undefined : date };
      else if (date < from) range = { from: date, to };
      else range = { from, to: date };
    } else range = { from: date, to: min > 0 ? undefined : date };
    if (range?.from && range.to) {
      const diff = differenceInCalendarDays(range.to, range.from);
      if ((max > 0 && diff > max) || (min > 1 && diff < min))
        range = { from: date, to: undefined };
    }
    if (o.excludeDisabled && o.disabled && range?.from && range.to) {
      for (let d = range.from; d <= range.to; d = addDays(d, 1)) {
        if (matches(d, o.disabled)) {
          range = { from: date, to: undefined };
          break;
        }
      }
    }
    return { value: range };
  }
  return undefined;
};

const isSelectedIn = (
  mode: Mode | undefined,
  selected: unknown,
  date: Date,
) => {
  if (selected == null) return false;
  if (mode === "multiple")
    return (selected as ReadonlyArray<Date>).some((d) => isSameDay(d, date));
  if (mode === "range")
    return rangeIncludesDate(selected as DateRange, date, false);
  return isSameDay(selected as Date, date);
};

// --- Classes ----------------------------------------------------------------

const navButtonClassName = cn(
  buttonVariants({ variant: "ghost", shape: "square" }),
  "size-(--cell-size) rounded-md aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
);

const dayButtonClassName = cn(
  "m-0 border-0 bg-transparent p-0",
  "flex size-(--cell-size) items-center justify-center rounded-md text-base text-kumo-default tabular-nums transition-colors outline-none focus-visible:outline-hidden",
  "cursor-pointer hover:bg-kumo-tint",
  "focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-kumo-brand",
  "[td[data-day][data-disabled]_&]:cursor-not-allowed [td[data-day][data-disabled]_&]:text-kumo-inactive [td[data-day][data-disabled]_&]:hover:bg-transparent",
  "[td[data-day][data-outside]:not([data-selected])_&]:text-kumo-inactive",
  "[td[data-day][data-today]:not([data-selected],[data-outside])_&]:font-semibold [td[data-day][data-today]:not([data-selected],[data-outside],[data-disabled])_&]:text-kumo-link",
  "[td[data-day][data-selected]:not([data-range-middle])_&]:bg-kumo-contrast [td[data-day][data-selected]:not([data-range-middle])_&]:text-kumo-inverse [td[data-day][data-selected]:not([data-range-middle])_&]:hover:bg-kumo-contrast",
  "[td[data-day][data-range-middle]:not([data-disabled])_&]:hover:bg-kumo-interact",
  "[td[data-day][data-range-start]:not([data-range-end],:last-of-type)_&]:rounded-e-none",
  "[td[data-day][data-range-end]:not([data-range-start],:first-of-type)_&]:rounded-s-none",
);

/** react-day-picker's `ClassNames` keys Kumo styles. */
export type DatePickerClassNames = Partial<Record<string, string>>;

const kumoClassNames = (
  navLayout: string | undefined,
  hasDropdowns: boolean,
  classNames: DatePickerClassNames | undefined,
) => {
  const hasNavAround = navLayout === "around";
  const d = (key: string) => `rdp-${key}`;
  return {
    months: cn(d("months"), "relative isolate flex flex-col gap-4 sm:flex-row"),
    month: cn(d("month"), "flex flex-col gap-3", navLayout && "relative"),
    nav: cn(
      d("nav"),
      "absolute end-0.5 top-0 z-1 flex items-center gap-1 rtl:[&_svg]:rotate-180",
    ),
    button_previous: cn(
      d("button_previous"),
      navButtonClassName,
      hasNavAround && "absolute start-0.5 top-0 z-1",
    ),
    button_next: cn(
      d("button_next"),
      navButtonClassName,
      hasNavAround && "absolute end-0.5 top-0 z-1",
    ),
    month_caption: cn(
      d("month_caption"),
      "flex h-(--cell-size) items-center px-0.5",
      hasNavAround && "justify-center px-(--cell-size)",
    ),
    caption_label: cn(
      d("caption_label"),
      "text-base font-medium text-kumo-default",
      hasDropdowns &&
        "flex h-7 items-center gap-1 rounded-md ps-2 pe-1 [&>svg]:text-kumo-subtle",
    ),
    dropdowns: cn(d("dropdowns"), "flex items-center gap-1.5"),
    dropdown_root: cn(
      d("dropdown_root"),
      "relative rounded-md ring ring-kumo-line has-focus-visible:ring-2 has-focus-visible:ring-kumo-brand",
    ),
    dropdown: cn(d("dropdown"), "absolute inset-0 cursor-pointer opacity-0"),
    months_dropdown: d("months_dropdown"),
    years_dropdown: d("years_dropdown"),
    month_grid: cn(d("month_grid"), "border-collapse [&_thead]:bg-transparent"),
    weekdays: cn(d("weekdays"), "flex"),
    weekday: cn(
      d("weekday"),
      "flex h-5 w-(--cell-width) items-center justify-center text-xs font-normal text-kumo-subtle",
    ),
    week: cn(d("week"), "mt-2 flex"),
    day: cn(
      d("day"),
      "relative flex h-(--cell-size) w-(--cell-width) justify-center p-0 text-center",
      "data-selected:first-of-type:rounded-s-md data-selected:last-of-type:rounded-e-md",
      "data-range-start:data-range-end:bg-none",
    ),
    day_button: cn(d("day_button"), dayButtonClassName),
    range_start: cn(
      d("range_start"),
      "bg-linear-to-r from-transparent from-50% to-kumo-fill to-50% last-of-type:bg-none rtl:bg-linear-to-l",
    ),
    range_middle: cn(d("range_middle"), "bg-kumo-fill"),
    range_end: cn(
      d("range_end"),
      "bg-linear-to-l from-transparent from-50% to-kumo-fill to-50% first-of-type:bg-none rtl:bg-linear-to-r",
    ),
    hidden: cn(d("hidden"), "invisible"),
    footer: cn(d("footer"), "w-0 min-w-full pt-3"),
    weeks: d("weeks"),
    chevron: d("chevron"),
    selected: d("selected"),
    today: d("today"),
    outside: d("outside"),
    disabled: d("disabled"),
    focused: d("focused"),
    ...classNames,
  } as Record<string, string>;
};

// --- Component --------------------------------------------------------------

const Message = UiSchema.TaggedEnum({
  ClickedDay: { iso: Schema.String },
  FocusedDay: { iso: Schema.String },
  BlurredDay: {},
  PressedDayKey: { key: Schema.String, shift: Schema.Boolean },
  ClickedPrevious: {},
  ClickedNext: {},
  PickedMonth: { month: Schema.String, value: Schema.String },
  PickedYear: { month: Schema.String, value: Schema.String },
});
const Events = UiSchema.TaggedEnum({
  Selected: { value: Schema.Unknown },
  MonthChanged: { iso: Schema.String },
});

const DayRef = Html.ref("KumoDatePicker.day", "button");
const silent = () => Component.noop;

const KumoDatePicker = Html.component({
  name: "KumoDatePicker",
  props: Schema.Struct({
    mode: Schema.optional(Schema.Literals(["single", "multiple", "range"])),
    controlled: Schema.Boolean,
    selection: Schema.Unknown,
    required: Schema.optional(Schema.Boolean),
    min: Schema.optional(Schema.Number),
    max: Schema.optional(Schema.Number),
    excludeDisabled: Schema.Boolean,
    // Matchers may hold functions.
    disabled: Schema.optional(Schema.Unknown),
    hidden: Schema.optional(Schema.Unknown),
    month: Schema.optional(Schema.String),
    initialMonth: Schema.String,
    startMonth: Schema.optional(Schema.String),
    endMonth: Schema.optional(Schema.String),
    today: Schema.String,
    numberOfMonths: Schema.Number,
    pagedNavigation: Schema.Boolean,
    showOutsideDays: Schema.Boolean,
    fixedWeeks: Schema.Boolean,
    weekStartsOn: Schema.Number,
    navLayout: Schema.optional(Schema.Literals(["around", "after"])),
    captionLayout: Schema.optional(
      Schema.Literals([
        "label",
        "dropdown",
        "dropdown-months",
        "dropdown-years",
      ]),
    ),
    hideNavigation: Schema.Boolean,
    hideWeekdays: Schema.Boolean,
    disableNavigation: Schema.Boolean,
    hasFooter: Schema.Boolean,
    className: Schema.optional(Schema.String),
    classNames: Schema.optional(Schema.Record(Schema.String, Schema.String)),
    attrs: Schema.Record(Schema.String, Schema.String),
  }),
  model: Schema.Struct({
    month: Schema.String,
    selection: Schema.Unknown,
    focused: Schema.NullOr(Schema.String),
    lastFocused: Schema.NullOr(Schema.String),
  }),
  message: Message,
  events: Events,
  slots: ["footer"],
}).make({
  init: ($) => ({
    month: $.props.initialMonth,
    selection: $.props.selection,
    focused: null,
    lastFocused: null,
  }),
  update: ($, message) => {
    const p = $.props;
    const firstMonth = fromIso(p.month ?? $.model.month);
    const navStart = p.startMonth
      ? startOfMonth(fromIso(p.startMonth))
      : undefined;
    const navEnd = p.endMonth ? startOfMonth(fromIso(p.endMonth)) : undefined;
    const selection = (
      p.controlled ? p.selection : $.model.selection
    ) as IsoSelection;
    const goToMonth = (date: Date) => {
      if (p.disableNavigation) return { month: $.model.month, iso: undefined };
      let next = startOfMonth(date);
      if (navStart && next < navStart) next = navStart;
      if (navEnd && next > navEnd) next = navEnd;
      return { month: toIso(next), iso: toIso(next) };
    };
    const changeMonth = (date: Date | undefined) => {
      if (!date) return $.set($.model);
      const { month, iso } = goToMonth(date);
      const step = $.evolve({ month });
      return iso ? step.emit(Events.MonthChanged({ iso })) : step;
    };
    const offset = p.pagedNavigation ? p.numberOfMonths : 1;
    return Message.match(message, {
      ClickedDay: ({ iso }) => {
        const date = fromIso(iso);
        const focus = $.evolve({ focused: iso });
        if (matches(date, p.disabled as Matcher)) return focus;
        const result = select(
          {
            mode: p.mode,
            required: Boolean(p.required),
            min: p.min,
            max: p.max,
            excludeDisabled: p.excludeDisabled,
            disabled: p.disabled as Matcher,
          },
          fromIsoSelection(p.mode, selection),
          date,
        );
        if (!result) return focus;
        const next = toIsoSelection(p.mode, result.value);
        return $.evolve({
          focused: iso,
          selection: p.controlled ? $.model.selection : next,
        }).emit(Events.Selected({ value: result.value }));
      },
      FocusedDay: ({ iso }) => $.evolve({ focused: iso }),
      BlurredDay: () =>
        $.evolve({ focused: null, lastFocused: $.model.focused }),
      PressedDayKey: ({ key, shift }) => {
        if ($.model.focused === null) return $.set($.model);
        const moves: Record<string, (d: Date) => Date> = {
          ArrowLeft: (d) => (shift ? addMonths(d, -1) : addDays(d, -1)),
          ArrowRight: (d) => (shift ? addMonths(d, 1) : addDays(d, 1)),
          ArrowDown: (d) => (shift ? addMonths(d, 12) : addDays(d, 7)),
          ArrowUp: (d) => (shift ? addMonths(d, -12) : addDays(d, -7)),
          PageUp: (d) => (shift ? addMonths(d, -12) : addMonths(d, -1)),
          PageDown: (d) => (shift ? addMonths(d, 12) : addMonths(d, 1)),
          Home: (d) => startOfWeek(d, p.weekStartsOn),
          End: (d) => endOfWeek(d, p.weekStartsOn),
        };
        const move = moves[key];
        if (!move) return $.set($.model);
        const after = ["ArrowRight", "ArrowDown", "PageDown", "End"].includes(
          key,
        );
        const clamp = (d: Date) => {
          if (!after && navStart && d < navStart) return navStart;
          if (after && navEnd && d > endOfMonth(navEnd))
            return endOfMonth(navEnd);
          return d;
        };
        // react-day-picker's `getNextFocus`: keeps moving past disabled and hidden days.
        let next = clamp(move(fromIso($.model.focused)));
        for (let attempt = 0; attempt < 365; attempt += 1) {
          if (
            !matches(next, p.disabled as Matcher) &&
            !matches(next, p.hidden as Matcher)
          )
            break;
          next = clamp(move(next));
        }
        const lastShown = addMonths(firstMonth, p.numberOfMonths - 1);
        const inCalendar =
          next >= startOfWeek(firstMonth, p.weekStartsOn) &&
          next <= endOfWeek(endOfMonth(lastShown), p.weekStartsOn);
        if (p.disableNavigation && !inCalendar) return $.set($.model);
        const iso = toIso(next);
        const visible =
          inCalendar &&
          (p.numberOfMonths === 1 ||
            (differenceInCalendarMonths(next, firstMonth) >= 0 &&
              differenceInCalendarMonths(next, lastShown) <= 0));
        const moved = visible ? goToMonthNoop($.model.month) : goToMonth(next);
        const step = $.evolve({ focused: iso, month: moved.month });
        return (
          moved.iso ? step.emit(Events.MonthChanged({ iso: moved.iso })) : step
        ).run(HtmlCommand.focus(DayRef.at(iso), silent));
      },
      ClickedPrevious: () =>
        changeMonth(
          previousMonthOf(firstMonth, navStart, p.disableNavigation, offset),
        ),
      ClickedNext: () =>
        changeMonth(
          nextMonthOf(
            firstMonth,
            navEnd,
            p.disableNavigation,
            offset,
            p.numberOfMonths,
          ),
        ),
      // react-day-picker's `handleMonthChange` and `handleYearChange`.
      PickedMonth: ({ month, value }) => {
        const start = fromIso(month);
        return changeMonth(new Date(start.getFullYear(), Number(value), 1));
      },
      PickedYear: ({ month, value }) => {
        const start = fromIso(month);
        return changeMonth(new Date(Number(value), start.getMonth(), 1));
      },
    });
  },
  view: (h, model) => {
    const p = h.props;
    const hasDropdowns = p.captionLayout?.startsWith("dropdown") ?? false;
    const c = kumoClassNames(p.navLayout, hasDropdowns, p.classNames);
    const firstMonth = fromIso(p.month ?? model.month);
    const navStart = p.startMonth
      ? startOfMonth(fromIso(p.startMonth))
      : undefined;
    const navEnd = p.endMonth ? startOfMonth(fromIso(p.endMonth)) : undefined;
    const offset = p.pagedNavigation ? p.numberOfMonths : 1;
    const previousMonth = previousMonthOf(
      firstMonth,
      navStart,
      p.disableNavigation,
      offset,
    );
    const nextMonth = nextMonthOf(
      firstMonth,
      navEnd,
      p.disableNavigation,
      offset,
      p.numberOfMonths,
    );
    const today = fromIso(p.today);
    const selected = fromIsoSelection(
      p.mode,
      (p.controlled ? p.selection : model.selection) as IsoSelection,
    );
    const disabledMatcher = p.disabled as Matcher | undefined;
    const hiddenMatcher = p.hidden as Matcher | undefined;
    const isInteractive = p.mode !== undefined;

    const months: Array<Date> = [];
    for (let i = 0; i < p.numberOfMonths; i += 1) {
      const month = addMonths(firstMonth, i);
      if (navEnd && month > navEnd) break;
      months.push(startOfMonth(month));
    }

    interface Day {
      readonly date: Date;
      readonly displayMonth: Date;
      readonly outside: boolean;
      readonly disabled: boolean;
      readonly hidden: boolean;
      readonly today: boolean;
    }
    const monthWeeks = months.map((month) => {
      const first = startOfWeek(month, p.weekStartsOn);
      let last = endOfWeek(endOfMonth(month), p.weekStartsOn);
      if (p.fixedWeeks) {
        const count = differenceInCalendarDays(last, first) + 1;
        if (count < 42) last = addDays(last, 42 - count);
      }
      const days: Array<Day> = [];
      for (let date = first; date <= last; date = addDays(date, 1)) {
        const outside = !isSameMonth(date, month);
        days.push({
          date,
          displayMonth: month,
          outside,
          disabled: matches(date, disabledMatcher),
          hidden:
            matches(date, hiddenMatcher) ||
            Boolean(navStart && date < navStart) ||
            Boolean(navEnd && date > endOfMonth(navEnd)) ||
            (!p.showOutsideDays && outside),
          today: isSameDay(date, today),
        });
      }
      const weeks: Array<Array<Day>> = [];
      for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
      return weeks;
    });

    // react-day-picker's `calculateFocusTarget`.
    const allDays = monthWeeks.flat(2);
    const focusable = (day: Day) =>
      !day.disabled && !day.hidden && !day.outside;
    let focusTarget: Day | undefined;
    let priority = -1;
    for (const day of allDays) {
      if (!focusable(day)) continue;
      const iso = toIso(day.date);
      if (model.focused === iso && priority < 3) {
        focusTarget = day;
        priority = 3;
      } else if (model.lastFocused === iso && priority < 2) {
        focusTarget = day;
        priority = 2;
      } else if (isSelectedIn(p.mode, selected, day.date) && priority < 1) {
        focusTarget = day;
        priority = 1;
      } else if (day.today && priority < 0) {
        focusTarget = day;
        priority = 0;
      }
    }
    focusTarget ??= allDays.find(focusable);

    const chevron = (icon: typeof CaretLeftIcon) =>
      Icon(h, icon, { size: 16, className: c.chevron }).attr(
        "aria-hidden",
        "true",
      );
    const previousButton = (extra: Record<string, string | undefined> = {}) =>
      h.button
        .attrs({
          type: "button",
          tabindex: previousMonth ? undefined : "-1",
          "aria-disabled": previousMonth ? undefined : "true",
          "aria-label": "Go to the Previous Month",
          ...extra,
        })
        .class(c.button_previous!)
        .on("click", () =>
          previousMonth ? Message.ClickedPrevious() : undefined,
        )
        .children(chevron(CaretLeftIcon));
    const nextButton = (extra: Record<string, string | undefined> = {}) =>
      h.button
        .attrs({
          type: "button",
          tabindex: nextMonth ? undefined : "-1",
          "aria-disabled": nextMonth ? undefined : "true",
          "aria-label": "Go to the Next Month",
          ...extra,
        })
        .class(c.button_next!)
        .on("click", () => (nextMonth ? Message.ClickedNext() : undefined))
        .children(chevron(CaretRightIcon));
    const nav = () =>
      h.nav
        .attrs({ "aria-label": "Navigation bar", "data-animated-nav": "true" })
        .class(c.nav!)
        .children(previousButton(), nextButton());

    const range =
      p.mode === "range" ? (selected as DateRange | undefined) : undefined;
    const weekdayStart = startOfWeek(firstMonth, p.weekStartsOn);
    const weekdays = Array.from({ length: 7 }, (_, i) =>
      addDays(weekdayStart, i),
    );

    const drawDay = (day: Day) => {
      const iso = toIso(day.date);
      const focused = !day.hidden && model.focused === iso;
      const isSelected = isSelectedIn(p.mode, selected, day.date);
      const rangeStart = Boolean(
        range?.from && range.to && isSameDay(day.date, range.from),
      );
      const rangeEnd = Boolean(
        range?.from && range.to && isSameDay(day.date, range.to),
      );
      const rangeMiddle = Boolean(
        range && rangeIncludesDate(range, day.date, true),
      );
      const modifierClasses = [
        focused && c.focused,
        day.disabled && c.disabled,
        day.hidden && c.hidden,
        day.outside && c.outside,
        day.today && c.today,
        isSelected && c.selected,
        rangeStart && c.range_start,
        rangeEnd && c.range_end,
        rangeMiddle && c.range_middle,
      ].filter(Boolean);
      const flag = (on: boolean) => (on ? "true" : undefined);
      let label = formatLong(day.date);
      if (day.today) label = `Today, ${label}`;
      if (isSelected) label = `${label}, selected`;
      return h.td
        .attrs({
          role: "gridcell",
          "aria-selected": flag(isSelected),
          "aria-label": !isInteractive && !day.hidden ? label : undefined,
          "data-day": iso,
          "data-month": day.outside ? iso.slice(0, 7) : undefined,
          "data-selected": flag(isSelected),
          "data-disabled": flag(day.disabled),
          "data-hidden": flag(day.hidden),
          "data-outside": flag(day.outside),
          "data-focused": flag(focused),
          "data-today": flag(day.today),
          "data-range-start": flag(rangeStart),
          "data-range-middle": flag(rangeMiddle),
          "data-range-end": flag(rangeEnd),
        })
        .class([c.day, ...modifierClasses].join(" "))
        .children(
          day.hidden
            ? null
            : isInteractive
              ? h.button
                  .ref(DayRef.at(iso))
                  .attrs({
                    type: "button",
                    "aria-disabled":
                      focused && day.disabled ? "true" : undefined,
                    tabindex:
                      focusTarget &&
                      toIso(focusTarget.date) === iso &&
                      focusTarget.displayMonth === day.displayMonth
                        ? "0"
                        : "-1",
                    "aria-label": label,
                  })
                  .disabled(!focused && day.disabled)
                  .class(c.day_button!)
                  .on("click", Message.ClickedDay({ iso }), {
                    preventDefault: "always",
                  })
                  .on("focus", Message.FocusedDay({ iso }))
                  .on("blur", Message.BlurredDay())
                  .on(
                    "keydown",
                    ({ key, shift }) =>
                      [
                        "ArrowLeft",
                        "ArrowRight",
                        "ArrowDown",
                        "ArrowUp",
                        "PageUp",
                        "PageDown",
                        "Home",
                        "End",
                      ].includes(key)
                        ? Message.PressedDayKey({ key, shift })
                        : undefined,
                    { preventDefault: true },
                  )
                  .children(String(day.date.getDate()))
              : String(day.date.getDate()),
        );
    };

    // react-day-picker's `Dropdown`.
    const dropdown = (
      kind: "months" | "years",
      month: Date,
      value: number,
      options: ReadonlyArray<{
        value: number;
        label: string;
        disabled: boolean;
      }>,
    ) => {
      const iso = toIso(month);
      return h.span
        .attr("data-disabled", String(p.disableNavigation))
        .class(c.dropdown_root!)
        .children(
          h.select
            .attrs({
              "aria-label":
                kind === "months" ? "Choose the Month" : "Choose the Year",
            })
            .class([c.dropdown, c[`${kind}_dropdown`]].join(" "))
            .disabled(p.disableNavigation)
            .value(String(value))
            .on("change", ({ value: next }) =>
              kind === "months"
                ? Message.PickedMonth({ month: iso, value: next })
                : Message.PickedYear({ month: iso, value: next }),
            )
            .children(
              ...options.map((option) =>
                h.option
                  .attrs({
                    value: String(option.value),
                    // React's server markup marks the chosen option.
                    selected: option.value === value ? "" : undefined,
                  })
                  .disabled(option.disabled)
                  .children(option.label),
              ),
            ),
          h.span
            .attr("aria-hidden", "true")
            .class(c.caption_label!)
            .children(
              options.find((option) => option.value === value)?.label ?? null,
              Icon(h, CaretDownIcon, { size: 16, className: c.chevron }).attr(
                "aria-hidden",
                "true",
              ),
            ),
        );
    };
    const captionDropdowns = (month: Date, caption: string) => {
      // react-day-picker's `getMonthOptions` and `getYearOptions`.
      const monthOptions = MONTHS.map((label, value) => {
        const option = new Date(month.getFullYear(), value, 1);
        return {
          value,
          label,
          disabled:
            Boolean(navStart && option < navStart) ||
            Boolean(navEnd && option > navEnd),
        };
      });
      const yearOptions: Array<{
        value: number;
        label: string;
        disabled: boolean;
      }> = [];
      if (navStart && navEnd) {
        for (
          let year = navStart.getFullYear();
          year <= navEnd.getFullYear();
          year += 1
        )
          yearOptions.push({
            value: year,
            label: String(year).padStart(4, "0"),
            disabled: false,
          });
      }
      const layout = p.captionLayout;
      return h.div.class(c.dropdowns!).children(
        layout === "dropdown" || layout === "dropdown-months"
          ? dropdown("months", month, month.getMonth(), monthOptions)
          : h.span.children(MONTHS[month.getMonth()]!),
        layout === "dropdown" || layout === "dropdown-years"
          ? dropdown("years", month, month.getFullYear(), yearOptions)
          : h.span.children(String(month.getFullYear()).padStart(4, "0")),
        h.span
          .attrs({
            role: "status",
            "aria-live": "polite",
            style:
              "border:0;clip:rect(0 0 0 0);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;width:1px;white-space:nowrap;word-wrap:normal",
          })
          .children(caption),
      );
    };

    const monthViews = months.map((month, displayIndex) => {
      const caption = formatCaption(month);
      return h.div
        .attr("data-animated-month", "true")
        .class(c.month!)
        .children(
          p.navLayout === "around" && !p.hideNavigation && displayIndex === 0
            ? previousButton({ "data-animated-button": "true" })
            : null,
          h.div
            .attr("data-animated-caption", "true")
            .class(c.month_caption!)
            .children(
              hasDropdowns
                ? captionDropdowns(month, caption)
                : h.span
                    .attrs({ role: "status", "aria-live": "polite" })
                    .class(c.caption_label!)
                    .children(caption),
            ),
          p.navLayout === "around" &&
            !p.hideNavigation &&
            displayIndex === p.numberOfMonths - 1
            ? nextButton({ "data-animated-button": "true" })
            : null,
          displayIndex === p.numberOfMonths - 1 &&
            p.navLayout === "after" &&
            !p.hideNavigation
            ? nav()
            : null,
          h.table
            .attrs({
              role: "grid",
              "aria-multiselectable":
                p.mode === "multiple" || p.mode === "range" ? "true" : "false",
              "aria-label": caption,
            })
            .class(c.month_grid!)
            .children(
              p.hideWeekdays
                ? null
                : h.thead.attr("aria-hidden", "true").children(
                    h.tr
                      .attr("data-animated-weekdays", "true")
                      .class(c.weekdays!)
                      .children(
                        ...weekdays.map((weekday) => {
                          const name = WEEKDAYS[weekday.getDay()]!;
                          return h.th
                            .attrs({ "aria-label": name, scope: "col" })
                            .class(c.weekday!)
                            .children(name.slice(0, 2));
                        }),
                      ),
                  ),
              h.tbody
                .attr("data-animated-weeks", "true")
                .class(c.weeks!)
                .children(
                  ...monthWeeks[displayIndex]!.map((week) =>
                    h.tr.class(c.week!).children(...week.map(drawDay)),
                  ),
                ),
            ),
        );
    });

    return h.div
      .attrs({
        ...p.attrs,
        "data-mode": p.mode,
        "data-required":
          p.required === undefined ? undefined : String(p.required),
        "data-multiple-months": p.numberOfMonths > 1 ? "true" : undefined,
        "data-nav-layout": p.navLayout,
      })
      .class(
        cn(
          "rdp-root",
          "w-fit rounded-xl bg-kumo-base text-sm select-none [--cell-size:--spacing(8)] [--cell-width:--spacing(9)]",
          p.classNames?.root,
          p.className,
        ),
      )
      .children(
        h.div
          .class(c.months!)
          .children(
            !p.hideNavigation && !p.navLayout ? nav() : null,
            ...monthViews,
          ),
        p.hasFooter
          ? h.div
              .attrs({ role: "status", "aria-live": "polite" })
              .class(c.footer!)
              .children(h.slots.footer)
          : null,
      );
  },
});

const goToMonthNoop = (month: string) => ({
  month,
  iso: undefined as string | undefined,
});

const previousMonthOf = (
  firstMonth: Date,
  navStart: Date | undefined,
  disableNavigation: boolean,
  offset: number,
) => {
  if (disableNavigation) return undefined;
  const month = startOfMonth(firstMonth);
  if (!navStart) return addMonths(month, -offset);
  if (differenceInCalendarMonths(month, navStart) <= 0) return undefined;
  return addMonths(month, -offset);
};

const nextMonthOf = (
  firstMonth: Date,
  navEnd: Date | undefined,
  disableNavigation: boolean,
  offset: number,
  numberOfMonths: number,
) => {
  if (disableNavigation) return undefined;
  const month = startOfMonth(firstMonth);
  if (!navEnd) return addMonths(month, offset);
  if (differenceInCalendarMonths(navEnd, firstMonth) < numberOfMonths)
    return undefined;
  return addMonths(month, offset);
};

// --- Public API -------------------------------------------------------------

interface BaseProps<M> {
  /** Instance key, needed when a parent draws more than one. */
  readonly key?: string | undefined;
  readonly className?: string | undefined;
  readonly classNames?: DatePickerClassNames | undefined;
  readonly disabled?: Matcher | ReadonlyArray<Matcher> | undefined;
  readonly hidden?: Matcher | ReadonlyArray<Matcher> | undefined;
  readonly excludeDisabled?: boolean | undefined;
  readonly month?: Date | undefined;
  readonly defaultMonth?: Date | undefined;
  readonly onMonthChange?: ((month: Date) => M | undefined) | undefined;
  readonly startMonth?: Date | undefined;
  readonly endMonth?: Date | undefined;
  readonly today?: Date | undefined;
  /** @default 1 */
  readonly numberOfMonths?: number | undefined;
  readonly pagedNavigation?: boolean | undefined;
  /** Defaults to `true` with one month, as in Kumo. */
  readonly showOutsideDays?: boolean | undefined;
  readonly fixedWeeks?: boolean | undefined;
  /** @default 0 */
  readonly weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  readonly navLayout?: "around" | "after" | undefined;
  /** Month and year dropdowns in the caption, as in react-day-picker. */
  readonly captionLayout?:
    | "label"
    | "dropdown"
    | "dropdown-months"
    | "dropdown-years"
    | undefined;
  readonly hideNavigation?: boolean | undefined;
  readonly hideWeekdays?: boolean | undefined;
  readonly disableNavigation?: boolean | undefined;
  readonly footer?: Children<M> | undefined;
  readonly id?: string | undefined;
  readonly "aria-label"?: string | undefined;
  readonly "aria-labelledby"?: string | undefined;
}

/**
 * DatePicker props. Mirrors `@cloudflare/kumo`'s `DatePickerProps`. As in
 * react-day-picker, passing `onChange` makes `selected` controlled; without
 * it, `selected` is the initial selection.
 */
export type DatePickerProps<M> = BaseProps<M> &
  (
    | {
        readonly mode: "single";
        readonly required?: boolean | undefined;
        readonly selected?: Date | undefined;
        readonly onChange?:
          | ((value: Date | undefined) => M | undefined)
          | undefined;
      }
    | {
        readonly mode: "multiple";
        readonly required?: boolean | undefined;
        readonly min?: number | undefined;
        readonly max?: number | undefined;
        readonly selected?: ReadonlyArray<Date> | undefined;
        readonly onChange?:
          | ((value: ReadonlyArray<Date> | undefined) => M | undefined)
          | undefined;
      }
    | {
        readonly mode: "range";
        readonly required?: boolean | undefined;
        readonly min?: number | undefined;
        readonly max?: number | undefined;
        readonly selected?: DateRange | undefined;
        readonly onChange?:
          | ((value: DateRange | undefined) => M | undefined)
          | undefined;
      }
  );

/**
 * Calendar for picking a day, several days or a range.
 *
 * ```ts
 * DatePicker(h, { mode: "single", selected: model.day, onChange: (day) => Msg.PickedDay({ day }) })
 * ```
 */
export const DatePicker = <M>(h: Html.H<M>, props: DatePickerProps<M>) => {
  const numberOfMonths = props.numberOfMonths ?? 1;
  const today = props.today ?? new Date();
  const attrs: Record<string, string> = {};
  for (const name of ["id", "aria-label", "aria-labelledby"] as const) {
    const value = props[name];
    if (value !== undefined) attrs[name] = value;
  }
  const initial = props.month ?? props.defaultMonth ?? today;
  // react-day-picker's `getNavMonths`: a year dropdown spans 100 years.
  const hasYearDropdown =
    props.captionLayout === "dropdown" ||
    props.captionLayout === "dropdown-years";
  const navEnd = props.endMonth
    ? startOfMonth(props.endMonth)
    : hasYearDropdown
      ? new Date(today.getFullYear(), 11, 1)
      : undefined;
  const navStart = props.startMonth
    ? startOfMonth(props.startMonth)
    : hasYearDropdown
      ? new Date(today.getFullYear() - 100, 0, 1)
      : undefined;
  let initialMonth = startOfMonth(initial);
  if (
    navEnd &&
    differenceInCalendarMonths(navEnd, initialMonth) < numberOfMonths - 1
  ) {
    initialMonth = addMonths(navEnd, -(numberOfMonths - 1));
  }
  if (navStart && differenceInCalendarMonths(initialMonth, navStart) < 0)
    initialMonth = navStart;
  const range = props as { min?: number; max?: number };
  return (KumoDatePicker as any)(h, {
    key: props.key ?? hintKey(scopedHint(h, "date-picker", props.id)),
    props: {
      mode: props.mode,
      controlled: props.onChange !== undefined,
      selection: toIsoSelection(props.mode, props.selected),
      ...(props.required !== undefined ? { required: props.required } : {}),
      ...(range.min !== undefined ? { min: range.min } : {}),
      ...(range.max !== undefined ? { max: range.max } : {}),
      excludeDisabled: Boolean(props.excludeDisabled),
      ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
      ...(props.hidden !== undefined ? { hidden: props.hidden } : {}),
      ...(props.month !== undefined
        ? { month: toIso(startOfMonth(props.month)) }
        : {}),
      initialMonth: toIso(initialMonth),
      ...(navStart ? { startMonth: toIso(navStart) } : {}),
      ...(navEnd ? { endMonth: toIso(navEnd) } : {}),
      today: toIso(today),
      numberOfMonths,
      pagedNavigation: Boolean(props.pagedNavigation),
      showOutsideDays: props.showOutsideDays ?? numberOfMonths === 1,
      fixedWeeks: Boolean(props.fixedWeeks),
      weekStartsOn: props.weekStartsOn ?? 0,
      ...(props.navLayout !== undefined ? { navLayout: props.navLayout } : {}),
      ...(props.captionLayout !== undefined
        ? { captionLayout: props.captionLayout }
        : {}),
      hideNavigation: Boolean(props.hideNavigation),
      hideWeekdays: Boolean(props.hideWeekdays),
      disableNavigation: Boolean(props.disableNavigation),
      hasFooter: Boolean(props.footer),
      ...(props.className !== undefined ? { className: props.className } : {}),
      ...(props.classNames !== undefined
        ? { classNames: props.classNames }
        : {}),
      attrs,
    },
    slots: { footer: (props.footer ?? null) as any },
    onEmit: {
      Selected: ({ value }: { value: unknown }) =>
        (props.onChange as ((value: unknown) => M | undefined) | undefined)?.(
          value,
        ),
      MonthChanged: ({ iso }: { iso: string }) =>
        props.onMonthChange?.(fromIso(iso)),
    },
  });
};
