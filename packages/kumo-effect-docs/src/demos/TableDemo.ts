// Port of kumo-docs-astro/src/components/demos/TableDemo.tsx.
import {
  Badge,
  Button,
  DropdownMenu,
  type DropdownMenuTriggerProps,
  Icon,
  LayerCard,
  Table,
} from "@kumo-effect/kumo";
import { DotsThreeIcon } from "@kumo-effect/kumo/icons/DotsThree";
import { EyeIcon } from "@kumo-effect/kumo/icons/Eye";
import { PencilSimpleIcon } from "@kumo-effect/kumo/icons/PencilSimple";
import { TrashIcon } from "@kumo-effect/kumo/icons/Trash";
import { EnvelopeSimpleIcon } from "@kumo-effect/kumo/icons/EnvelopeSimple";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

// Sample data for demos
const emailData: ReadonlyArray<{
  readonly id: string;
  readonly subject: string;
  readonly from: string;
  readonly date: string;
  readonly tags?: ReadonlyArray<string>;
}> = [
  {
    id: "1",
    subject: "Kumo v1.0.0 released",
    from: "Visal In",
    date: "5 seconds ago",
  },
  {
    id: "2",
    subject: "New Job Offer",
    from: "Cloudflare",
    date: "10 minutes ago",
  },
  {
    id: "3",
    subject: "Daily Email Digest",
    from: "Cloudflare",
    date: "1 hour ago",
    tags: ["promotion"],
  },
  {
    id: "4",
    subject: "GitLab - New Comment",
    from: "Rob Knecht",
    date: "1 day ago",
  },
  {
    id: "5",
    subject: "Out of Office",
    from: "Johnnie Lappen",
    date: "3 days ago",
  },
];

const emailHeaderRow = <M>(h: Html.H<M>) =>
  Table.Row(h, {
    children: [
      Table.Head(h, { children: "Subject" }),
      Table.Head(h, { children: "From" }),
      Table.Head(h, { children: "Date" }),
    ],
  });

const emailRows = <M>(h: Html.H<M>, rows: typeof emailData) =>
  Table.Body(h, {
    children: rows.map((row) =>
      Table.Row(h, {
        children: [
          Table.Cell(h, { children: row.subject }),
          Table.Cell(h, { children: row.from }),
          Table.Cell(h, { children: row.date }),
        ],
      }),
    ),
  });

export const TableBasicDemo = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "p-0",
    children: Table(h, {
      children: [
        Table.Header(h, { children: emailHeaderRow(h) }),
        emailRows(h, emailData.slice(0, 3)),
      ],
    }),
  });

const SelectionMessage = UiSchema.TaggedEnum({
  ToggledRow: { id: Schema.String },
  ToggledAll: {},
});
type SelectionMessage = typeof SelectionMessage.Type;

/** A demo holding the selected row ids, as React's `useState<Set<string>>`. */
const selectionComponent = (
  name: string,
  rows: typeof emailData,
  initial: ReadonlyArray<string>,
  view: (h: Html.H<SelectionMessage>, selected: ReadonlySet<string>) => any,
) =>
  Html.component({
    name,
    model: Schema.Struct({ selected: Schema.Array(Schema.String) }),
    message: SelectionMessage,
  }).make({
    init: () => ({ selected: initial }),
    update: {
      ToggledRow: ($, { id }) =>
        $.evolve({
          selected: $.model.selected.includes(id)
            ? $.model.selected.filter((selected) => selected !== id)
            : [...$.model.selected, id],
        }),
      ToggledAll: ($) =>
        $.evolve({
          selected:
            $.model.selected.length === rows.length
              ? []
              : rows.map((row) => row.id),
        }),
    },
    view: (h, model) => view(h, new Set(model.selected)),
  });

const checkHead = (
  h: Html.H<SelectionMessage>,
  rows: typeof emailData,
  selected: ReadonlySet<string>,
) =>
  Table.CheckHead(h, {
    checked: selected.size === rows.length,
    indeterminate: selected.size > 0 && selected.size < rows.length,
    onCheckedChange: () => SelectionMessage.ToggledAll(),
    "aria-label": "Select all rows",
  });

