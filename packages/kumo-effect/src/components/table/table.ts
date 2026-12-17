import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { Checkbox } from "../checkbox/checkbox.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

/** Table layout and row variant definitions mapping names to their Tailwind classes. */
export const KUMO_TABLE_VARIANTS = {
  layout: {
    auto: {
      classes: "",
      description: "Auto table layout - columns resize based on content",
    },
    fixed: {
      classes: "table-fixed",
      description:
        "Fixed table layout - columns have equal width, controlled via colgroup",
    },
  },
  variant: {
    default: {
      classes:
        "even:bg-kumo-elevated [--kumo-table-row-bg:var(--color-kumo-base)] even:[--kumo-table-row-bg:var(--color-kumo-elevated)]",
      description: "Default row variant",
    },
    selected: {
      classes: "bg-kumo-tint [--kumo-table-row-bg:var(--color-kumo-tint)]",
      description: "Selected row variant",
    },
  },
  sticky: {
    left: {
      classes: "sticky left-0",
      description: "Pin column to the left edge of the scroll container",
    },
    right: {
      classes: "sticky right-0",
      description: "Pin column to the right edge of the scroll container",
    },
  },
} as const;

export type KumoTableStickyColumn = keyof typeof KUMO_TABLE_VARIANTS.sticky;

/**
 * Shared sticky-column styles for `<th>` and `<td>`: an opaque background, a
 * gradient fade on the inner edge, and z-1 (body) / z-2 (header) within the
 * table's `isolate` stacking context.
 */
const stickyColumnClasses = (
  side: KumoTableStickyColumn,
  element: "head" | "cell",
) => {
  const base = resolveVariant(KUMO_TABLE_VARIANTS.sticky, side, "left").classes;
  const z = element === "head" ? "z-2" : "z-1";

  const fadePosition = side === "right" ? "before:-left-6" : "before:-right-6";
  const fadeBase =
    "before:pointer-events-none before:absolute before:inset-y-0 before:w-6";

  if (element === "cell") {
    const fade =
      side === "right"
        ? "before:bg-gradient-to-r before:from-transparent before:to-(--kumo-table-row-bg)"
        : "before:bg-gradient-to-l before:from-transparent before:to-(--kumo-table-row-bg)";
    return cn(
      base,
      z,
      "bg-(--kumo-table-row-bg)",
      fadeBase,
      fadePosition,
      fade,
    );
  }

  const bg = "bg-kumo-base group-data-[compact]/header:bg-kumo-elevated";
  const fade =
    side === "right"
      ? "before:bg-gradient-to-r before:from-transparent before:to-kumo-base group-data-[compact]/header:before:to-kumo-elevated"
      : "before:bg-gradient-to-l before:from-transparent before:to-kumo-base group-data-[compact]/header:before:to-kumo-elevated";

  return cn(base, z, bg, fadeBase, fadePosition, fade);
};

export const KUMO_TABLE_DEFAULT_VARIANTS = {
  layout: "auto",
  variant: "default",
} as const;

export type KumoTableRowVariant = keyof typeof KUMO_TABLE_VARIANTS.variant;
export type KumoTableLayout = keyof typeof KUMO_TABLE_VARIANTS.layout;

/** Props every Table part accepts. */
export interface TablePartProps<M> extends CommonProps {
  readonly children?: Children<M> | undefined;
}

type Builder = { style: (style: Html.Style) => any };
const withStyle = <B extends Builder>(
  builder: B,
  style: Html.Style | undefined,
): B => (style ? builder.style(style) : builder);

// React writes `className` as-is, so an empty string still renders `class=""`
// and an absent one renders no attribute.
const classAttr = (className: string | undefined) =>
  className === undefined ? {} : { class: className };

export interface TableProps<M> extends TablePartProps<M> {
  /**
   * Table layout algorithm.
   * - `"auto"` — columns resize based on content
   * - `"fixed"` — equal-width columns, controlled via `<colgroup>`
   * @default "auto"
   */
  readonly layout?: KumoTableLayout | undefined;
}

