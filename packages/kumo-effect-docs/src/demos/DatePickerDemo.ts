// Port of kumo-docs-astro/src/components/demos/DatePickerDemo.tsx.
import { DatePicker } from "@kumo-effect/kumo";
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
        .children(`Selected: ${date ? date.toLocaleDateString() : "None"}`),
    );
  },
});

/**
 * Single date selection.
 */
export const DatePickerSingleDemo = <M>(h: Html.H<M>) =>
  (DatePickerSingle as any)(h, {});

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
        .children(`Selected: ${model.dates?.length ?? 0} date(s)`),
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
          "Range: ",
          from
            ? `${from.toLocaleDateString()} - ${to?.toLocaleDateString() ?? "..."}`
            : "None",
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
      className: "p-3",
      mode: "range",
      min: 3,
      max: 7,
      footer: "Select 3-7 nights",
    }),
  );

/**
 * Month and year dropdowns for jumping straight to a date.
 */
export const DatePickerDropdownCaptionDemo = <M>(h: Html.H<M>) =>
  DatePicker(h, {
    className: "p-3",
    mode: "single",
    startMonth: new Date(2020, 0),
    endMonth: new Date(2030, 11),
  });

// TODO: DatePickerPopoverDemo needs Popover (not ported yet)

// TODO: DatePickerRangePopoverDemo needs Popover (not ported yet)

// TODO: DatePickerRangeWithPresetsDemo needs Popover (not ported yet)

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
      footer: `${selectedCount}/${maxDays} days selected. Grayed dates are unavailable.`,
    });
  },
});

/**
 * Date picker with disabled dates and a footer showing usage limits.
 */
export const DatePickerDisabledWithFooterDemo = <M>(h: Html.H<M>) =>
  (DatePickerDisabledWithFooter as any)(h, {});