const checkCell = (
  h: Html.H<SelectionMessage>,
  row: (typeof emailData)[number],
  selected: ReadonlySet<string>,
) =>
  Table.CheckCell(h, {
    key: row.id,
    checked: selected.has(row.id),
    onCheckedChange: () => SelectionMessage.ToggledRow({ id: row.id }),
    "aria-label": `Select ${row.subject}`,
  });

const selectableTable = (
  name: string,
  initial: ReadonlyArray<string>,
  highlightSelected: boolean,
) => {
  const rows = emailData.slice(0, 3);
  return selectionComponent(name, rows, initial, (h, selected) =>
    LayerCard(h, {
      className: "p-0",
      children: Table(h, {
        children: [
          Table.Header(h, {
            children: Table.Row(h, {
              children: [
                checkHead(h, rows, selected),
                Table.Head(h, { children: "Subject" }),
                Table.Head(h, { children: "From" }),
                Table.Head(h, { children: "Date" }),
              ],
            }),
          }),
          Table.Body(h, {
            children: rows.map((row) =>
              Table.Row(h, {
                ...(highlightSelected
                  ? { variant: selected.has(row.id) ? "selected" : "default" }
                  : {}),
                children: [
                  checkCell(h, row, selected),
                  Table.Cell(h, { children: row.subject }),
                  Table.Cell(h, { children: row.from }),
                  Table.Cell(h, { children: row.date }),
                ],
              }),
            ),
          }),
        ],
      }),
    }),
  );
};

const TableWithCheckbox = selectableTable("TableWithCheckboxDemo", [], false);

export const TableWithCheckboxDemo = <M>(h: Html.H<M>) =>
  TableWithCheckbox(h, {});

export const TableWithCompactHeaderDemo = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "p-0",
    children: Table(h, {
      children: [
        Table.Header(h, { variant: "compact", children: emailHeaderRow(h) }),
        emailRows(h, emailData.slice(0, 3)),
      ],
    }),
  });

const TableSelectedRow = selectableTable("TableSelectedRowDemo", ["2"], true);

export const TableSelectedRowDemo = <M>(h: Html.H<M>) =>
  TableSelectedRow(h, {});

export const TableFixedLayoutDemo = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "p-0",
    children: Table(h, {
      layout: "fixed",
      children: [
        h.colgroup.children(
          h.col,
          h.col.class("w-[150px]"),
          h.col.class("w-[150px]"),
        ),
        Table.Header(h, { children: emailHeaderRow(h) }),
        emailRows(h, emailData),
      ],
    }),
  });

const RowActions = <M>(h: Html.H<M>, key: string) =>
  DropdownMenu.Root(h, {
    key,
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: Button(h, {
          variant: "ghost",
          size: "sm",
          shape: "square",
          "aria-label": "More options",
          children: Icon(h, DotsThreeIcon, { weight: "bold", size: 16 }),
        }) as DropdownMenuTriggerProps<M>["render"],
      }),
      DropdownMenu.Content(h, menu, {
        children: [
          DropdownMenu.Item(h, menu, { icon: EyeIcon, children: "View" }),
          DropdownMenu.Item(h, menu, {
            icon: PencilSimpleIcon,
            children: "Edit",
          }),
          DropdownMenu.Separator(h, menu),
          DropdownMenu.Item(h, menu, {
            icon: TrashIcon,
            variant: "danger",
            children: "Delete",
          }),
        ],
      }),
    ],
  });

