// Port of kumo-docs-astro/src/components/demos/DatePickerDemo.tsx.
import { Button, DatePicker, Popover, textRuns } from "@kumo-effect/kumo";
import { CalendarDotsIcon } from "@kumo-effect/kumo/icons/CalendarDots";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const NullableTime = Schema.NullOr(Schema.Number);
const toDate = (time: number | null) =>
  time === null ? undefined : new Date(time);

const SingleMessage = UiSchema.TaggedEnum({ Picked: { time: Schema.Number } });

const DatePickerSingle = Html.component({
  name: "DatePickerSingleDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ date: NullableTime }),
  message: SingleMessage,
}).make({
  init: () => ({ date: null }),
  update: ($, message) =>
    SingleMessage.match(message, {
      Picked: ({ time }) => $.evolve({ date: time }),
    }),
  view: (h, model) => {
    const date = toDate(model.date);
    return h.div.class("flex flex-col gap-4").children(
      DatePicker(h, {
        className: "p-3",
        mode: "single",
        selected: date,
        onChange: (d) =>
          d ? SingleMessage.Picked({ time: d.getTime() }) : undefined,
      }),
      h.p
        .class("text-sm text-kumo-subtle")
        .children(
          textRuns(
            h,
            "date-picker-single-status",
            "Selected: ",
            date ? date.toLocaleDateString() : "None",
          ),
        ),
    );
  },
});

/**
 * Single date selection.
 */
export const DatePickerSingleDemo = <M>(h: Html.H<M>, key?: string) =>
  (DatePickerSingle as any)(h, key === undefined ? {} : { key });

const MultipleMessage = UiSchema.TaggedEnum({
  Picked: { times: Schema.NullOr(Schema.Array(Schema.Number)) },
});

const DatePickerMultiple = Html.component({
  name: "DatePickerMultipleDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ dates: Schema.NullOr(Schema.Array(Schema.Number)) }),
  message: MultipleMessage,
}).make({
  init: () => ({ dates: null }),
  update: ($, message) =>
    MultipleMessage.match(message, {
      Picked: ({ times }) => $.evolve({ dates: times }),
    }),
  view: (h, model) =>
    h.div.class("flex flex-col gap-4").children(
      DatePicker(h, {
        className: "p-3",
        mode: "multiple",
        selected: model.dates?.map((time) => new Date(time)),
        onChange: (dates) =>
          MultipleMessage.Picked({
            times: dates ? dates.map((d) => d.getTime()) : null,
          }),
        max: 5,
      }),
      h.p
        .class("text-sm text-kumo-subtle")
        .children(
          textRuns(
            h,
            "date-picker-multiple-status",
            "Selected: ",
            model.dates?.length ?? 0,
            " date(s)",
          ),
        ),
    ),
});

/**
 * Multiple date selection with a maximum of 5 dates.
 */
export const DatePickerMultipleDemo = <M>(h: Html.H<M>) =>
  (DatePickerMultiple as any)(h, {});

const RangeMessage = UiSchema.TaggedEnum({
  Picked: { from: NullableTime, to: NullableTime },
});

const DatePickerRange = Html.component({
  name: "DatePickerRangeDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ from: NullableTime, to: NullableTime }),
  message: RangeMessage,
}).make({
  init: () => ({ from: null, to: null }),
  update: ($, message) =>
    RangeMessage.match(message, {
      Picked: ({ from, to }) => $.set({ from, to }),
    }),
  view: (h, model) => {
    const from = toDate(model.from);
    const to = toDate(model.to);
    return h.div.class("flex flex-col gap-4").children(
      DatePicker(h, {
        className: "p-3",
        mode: "range",
        selected: from || to ? { from, to } : undefined,
        onChange: (range) =>
          RangeMessage.Picked({
            from: range?.from?.getTime() ?? null,
            to: range?.to?.getTime() ?? null,
          }),
        numberOfMonths: 2,
      }),
      h.p
        .class("text-sm text-kumo-subtle")
        .children(
          textRuns(
            h,
            "date-picker-range-status",
            "Range:",
            " ",
            from
              ? `${from.toLocaleDateString()} - ${to?.toLocaleDateString() ?? "..."}`
              : "None",
          ),
        ),
    );
  },
});

/**
 * Date range selection with two months displayed.
 */
export const DatePickerRangeDemo = <M>(h: Html.H<M>) =>
  (DatePickerRange as any)(h, {});

/**
 * Date range with minimum 3 nights and maximum 7 nights.
 */
export const DatePickerRangeMinMaxDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    DatePicker(h, {
      key: "range-min-max",
      className: "p-3",
      mode: "range",
      min: 3,
      max: 7,
      footer: h.span
        .class("text-xs text-kumo-subtle")
        .children("Select 3-7 nights"),
    }),
  );

