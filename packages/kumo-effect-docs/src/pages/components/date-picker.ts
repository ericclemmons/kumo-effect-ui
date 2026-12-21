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
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          highlight(
            "tsx",
            `import {
  DatePicker,
  type DateRange,
} from "@cloudflare/kumo/components/date-picker";`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        ...d.jsxP(
          "DatePicker supports three selection modes: `single`, `multiple`, and `range`.",
        ),
        d.code(
          highlight(
            "tsx",
            `import { useState } from "react";
import { DatePicker } from "@cloudflare/kumo";

export default function Example() {
  const [date, setDate] = useState<Date>();

  return <DatePicker mode="single" selected={date} onChange={setDate} />;
}`,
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
        ...d.jsxP(
          "Select a continuous range of dates. Works well with `numberOfMonths={2}` for a\nside-by-side view. Multi-month views hide dates outside each month so dates are\nnot duplicated between panels. Set `showOutsideDays` to display them.",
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
        ...d.jsxP(
          'Set `captionLayout="dropdown"` to jump straight to a month and year. Use\n`startMonth` and `endMonth` to bound the years.',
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
          highlight(
            "tsx",
            `import { useState } from "react";
import { DatePicker, Popover, Button } from "@cloudflare/kumo";
import { CalendarDotsIcon } from "@phosphor-icons/react";

export function DatePickerDropdown() {
  const [date, setDate] = useState<Date>();

  return (
    <Popover>
      <Popover.Trigger
        render={<Button variant="outline" icon={CalendarDotsIcon} />}
      >
        {date ? date.toLocaleDateString() : "Pick a date"}
      </Popover.Trigger>
      <Popover.Content className="p-3">
        <DatePicker
          mode="single"
          selected={date}
          onChange={(d) => setDate(d)}
        />
      </Popover.Content>
    </Popover>
  );
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        h.p,
        h.p.children("DatePicker forwards all props to"),
        h.a
          .attrs({
            href: "https://daypicker.dev/api/interfaces/PropsBase",
            target: "_blank",
            rel: "noopener noreferrer",
          })
          .children(h.p.children("react-day-picker")),
        h.p.children(". Key props include:"),
        h.p,
        PropsTable(h, {
          documentedProps: {
            mode: {
              type: '"single" | "multiple" | "range"',
              description: "Selection mode.",
              required: true,
            },
            selected: {
              type: "Date | Date[] | DateRange",
              description:
                "Currently selected date or dates, depending on mode.",
            },
            onChange: {
              type: 'DatePickerProps["onChange"]',
              description:
                "Called when the selection changes. The callback type depends on mode.",
            },
            numberOfMonths: {
              type: "number",
              default: "1",
              description: "Number of months to display.",
            },
            disabled: {
              type: "Matcher | Matcher[]",
              description: "Dates that cannot be selected.",
            },
            min: {
              type: "number",
              description: "Minimum selection size in multiple or range mode.",
            },
            max: {
              type: "number",
              description: "Maximum selection size in multiple or range mode.",
            },
            footer: {
              type: "ReactNode",
              description: "Content rendered below the calendar.",
            },
            locale: {
              type: "Locale",
              description: "date-fns locale for internationalization.",
            },
            className: {
              type: "string",
              description: "Additional CSS classes.",
            },
          },
        }),
        h.p.class("mt-4 text-kumo-subtle text-sm"),
        h.p.children("See the"),
        h.a
          .attrs({
            href: "https://daypicker.dev/docs",
            target: "_blank",
            rel: "noopener noreferrer",
          })
          .children(h.p.children("react-day-picker documentation")),
        h.p.children("for the full API."),
        h.p,
        d.h3("Differences from react-day-picker"),
        ...d.jsxP(
          "For consistency with other Kumo form components, DatePicker uses `onChange` instead of react-day-picker’s `onSelect`.\nFull type inference is preserved — TypeScript will correctly narrow the callback signature based on the `mode` prop.",
        ),
      ]),
    ];
  },
});
