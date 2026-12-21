// Port of kumo-docs-astro/src/pages/components/table.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  TableBasicDemo,
  TableCompactStickyDemo,
  TableFixedLayoutDemo,
  TableFullDemo,
  TableSelectedRowDemo,
  TableStickyColumnDemo,
  TableWithCheckboxDemo,
  TableWithCompactHeaderDemo,
} from "../../demos/TableDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "table",
  title: "Table",
  description:
    "A table component for displaying tabular data with support for selection, row variants, and column sizing.",
  sourceFile: "components/table",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("TableBasicDemo"),
          children: [TableBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Table } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Table } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { LayerCard, Table } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "p-0",
    children: Table(h, {
      children: [
        Table.Header(h, {
          children: Table.Row(h, {
            children: [
              Table.Head(h, { children: "Name" }),
              Table.Head(h, { children: "Email" }),
              Table.Head(h, { children: "Role" }),
            ],
          }),
        }),
        Table.Body(h, {
          children: Table.Row(h, {
            children: [
              Table.Cell(h, { children: "John Doe" }),
              Table.Cell(h, { children: "john@example.com" }),
              Table.Cell(h, { children: "Admin" }),
            ],
          }),
        }),
      ],
    }),
  });`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("With Checkboxes"),
        ...d.effectJsxP(
          "Add row selection with `Table.CheckHead` and `Table.CheckCell`. Both take\n`onCheckedChange`, which gets the new checked state and returns a message,\nlike the underlying `Checkbox`. Give each `Table.CheckCell` the row's `key`.",
        ),
        ...d.effectJsxP(
          "The older `onValueChange` prop still works but is deprecated and will be\nremoved in a future major version. Migrate by renaming the prop:",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Before (deprecated)
Table.CheckCell(h, {
  key: id,
  onValueChange: () => Message.ToggledRow({ id }),
});

// After
Table.CheckCell(h, {
  key: id,
  onCheckedChange: () => Message.ToggledRow({ id }),
});

// There are no event details: the handler gets the checked state only
Table.CheckCell(h, {
  key: id,
  onCheckedChange: (checked) => Message.CheckedRow({ id, checked }),
});`,
            ),
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableWithCheckboxDemo"),
          children: [TableWithCheckboxDemo(h)],
        }),

        d.h3("Compact Header"),
        ...d.jsxP(
          'Use `variant="compact"` on `Table.Header` for a more condensed header style.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableWithCompactHeaderDemo"),
          children: [TableWithCompactHeaderDemo(h)],
        }),

        d.h3("Selected Row"),
        d.p(
          'Use `variant="selected"` on `Table.Row` to highlight selected rows.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableSelectedRowDemo"),
          children: [TableSelectedRowDemo(h)],
        }),

        d.h3("Fixed Layout with Column Sizes"),
        ...d.jsxP(
          'For precise control over column widths, set `layout="fixed"` and use\n`colgroup` with `col` elements.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableFixedLayoutDemo"),
          children: [TableFixedLayoutDemo(h)],
        }),

        d.h3("Sticky Column"),
        ...d.jsxP(
          'Pin a column to the left or right edge of the scroll container with\n`sticky="left"` or `sticky="right"` on `Table.Head` and `Table.Cell`. The\ncomponent automatically adds an opaque background and gradient fade. Wrap the\ntable in an `overflow-x-auto` container.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableStickyColumnDemo"),
          children: [TableStickyColumnDemo(h)],
        }),

        d.h3("Compact Header with Sticky Column"),
        d.p(
          'Combining `variant="compact"` on `Table.Header` with `sticky` columns.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableCompactStickyDemo"),
          children: [TableCompactStickyDemo(h)],
        }),

        d.h3("Full Example"),
        ...d.jsxP(
          "Complete table with checkboxes, badges, action buttons, and fixed column\nwidths.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableFullDemo"),
          children: [TableFullDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Table"),
        d.p("Root table component. Renders a semantic `<table>` element."),
        PropsTable(h, { component: "Table", effect: effectProps("Table") }),

        d.h3("Table.Header"),
        d.p(
          "Table header section. Renders `<thead>`. Set `sticky` to pin the header row to the top of the scroll container.",
        ),

        d.h3("Table.Body"),
        d.p("Table body section. Renders `<tbody>`."),

        d.h3("Table.Row"),
        d.p('Table row. Supports `variant="selected"` for highlighting.'),
        PropsTable(h, {
          component: "Table.Row",
          effect: effectProps("Table.Row"),
        }),

        d.h3("Table.Head"),
        d.p(
          'Header cell. Renders `<th>`. Accepts `sticky="left"` or `sticky="right"` to pin the column.',
        ),

        d.h3("Table.Cell"),
        d.p(
          'Body cell. Renders `<td>`. Accepts `sticky="left"` or `sticky="right"` to pin the column.',
        ),

        d.h3("Table.CheckHead"),
        d.p("Header cell with checkbox for “select all” functionality."),
        PropsTable(h, {
          component: "Table.CheckHead",
          effect: effectProps("Table.CheckHead"),
        }),

        d.h3("Table.CheckCell"),
        d.p("Body cell with checkbox for row selection."),
        PropsTable(h, {
          component: "Table.CheckCell",
          effect: effectProps("Table.CheckCell"),
        }),

        d.h3("Table.ResizeHandle"),
        ...d.effectJsxP(
          "Column resize handle. It only draws the handle: it takes no event handlers,\nso drag-to-resize isn't ported.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("TanStack Table Integration"),
        h.p,
        effectOnly(
          h.p.children(
            "For sorting and filtering, keep the state in your model and draw the rows yourself. ",
            h.a
              .attrs({
                href: "https://tanstack.com/table",
                class: "text-kumo-link hover:underline",
                target: "_blank",
                rel: "noopener noreferrer",
              })
              .children("TanStack Table"),
            "’s React adapter doesn’t apply to Effect UI.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Table } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Person = Schema.Struct({ name: Schema.String, email: Schema.String });

const Message = UiSchema.TaggedEnum({ ClickedSort: {} });

export const DataTable = Html.component({
  name: "DataTable",
  props: Schema.Struct({ people: Schema.Array(Person) }),
  model: Schema.Struct({ descending: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ descending: false }),
  update: {
    ClickedSort: ($) => $.evolve({ descending: !$.model.descending }),
  },
  view: (h, { descending }) => {
    const people = h.props.people.toSorted((a, b) =>
      descending ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name),
    );
    return Table(h, {
      layout: "fixed",
      children: [
        h.colgroup.children(h.col.class("w-[200px]"), h.col),
        Table.Header(h, {
          children: Table.Row(h, {
            children: [
              Table.Head(h, {
                children: h.button
                  .on("click", Message.ClickedSort())
                  .children(descending ? "Name ↓" : "Name ↑"),
              }),
              Table.Head(h, { children: "Email" }),
            ],
          }),
        }),
        Table.Body(h, {
          children: people.map((person) =>
            Table.Row(h, {
              children: [
                Table.Cell(h, { children: person.name }),
                Table.Cell(h, { children: person.email }),
              ],
            }),
          ),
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
        d.h2("Accessibility"),
        d.h3("Semantic HTML"),
        ...d.jsxP(
          "Table uses semantic `<table>`, `<thead>`, `<tbody>`, `<th>`, and `<td>` elements for proper screen reader navigation.",
        ),
        d.h3("Checkbox Labels"),
        ...d.effectJsxP(
          "Pass `label` to `Table.CheckHead` and `Table.CheckCell` to describe their\npurpose: it becomes the checkbox's `aria-label` (default “Select all rows” and\n“Select row”).",
        ),
        d.h3("Keyboard Navigation"),
        h.p,
        h.p.children(
          h.kbd.class("rounded bg-kumo-control px-1.5 py-0.5").children("Tab"),
          " moves focus\nthrough interactive elements. Checkboxes respond to \n",
          h.kbd
            .class("rounded bg-kumo-control px-1.5 py-0.5")
            .children("Space"),
          ".",
        ),
        h.p,
      ]),
    ];
  },
});
