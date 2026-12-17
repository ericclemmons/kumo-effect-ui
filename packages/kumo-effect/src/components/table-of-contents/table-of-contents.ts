import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";

/** TableOfContents item state variant definitions. */
export const KUMO_TABLE_OF_CONTENTS_VARIANTS = {
  state: {
    default: {
      classes:
        "text-kumo-subtle hover:border-kumo-line hover:text-kumo-default hover:font-medium",
      description: "Inactive section link",
    },
    active: {
      classes: "border-kumo-brand font-medium text-kumo-default",
      description: "Currently visible / active section",
    },
  },
} as const;

export const KUMO_TABLE_OF_CONTENTS_DEFAULT_VARIANTS = {
  state: "default",
} as const;

export type KumoTableOfContentsState =
  keyof typeof KUMO_TABLE_OF_CONTENTS_VARIANTS.state;

const ITEM_BASE =
  "block w-full truncate border-l-2 border-transparent py-0.5 pl-4 text-sm text-left no-underline";

const NESTED_UL_CLASSES =
  "flex flex-col gap-2 border-l-2 border-kumo-hairline [&>li>a]:pl-7 [&>li>button]:pl-7";

const stateClasses = (active: boolean) =>
  active
    ? KUMO_TABLE_OF_CONTENTS_VARIANTS.state.active.classes
    : KUMO_TABLE_OF_CONTENTS_VARIANTS.state.default.classes;

export interface TableOfContentsProps<M> extends CommonProps {
  readonly children?: Children<M> | undefined;
}

const withStyle = <B extends { style(style: Html.Style): B }>(
  builder: B,
  style: Html.Style | undefined,
) => (style ? builder.style(style) : builder);

const TableOfContentsRoot = <M>(
  h: Html.H<M>,
  props: TableOfContentsProps<M> = {},
) =>
  withStyle(
    h.nav
      .attrs({
        ...passThrough(props),
        "aria-label": props["aria-label"] ?? "Table of contents",
      } as Record<string, string | undefined>)
      .class(props.className),
    props.style,
  ).children(props.children as any);

export interface TableOfContentsTitleProps<M> extends CommonProps {
  readonly children?: Children<M> | undefined;
}

const TableOfContentsTitle = <M>(
  h: Html.H<M>,
  props: TableOfContentsTitleProps<M> = {},
) =>
  withStyle(
    h.p
      .class(
        cn(
          "mb-3 text-xs font-semibold tracking-wide text-kumo-subtle uppercase",
          props.className,
        ),
      )
      .attrs(passThrough(props)),
    props.style,
  ).children(props.children as any);

export interface TableOfContentsListProps<M> extends CommonProps {
  readonly children?: Children<M> | undefined;
}

const TableOfContentsList = <M>(
  h: Html.H<M>,
  props: TableOfContentsListProps<M> = {},
) =>
  withStyle(
    h.ul
      .class(
        cn(
          "flex flex-col gap-2 border-l-2 border-kumo-hairline",
          props.className,
        ),
      )
      .attrs(passThrough(props)),
    props.style,
  ).children(props.children as any);

export interface TableOfContentsItemProps<M> extends CommonProps {
  readonly children?: Children<M> | undefined;
  /** Whether this item represents the currently active section. */
  readonly active?: boolean | undefined;
  readonly href?: string | undefined;
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
  /** Element to draw the item with instead of an `<a>`, such as `h.button.attr("type", "button")`. */
  readonly render?: View.PartTarget<"a" | "button"> | undefined;
}

/** A `<li>` with the item link. Returns the `<li>` builder. */
const TableOfContentsItem = <M>(
  h: Html.H<M>,
  props: TableOfContentsItemProps<M> = {},
) => {
  const {
    active = false,
    className,
    children,
    href,
    onClick,
    render,
    style,
  } = props;
  let link = ((render as typeof h.a | undefined) ?? h.a)
    .attrs({
      "aria-current": active ? "true" : undefined,
      "data-kumo-component": "TableOfContents",
      "data-kumo-part": "item",
      ...passThrough(props),
      href,
    })
    .class(cn(ITEM_BASE, stateClasses(active), className));
  link = withStyle(link, style);
  if (onClick !== undefined) link = link.on("click", onClick);
  return h.li
    .class("-ml-0.5")
    .children(
      link.children(
        h.span.class("block min-w-0 leading-5").children(children as any),
      ),
    );
};

export interface TableOfContentsGroupProps<M> extends CommonProps {
  /** Label displayed above the group's items. */
  readonly label: string;
  /** URL the group label links to. When provided, the label renders as a clickable link with item styling. */
  readonly href?: string | undefined;
  /** Whether this group's label represents the currently active section. Only applies when `href` is provided. */
  readonly active?: boolean | undefined;
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
  readonly children?: Children<M> | undefined;
}

const TableOfContentsGroup = <M>(
  h: Html.H<M>,
  props: TableOfContentsGroupProps<M>,
) => {
  const {
    label,
    href,
    active = false,
    className,
    children,
    onClick,
    style,
  } = props;
  const item = withStyle(
    h.li
      .class(cn("-ml-0.5 flex flex-col gap-2", className))
      .attrs(passThrough(props)),
    style,
  );
  if (href) {
    let link = h.a
      .attrs({
        href,
        "aria-current": active ? "true" : undefined,
        "data-kumo-component": "TableOfContents",
        "data-kumo-part": "group-link",
      })
      .class(cn(ITEM_BASE, stateClasses(active)));
    if (onClick !== undefined) link = link.on("click", onClick);
    return item.children(
      link.children(h.span.class("block min-w-0 leading-5").children(label)),
      h.ul.class(cn(NESTED_UL_CLASSES)).children(children as any),
    );
  }
  return item.children(
    h.p
      .class("py-0.5 pl-4 text-sm leading-5 font-medium text-kumo-subtle")
      .children(label),
    h.ul.class(cn(NESTED_UL_CLASSES)).children(children as any),
  );
};

/**
 * TableOfContents — presentational compound component for section navigation.
 *
 * ```ts
 * TableOfContents(h, {
 *   children: [
 *     TableOfContents.Title(h, { children: "On this page" }),
 *     TableOfContents.List(h, {
 *       children: [TableOfContents.Item(h, { href: "#intro", active: true, children: "Introduction" })],
 *     }),
 *   ],
 * })
 * ```
 */
export const TableOfContents = Object.assign(TableOfContentsRoot, {
  Title: TableOfContentsTitle,
  List: TableOfContentsList,
  Item: TableOfContentsItem,
  Group: TableOfContentsGroup,
});
