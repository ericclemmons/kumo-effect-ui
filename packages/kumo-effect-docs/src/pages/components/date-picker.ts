// Port of kumo-docs-astro/src/pages/components/date-picker.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  DatePickerDisabledWithFooterDemo,
  DatePickerDropdownCaptionDemo,
  DatePickerMultipleDemo,
  DatePickerPopoverDemo,
  DatePickerRangeDemo,
  DatePickerRangeMinMaxDemo,
  DatePickerRangePopoverDemo,
  DatePickerRangeWithPresetsDemo,
  DatePickerSingleDemo,
} from "../../demos/DatePickerDemo.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "date-picker",
  title: "DatePicker",
  description:
    "A date selection calendar supporting single, multiple, and range selection modes.",
  sourceFile: "components/date-picker",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("DatePickerSingleDemo"),
          children: [DatePickerSingleDemo(h, "hero")],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { DatePicker, type DateRange } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { DatePicker, type DateRange } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        ...d.jsxP(
          "DatePicker supports three selection modes: `single`, `multiple`, and `range`.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { DatePicker } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({ Picked: { time: Schema.Number } });

export const Example = Html.component({
  name: "Example",
  props: Schema.Struct({}),
  model: Schema.Struct({ date: Schema.NullOr(Schema.Number) }),
  message: Message,
}).make({
  init: () => ({ date: null }),
  update: ($, message) =>
    Message.match(message, {
      Picked: ({ time }) => $.set({ date: time }),
    }),
  view: (h, { date }) =>
    DatePicker(h, {
      mode: "single",
      selected: date === null ? undefined : new Date(date),
      onChange: (d) => (d ? Message.Picked({ time: d.getTime() }) : undefined),
    }),
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Single Date Selection"),
        d.p("Select a single date. The most common use case for date pickers."),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerSingleDemo"),
          key: "DatePickerSingleDemo-2",
          children: [DatePickerSingleDemo(h)],
        }),

        d.h3("Multiple Date Selection"),
        ...d.jsxP(
          "Select multiple individual dates. Use `max` to limit the number of selections.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerMultipleDemo"),
          children: [DatePickerMultipleDemo(h)],
        }),

        d.h3("Date Range Selection"),
        ...d.effectJsxP(
          "Select a continuous range of dates. Works well with `numberOfMonths: 2` for a\nside-by-side view. Multi-month views hide dates outside each month so dates are\nnot duplicated between panels. Set `showOutsideDays` to display them.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerRangeDemo"),
          children: [DatePickerRangeDemo(h)],
        }),

        d.h3("Range with Min/Max Constraints"),
        d.p(
          "Constrain the range length using `min` and `max` props (in days/nights).",
        ),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerRangeMinMaxDemo"),
          children: [DatePickerRangeMinMaxDemo(h)],
        }),

        d.h3("Month and Year Dropdowns"),
        ...d.effectJsxP(
          'Set `captionLayout: "dropdown"` to jump straight to a month and year. Use\n`startMonth` and `endMonth` to bound the years.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerDropdownCaptionDemo"),
          children: [DatePickerDropdownCaptionDemo(h)],
        }),

        d.h3("With Popover"),
        h.p,
        h.p.children(
          "Compose with the ",
          h.a.attr("href", "/components/popover").children("Popover"),
          " component to create a dropdown\ndate picker.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DatePickerPopoverDemo"),
          children: [DatePickerPopoverDemo(h)],
        }),

        d.h3("Date Range with Popover"),
        d.p("A date range picker in a popover with two months displayed."),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerRangePopoverDemo"),
          children: [DatePickerRangePopoverDemo(h)],
        }),

        d.h3("Date Range with Presets"),
        d.p("Combine the date picker with preset options for quick selection."),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerRangeWithPresetsDemo"),
          children: [DatePickerRangeWithPresetsDemo(h)],
        }),

        d.h3("Disabled Dates with Usage Limits"),
        ...d.jsxP(
          "Use the `disabled` prop to make certain dates unselectable,\nand `footer` to display usage information.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("DatePickerDisabledWithFooterDemo"),
          children: [DatePickerDisabledWithFooterDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Full Popover Example"),
        d.p(
          "Here’s a complete example showing how to compose DatePicker with Popover:",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Button, DatePicker, Popover } from "@kumo-effect/kumo";
import { CalendarDotsIcon } from "@kumo-effect/kumo/icons/CalendarDots";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({ Picked: { time: Schema.Number } });

export const DatePickerDropdown = Html.component({
  name: "DatePickerDropdown",
  props: Schema.Struct({}),
  model: Schema.Struct({ date: Schema.NullOr(Schema.Number) }),
  message: Message,
}).make({
  init: () => ({ date: null }),
  update: ($, message) =>
    Message.match(message, {
      Picked: ({ time }) => $.set({ date: time }),
    }),
  view: (h, model) => {
    const date = model.date === null ? undefined : new Date(model.date);
    return Popover.Root(h, {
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
            onChange: (d) => (d ? Message.Picked({ time: d.getTime() }) : undefined),
          }),
        }),
      ],
    });
  },
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        h.p,
        effectOnly(
          h.p.children(
            "DatePicker redraws the calendar of react-day-picker 9 and takes most of the props of",
          ),
        ),
        h.a
          .attrs({
            href: "https://daypicker.dev/api/interfaces/PropsBase",
            target: "_blank",
            rel: "noopener noreferrer",
          })
          .children(h.p.children("react-day-picker")),
        effectOnly(
          h.p.children(
            ", with callbacks that return messages. Key props include:",
          ),
        ),
        h.p,
        effectOnly(
          PropsTable(h, {
            documentedProps: {
              mode: {
                type: '"single" | "multiple" | "range"',
                description: "Selection mode.",
                required: true,
              },
              selected: {
                type: "Date | ReadonlyArray<Date> | DateRange",
                description:
                  "Selected date or dates, depending on mode. Controlled when `onChange` is set; otherwise the initial selection.",
              },
              onChange: {
                type: "(value) => M | undefined",
                description:
                  "Returns the message to send when the selection changes. The value's type depends on mode.",
              },
              numberOfMonths: {
                type: "number",
                default: "1",
                description: "Number of months to display.",
              },
              disabled: {
                type: "Matcher | ReadonlyArray<Matcher>",
                description: "Dates that cannot be selected.",
              },
              min: {
                type: "number",
                description:
                  "Minimum selection size in multiple or range mode.",
              },
              max: {
                type: "number",
                description:
                  "Maximum selection size in multiple or range mode.",
              },
              footer: {
                type: "Children<M>",
                description: "Content rendered below the calendar.",
              },
              captionLayout: {
                type: '"label" | "dropdown" | "dropdown-months" | "dropdown-years"',
                description: "Month and year dropdowns in the caption.",
              },
              className: {
                type: "string",
                description: "Additional CSS classes.",
              },
            },
          }),
        ),
        h.p.class("mt-4 text-kumo-subtle text-sm"),
        h.p.children("See the"),
        h.a
          .attrs({
            href: "https://daypicker.dev/docs",
            target: "_blank",
            rel: "noopener noreferrer",
          })
          .children(h.p.children("react-day-picker documentation")),
        effectOnly(
          h.p.children(
            "for what each prop does. Not ported: locales (labels are en-US), week numbers, custom components and formatters, time zones and RTL.",
          ),
        ),
        h.p,
        d.h3("Differences from react-day-picker"),
        ...d.effectJsxP(
          "For consistency with other Kumo form components, DatePicker uses `onChange` instead of react-day-picker’s `onSelect`, and it returns the message to send.\nTypeScript narrows the value `onChange` receives based on the `mode` prop. Days are local dates.",
        ),
      ]),
    ];
  },
});