const stickyTable = <M>(
  h: Html.H<M>,
  name: string,
  headerVariant: "default" | "compact",
) =>
  LayerCard(h, {
    className: "w-full max-w-md overflow-x-auto p-0",
    children: Table(h, {
      children: [
        Table.Header(h, {
          ...(headerVariant === "compact" ? { variant: "compact" } : {}),
          children: Table.Row(h, {
            children: [
              Table.Head(h, { children: "Subject" }),
              Table.Head(h, { children: "From" }),
              Table.Head(h, { children: "Date" }),
              Table.Head(h, { children: "Tags" }),
              Table.Head(h, {
                sticky: "right",
                children: h.span.class("sr-only").children("Actions"),
              }),
            ],
          }),
        }),
        Table.Body(h, {
          children: emailData.map((row) =>
            Table.Row(h, {
              children: [
                Table.Cell(h, {
                  className: "whitespace-nowrap",
                  children: row.subject,
                }),
                Table.Cell(h, {
                  className: "whitespace-nowrap",
                  children: row.from,
                }),
                Table.Cell(h, {
                  className: "whitespace-nowrap",
                  children: row.date,
                }),
                Table.Cell(h, {
                  className: "whitespace-nowrap",
                  children: row.tags
                    ? h.div
                        .class("inline-flex gap-1")
                        .children(
                          ...row.tags.map((tag) => Badge(h, { children: tag })),
                        )
                    : "—",
                }),
                Table.Cell(h, {
                  sticky: "right",
                  className: "text-right",
                  children: RowActions(h, `${name}-${row.id}`),
                }),
              ],
            }),
          ),
        }),
      ],
    }),
  });

/**
 * Demonstrates a compact header combined with sticky columns. This combination
 * may exhibit visual inconsistencies between the compact header background
 * (`bg-kumo-elevated`) and the sticky cell background (`bg-kumo-base`).
 */
export const TableCompactStickyDemo = <M>(h: Html.H<M>) =>
  stickyTable(h, "compact-sticky", "compact");

/**
 * Demonstrates a sticky right-hand actions column that stays pinned while the
 * table scrolls horizontally. Uses `sticky="right"` on `Table.Head` and
 * `Table.Cell` — the gradient fade and opaque background are applied
 * automatically.
 */
export const TableStickyColumnDemo = <M>(h: Html.H<M>) =>
  stickyTable(h, "sticky", "default");

const TableFull = selectionComponent(
  "TableFullDemo",
  emailData,
  ["2"],
  (h, selected) =>
    LayerCard(h, {
      className: "w-full overflow-x-auto p-0",
      children: Table(h, {
        layout: "fixed",
        children: [
          h.colgroup.children(
            h.col,
            " ",
            h.col,
            h.col.style({ width: "150px" }),
            h.col.style({ width: "120px" }),
            h.col.style({ width: "50px" }),
          ),
          Table.Header(h, {
            children: Table.Row(h, {
              children: [
                checkHead(h, emailData, selected),
                Table.Head(h, { children: "Subject" }),
                Table.Head(h, { children: "From" }),
                Table.Head(h, { children: "Date" }),
                Table.Head(h),
              ],
            }),
          }),
          Table.Body(h, {
            children: emailData.map((row) =>
              Table.Row(h, {
                variant: selected.has(row.id) ? "selected" : "default",
                children: [
                  checkCell(h, row, selected),
                  Table.Cell(h, {
                    children: h.div
                      .class("flex items-center gap-2")
                      .children(
                        Icon(h, EnvelopeSimpleIcon, { size: 16 }),
                        h.span.class("truncate").children(row.subject),
                        row.tags
                          ? h.div
                              .class("ml-2 inline-flex gap-1")
                              .children(
                                ...row.tags.map((tag) =>
                                  Badge(h, { children: tag }),
                                ),
                              )
                          : null,
                      ),
                  }),
                  Table.Cell(h, {
                    children: h.span.class("truncate").children(row.from),
                  }),
                  Table.Cell(h, {
                    children: h.span.class("truncate").children(row.date),
                  }),
                  Table.Cell(h, {
                    className: "text-right",
                    children: RowActions(h, `full-${row.id}`),
                  }),
                ],
              }),
            ),
          }),
        ],
      }),
    }),
);

export const TableFullDemo = <M>(h: Html.H<M>) => TableFull(h, {});