const TableRoot = <M>(h: Html.H<M>, props: TableProps<M> = {}) => {
  const { layout = "auto" } = props;
  const className = cn(
    "isolate w-full",
    resolveVariant(
      KUMO_TABLE_VARIANTS.layout,
      layout,
      KUMO_TABLE_DEFAULT_VARIANTS.layout,
    ).classes,
    "[&_td]:p-3",
    "[&_th]:border-b [&_th]:border-kumo-fill [&_th]:p-3 [&_th]:text-base [&_th]:font-semibold",
    "[&_th]:bg-kumo-base",
    "text-left text-base text-kumo-default",
    props.className,
  );
  return withStyle(
    h.table.attrs({ ...passThrough(props), class: className }),
    props.style,
  ).children(props.children as any);
};

export interface TableHeaderProps<M> extends TablePartProps<M> {
  readonly variant?: "default" | "compact" | undefined;
  /**
   * Make the header row stick to the top of the scroll container. Requires
   * the table's parent to have a constrained height with `overflow-y: auto`.
   */
  readonly sticky?: boolean | undefined;
}

const TableHeader = <M>(h: Html.H<M>, props: TableHeaderProps<M> = {}) => {
  const { variant = "default", sticky } = props;
  const isCompact = variant === "compact";
  const className = cn(
    "group/header",
    isCompact && "text-xs text-kumo-strong [&_th]:bg-kumo-elevated [&_th]:py-2",
    sticky && "[&_th]:sticky [&_th]:top-0 [&_th]:z-1",
    props.className,
  );
  return withStyle(
    h.thead.attrs({
      ...passThrough(props),
      class: className,
      ...(isCompact ? { "data-compact": "" } : {}),
    }),
    props.style,
  ).children(props.children as any);
};

export interface TableHeadProps<M> extends TablePartProps<M> {
  /** Pin this header cell to the left or right edge of the scroll container. */
  readonly sticky?: KumoTableStickyColumn | undefined;
  readonly colSpan?: number | undefined;
  readonly rowSpan?: number | undefined;
  readonly scope?: string | undefined;
}

const cellAttrs = (props: {
  colSpan?: number | undefined;
  rowSpan?: number | undefined;
  scope?: string | undefined;
}) => ({
  ...(props.colSpan !== undefined ? { colspan: String(props.colSpan) } : {}),
  ...(props.rowSpan !== undefined ? { rowspan: String(props.rowSpan) } : {}),
  ...(props.scope !== undefined ? { scope: props.scope } : {}),
});

const TableHead = <M>(h: Html.H<M>, props: TableHeadProps<M> = {}) => {
  const { sticky } = props;
  const className = cn(
    "group relative",
    sticky && stickyColumnClasses(sticky, "head"),
    props.className,
  );
  return withStyle(
    h.th.attrs({
      ...passThrough(props),
      ...cellAttrs(props),
      class: className,
    }),
    props.style,
  ).children(props.children as any);
};

export interface TableRowProps<M> extends TablePartProps<M> {
  readonly variant?: KumoTableRowVariant | undefined;
}

const TableRow = <M>(h: Html.H<M>, props: TableRowProps<M> = {}) => {
  const { variant = KUMO_TABLE_DEFAULT_VARIANTS.variant } = props;
  const className = cn(
    resolveVariant(
      KUMO_TABLE_VARIANTS.variant,
      variant,
      KUMO_TABLE_DEFAULT_VARIANTS.variant,
    ).classes,
    props.className,
  );
  return withStyle(
    h.tr.attrs({ ...passThrough(props), class: className }),
    props.style,
  ).children(props.children as any);
};

const TableBody = <M>(h: Html.H<M>, props: TablePartProps<M> = {}) =>
  withStyle(
    h.tbody.attrs({ ...passThrough(props), ...classAttr(props.className) }),
    props.style,
  ).children(props.children as any);

export interface TableCellProps<M> extends TablePartProps<M> {
  /** Pin this cell to the left or right edge of the scroll container. */
  readonly sticky?: KumoTableStickyColumn | undefined;
  readonly colSpan?: number | undefined;
  readonly rowSpan?: number | undefined;
}

const TableCell = <M>(h: Html.H<M>, props: TableCellProps<M> = {}) => {
  const { sticky } = props;
  const className = cn(
    sticky && stickyColumnClasses(sticky, "cell"),
    props.className,
  );
  return withStyle(
    h.td.attrs({
      ...passThrough(props),
      ...cellAttrs(props),
      class: className,
    }),
    props.style,
  ).children(props.children as any);
};