const DatePickerDropdownCaption = Html.component({
  name: "DatePickerDropdownCaptionDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ date: NullableTime }),
  message: SingleMessage,
}).make({
  init: () => ({ date: null }),
  update: ($, message) =>
    SingleMessage.match(message, {
      Picked: ({ time }) => $.evolve({ date: time }),
    }),
  view: (h, model) =>
    DatePicker(h, {
      className: "p-3",
      mode: "single",
      selected: toDate(model.date),
      onChange: (d) =>
        d ? SingleMessage.Picked({ time: d.getTime() }) : undefined,
      captionLayout: "dropdown",
      startMonth: new Date(2020, 0),
      endMonth: new Date(2030, 11),
    }),
});

/**
 * Month and year dropdowns for jumping straight to a date.
 */
export const DatePickerDropdownCaptionDemo = <M>(h: Html.H<M>) =>
  (DatePickerDropdownCaption as any)(h, {});

const DatePickerPopover = Html.component({
  name: "DatePickerPopoverDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ date: NullableTime }),
  message: SingleMessage,
}).make({
  init: () => ({ date: null }),
  update: ($, message) =>
    SingleMessage.match(message, {
      Picked: ({ time }) => $.evolve({ date: time }),
    }),
  view: (h, model) => {
    const date = toDate(model.date);
    return Popover.Root(h, {
      key: "date-picker-popover",
      children: (popover) => [
        Popover.Trigger(h, popover, {
          render: Button(h, {
            variant: "outline",
            icon: CalendarDotsIcon,
            children: date ? date.toLocaleDateString() : "Pick a date",
          }),
        }),
        Popover.Content(h, popover, {
          className: "p-3",
          children: DatePicker(h, {
            mode: "single",
            selected: date,
            onChange: (d) =>
              d ? SingleMessage.Picked({ time: d.getTime() }) : undefined,
          }),
        }),
      ],
    });
  },
});

/**
 * Date picker composed with a Popover for dropdown behavior.
 */
export const DatePickerPopoverDemo = <M>(h: Html.H<M>) =>
  (DatePickerPopover as any)(h, {});

const formatRange = (from: Date | undefined, to: Date | undefined) => {
  if (!from) return "Select dates";
  if (!to) return from.toLocaleDateString();
  return `${from.toLocaleDateString()} – ${to.toLocaleDateString()}`;
};

const DatePickerRangePopover = Html.component({
  name: "DatePickerRangePopoverDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ from: NullableTime, to: NullableTime }),
  message: RangeMessage,
}).make({
  init: () => ({ from: null, to: null }),
  update: ($, message) =>
    RangeMessage.match(message, {
      Picked: ({ from, to }) => $.set({ from, to }),
    }),
  view: (h, model) => {
    const from = toDate(model.from);
    const to = toDate(model.to);
    return Popover.Root(h, {
      key: "date-picker-range-popover",
      children: (popover) => [
        Popover.Trigger(h, popover, {
          render: Button(h, {
            variant: "outline",
            icon: CalendarDotsIcon,
            children: formatRange(from, to),
          }),
        }),
        Popover.Content(h, popover, {
          className: "p-3",
          children: DatePicker(h, {
            mode: "range",
            selected: from || to ? { from, to } : undefined,
            onChange: (range) =>
              RangeMessage.Picked({
                from: range?.from?.getTime() ?? null,
                to: range?.to?.getTime() ?? null,
              }),
            numberOfMonths: 2,
          }),
        }),
      ],
    });
  },
});

/**
 * Date range picker composed with a Popover for dropdown behavior.
 */
export const DatePickerRangePopoverDemo = <M>(h: Html.H<M>) =>
  (DatePickerRangePopover as any)(h, {});

const PresetsMessage = UiSchema.TaggedEnum({
  Picked: { from: NullableTime, to: NullableTime },
  ClickedPreset: { from: Schema.Number, to: Schema.Number },
  ChangedMonth: { time: Schema.Number },
});

const DAY_MS = 24 * 60 * 60 * 1000;

