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
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          highlight(
            "tsx",
            `import { Table, LayerCard } from "@cloudflare/kumo";

export default function Example() {
  return (
    <LayerCard className="p-0">
      <Table>
        <Table.Header>
          <Table.Row>
            <Table.Head>Name</Table.Head>
            <Table.Head>Email</Table.Head>
            <Table.Head>Role</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.Cell>John Doe</Table.Cell>
            <Table.Cell>john@example.com</Table.Cell>
            <Table.Cell>Admin</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table>
    </LayerCard>
  );
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("With Checkboxes"),
        ...d.jsxP(
          "Add row selection with `Table.CheckHead` and `Table.CheckCell`. Both accept\n`onCheckedChange`, which matches the underlying `Checkbox` component’s\nsignature and exposes optional event details as a second argument.",
        ),
        ...d.jsxP(
          "The older `onValueChange` prop still works but is deprecated — the lint\nrule will flag it and it will be removed in a future major version. Migrate\nby renaming the prop:",
        ),
        d.code(
          highlight(
            "tsx",
            `// Before (deprecated)
<Table.CheckCell onValueChange={(checked) => toggleRow(id)} />

// After
<Table.CheckCell onCheckedChange={(checked) => toggleRow(id)} />

// With event details
<Table.CheckCell
  onCheckedChange={(checked, eventDetails) => {
    toggleRow(id);
    eventDetails?.event.stopPropagation();
  }}
/>`,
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
        ...d.jsxP(
          "Draggable handle for column resizing. Use with TanStack Table or custom resize\nlogic.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("TanStack Table Integration"),
        h.p,
        h.p.children(
          "For advanced features like sorting, filtering, and resizable columns, integrate with ",
          h.a
            .attrs({
              href: "https://tanstack.com/table",
              class: "text-kumo-link hover:underline",
              target: "_blank",
              rel: "noopener noreferrer",
            })
            .children("TanStack Table"),
          ". The Table component is designed to work seamlessly with TanStack’s headless API.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Table } from "@cloudflare/kumo";

function DataTable({ data, columns }) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    columnResizeMode: "onChange",
  });

  return (
    <Table layout="fixed">
      <colgroup>
        {table.getAllColumns().map((column) => (
          <col key={column.id} style={{ width: column.getSize() }} />
        ))}
      </colgroup>
      <Table.Header>
        {table.getHeaderGroups().map((headerGroup) => (
          <Table.Row key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <Table.Head key={header.id}>
                {flexRender(
                  header.column.columnDef.header,
                  header.getContext(),
                )}
                <Table.ResizeHandle
                  onMouseDown={header.getResizeHandler()}
                  onTouchStart={header.getResizeHandler()}
                />
              </Table.Head>
            ))}
          </Table.Row>
        ))}
      </Table.Header>
      <Table.Body>
        {table.getRowModel().rows.map((row) => (
          <Table.Row key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <Table.Cell key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </Table.Cell>
            ))}
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}`,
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
        ...d.jsxP(
          "Always provide `aria-label` for `Table.CheckHead` and `Table.CheckCell` to\ndescribe their purpose.",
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