const TableFooter = <M>(h: Html.H<M>, props: TablePartProps<M> = {}) =>
  withStyle(
    h.tfoot.attrs({ ...passThrough(props), ...classAttr(props.className) }),
    props.style,
  ).children(props.children as any);

export interface TableCheckProps<M> extends CommonProps {
  /** The row's key: gives each row's checkbox its own instance and id. */
  readonly key?: string | undefined;
  readonly checked?: boolean | undefined;
  readonly indeterminate?: boolean | undefined;
  /** Message sent with the new checked state. */
  readonly onCheckedChange?: ((checked: boolean) => M | undefined) | undefined;
  /** @deprecated Use `onCheckedChange` instead. Will be removed in a future major version. */
  readonly onValueChange?: ((checked: boolean) => M | undefined) | undefined;
  readonly label?: string | undefined;
  readonly disabled?: boolean | undefined;
}

const checkbox = <M>(
  h: Html.H<M>,
  props: TableCheckProps<M>,
  defaultLabel: string,
) => {
  const { onCheckedChange, onValueChange } = props;
  return Checkbox(h, {
    ...(props.key !== undefined ? { key: props.key } : {}),
    checked: props.checked,
    indeterminate: props.indeterminate,
    onCheckedChange: (checked) =>
      onCheckedChange?.(checked) ?? onValueChange?.(checked),
    "aria-label": props.label ?? defaultLabel,
    disabled: props.disabled,
    className: "relative before:absolute before:-inset-3 before:content-['']",
  });
};

const checkCellProps = <M>(props: TableCheckProps<M>) => {
  const {
    key: _key,
    checked: _checked,
    indeterminate: _indeterminate,
    onCheckedChange: _onCheckedChange,
    onValueChange: _onValueChange,
    label: _label,
    disabled: _disabled,
    ...rest
  } = props;
  return { ...rest, className: cn("w-10 leading-none", props.className) };
};

const TableCheckCell = <M>(h: Html.H<M>, props: TableCheckProps<M> = {}) =>
  TableCell(h, {
    ...checkCellProps(props),
    children: checkbox(h, props, "Select row"),
  });

const TableCheckHead = <M>(h: Html.H<M>, props: TableCheckProps<M> = {}) =>
  TableHead(h, {
    ...checkCellProps(props),
    children: checkbox(h, props, "Select all rows"),
  });

export interface TableResizeHandleProps extends CommonProps {}

const TableResizeHandle = <M>(
  h: Html.H<M>,
  props: TableResizeHandleProps = {},
) =>
  withStyle(
    h.button.attrs({
      ...passThrough(props),
      type: "button",
      "aria-label": "Resize column",
      class: cn(
        "invisible h-full group-hover:visible",
        "w-[10px]",
        "flex items-center justify-center",
        "cursor-col-resize touch-none select-none",
        "absolute top-0 right-0",
        "m-0 bg-kumo-base p-0",
        "focus-visible:ring-2 focus-visible:ring-kumo-brand",
      ),
    }),
    props.style,
  ).children(h.span.class("h-5 w-[2px] rounded bg-kumo-hairline"));

/**
 * Table — semantic HTML table with styled rows, cells, and selection support.
 *
 * Compound component: `Table` (Root), `.Header`, `.Head`, `.Body`, `.Row`,
 * `.Cell`, `.Footer`, `.CheckCell`, `.CheckHead`, `.ResizeHandle`.
 *
 * ```ts
 * Table(h, {
 *   children: [
 *     Table.Header(h, { children: Table.Row(h, { children: Table.Head(h, { children: "Name" }) }) }),
 *     Table.Body(h, { children: rows.map((row) => Table.Row(h, { children: Table.Cell(h, { children: row.name }) })) }),
 *   ],
 * })
 * ```
 */
export const Table = Object.assign(TableRoot, {
  Header: TableHeader,
  Head: TableHead,
  Row: TableRow,
  Body: TableBody,
  Cell: TableCell,
  Footer: TableFooter,
  CheckCell: TableCheckCell,
  CheckHead: TableCheckHead,
  ResizeHandle: TableResizeHandle,
});