const DatePickerRangeWithPresets = Html.component({
  name: "DatePickerRangeWithPresetsDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({
    from: NullableTime,
    to: NullableTime,
    month: Schema.Number,
  }),
  message: PresetsMessage,
}).make({
  init: () => ({ from: null, to: null, month: Date.now() }),
  update: ($, message) =>
    PresetsMessage.match(message, {
      Picked: ({ from, to }) => $.evolve({ from, to }),
      ClickedPreset: ({ from, to }) => $.evolve({ from, to, month: from }),
      ChangedMonth: ({ time }) => $.evolve({ month: time }),
    }),
  view: (h, model) => {
    const from = toDate(model.from);
    const to = toDate(model.to);
    const today = new Date();

    const presets = [
      { label: "Today", range: { from: today, to: today } },
      {
        label: "Last 7 days",
        range: { from: new Date(today.getTime() - 6 * DAY_MS), to: today },
      },
      {
        label: "Last 30 days",
        range: { from: new Date(today.getTime() - 29 * DAY_MS), to: today },
      },
      {
        label: "Last 90 days",
        range: { from: new Date(today.getTime() - 89 * DAY_MS), to: today },
      },
      {
        label: "This month",
        range: {
          from: new Date(today.getFullYear(), today.getMonth(), 1),
          to: new Date(today.getFullYear(), today.getMonth() + 1, 0),
        },
      },
      {
        label: "Last month",
        range: {
          from: new Date(today.getFullYear(), today.getMonth() - 1, 1),
          to: new Date(today.getFullYear(), today.getMonth(), 0),
        },
      },
    ];

    const isPresetActive = (preset: { range: { from: Date; to: Date } }) =>
      !!from &&
      !!to &&
      from.toDateString() === preset.range.from.toDateString() &&
      to.toDateString() === preset.range.to.toDateString();

    return Popover.Root(h, {
      key: "date-picker-range-presets",
      children: (popover) => [
        Popover.Trigger(h, popover, {
          render: Button(h, {
            variant: "outline",
            icon: CalendarDotsIcon,
            children: formatRange(from, to),
          }),
        }),
        Popover.Content(h, popover, {
          className: "p-0",
          children: h.div.class("flex").children(
            h.div
              .class(
                "flex flex-col gap-1 border-r border-kumo-hairline p-2 text-sm",
              )
              .children(
                ...presets.map((preset) =>
                  h.button
                    .attr("type", "button")
                    .on(
                      "click",
                      PresetsMessage.ClickedPreset({
                        from: preset.range.from.getTime(),
                        to: preset.range.to.getTime(),
                      }),
                    )
                    .class(
                      `rounded-md px-3 py-1.5 text-left whitespace-nowrap ${
                        isPresetActive(preset)
                          ? "bg-kumo-contrast text-kumo-inverse"
                          : "text-kumo-subtle hover:bg-kumo-control"
                      }`,
                    )
                    .children(preset.label),
                ),
              ),
            h.div.class("p-3").children(
              DatePicker(h, {
                mode: "range",
                selected: from || to ? { from, to } : undefined,
                onChange: (range) =>
                  PresetsMessage.Picked({
                    from: range?.from?.getTime() ?? null,
                    to: range?.to?.getTime() ?? null,
                  }),
                month: new Date(model.month),
                onMonthChange: (month) =>
                  PresetsMessage.ChangedMonth({ time: month.getTime() }),
                numberOfMonths: 2,
              }),
            ),
          ),
        }),
      ],
    });
  },
});

/**
 * Date range picker with preset options in a popover.
 */
export const DatePickerRangeWithPresetsDemo = <M>(h: Html.H<M>) =>
  (DatePickerRangeWithPresets as any)(h, {});

const DisabledMessage = UiSchema.TaggedEnum({
  Picked: { times: Schema.NullOr(Schema.Array(Schema.Number)) },
});

const DatePickerDisabledWithFooter = Html.component({
  name: "DatePickerDisabledWithFooterDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ dates: Schema.NullOr(Schema.Array(Schema.Number)) }),
  message: DisabledMessage,
}).make({
  init: () => ({ dates: null }),
  update: ($, message) =>
    DisabledMessage.match(message, {
      Picked: ({ times }) => $.evolve({ dates: times }),
    }),
  view: (h, model) => {
    const today = new Date();

    // Example: some dates are already used/unavailable
    const unavailableDates = [
      new Date(today.getFullYear(), today.getMonth(), 5),
      new Date(today.getFullYear(), today.getMonth(), 12),
      new Date(today.getFullYear(), today.getMonth(), 18),
      new Date(today.getFullYear(), today.getMonth(), 25),
    ];

    const selectedCount = model.dates?.length ?? 0;
    const maxDays = 5;

    return DatePicker(h, {
      className: "p-3",
      mode: "multiple",
      selected: model.dates?.map((time) => new Date(time)),
      onChange: (dates) =>
        DisabledMessage.Picked({
          times: dates ? dates.map((d) => d.getTime()) : null,
        }),
      max: maxDays,
      disabled: unavailableDates,
      fixedWeeks: true,
      footer: h.p
        .class("w-full pt-2 text-xs text-kumo-subtle")
        .children(
          textRuns(
            h,
            "date-picker-disabled-footer",
            selectedCount,
            "/",
            maxDays,
            " days selected. Grayed dates are unavailable.",
          ),
        ),
    });
  },
});

/**
 * Date picker with disabled dates and a footer showing usage limits.
 */
export const DatePickerDisabledWithFooterDemo = <M>(h: Html.H<M>) =>
  (DatePickerDisabledWithFooter as any)(h, {});
