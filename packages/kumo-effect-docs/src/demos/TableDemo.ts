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
import type { Html } from "effect/ui/html";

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

// TODO(forms #5): TableWithCheckboxDemo needs Checkbox (Table.CheckHead / Table.CheckCell).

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

// TODO(forms #5): TableSelectedRowDemo needs Checkbox (Table.CheckHead / Table.CheckCell).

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

// TODO(forms #5): TableFullDemo needs Checkbox (Table.CheckHead / Table.CheckCell).
