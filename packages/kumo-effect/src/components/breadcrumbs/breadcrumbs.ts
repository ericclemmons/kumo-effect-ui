/**
 * Breadcrumbs. `Breadcrumbs.Link`, `.Current` and `.Separator` are view
 * functions; `.Clipboard` is a component (its copied feedback is state).
 *
 * Kumo draws the trail twice, a short one for small screens and the full one
 * from `sm` up, so `Breadcrumbs` tells its children apart, as React does by
 * element type: the parts are registered when they are built, and the
 * clipboard is drawn once per trail with its own key.
 */
import { Schema } from "effect";
import { Command, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { CopyIcon } from "../../icons/phosphor/Copy.ts";
import { cn } from "../../utils/cn.ts";
import { CopyText, Wait } from "../../utils/copy.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { Button } from "../button/button.ts";
import { SkeletonLine } from "../skeleton-line/skeleton-line.ts";

/** Breadcrumbs size variant definitions. */
export const KUMO_BREADCRUMBS_VARIANTS = {
  size: {
    sm: {
      classes: "text-sm h-10 gap-0.5",
      description: "Compact breadcrumbs for dense UIs",
    },
    base: {
      classes: "text-base h-12 gap-1",
      description: "Default breadcrumbs size",
    },
  },
} as const;

export const KUMO_BREADCRUMBS_DEFAULT_VARIANTS = {
  size: "base",
} as const;

export type KumoBreadcrumbsSize = keyof typeof KUMO_BREADCRUMBS_VARIANTS.size;

export interface KumoBreadcrumbsVariantsProps {
  /** @default "base" */
  readonly size?: KumoBreadcrumbsSize | undefined;
}

export function breadcrumbsVariants({
  size = KUMO_BREADCRUMBS_DEFAULT_VARIANTS.size,
}: KumoBreadcrumbsVariantsProps = {}) {
  return cn(
    "group me-4 flex min-w-0 grow items-center overflow-hidden whitespace-nowrap",
    resolveVariant(
      KUMO_BREADCRUMBS_VARIANTS.size,
      size,
      KUMO_BREADCRUMBS_DEFAULT_VARIANTS.size,
    ).classes,
  );
}

/** Kumo's `KumoLocaleProvider` defaults for Breadcrumbs. */
const LABELS = {
  label: "breadcrumb",
  copy: "Copy",
  copyTooltip: "Click to copy",
};

type PartKind = "link" | "current" | "separator";
const parts = new WeakMap<object, PartKind>();
const mark = <B extends object>(builder: B, kind: PartKind): B => {
  parts.set(builder, kind);
  return builder;
};
const kindOf = (child: unknown): PartKind | undefined =>
  typeof child === "object" && child !== null ? parts.get(child) : undefined;

const ClipboardTypeId = Symbol.for("@kumo-effect/kumo/Breadcrumbs.Clipboard");
interface ClipboardChild {
  readonly [ClipboardTypeId]: (key: string) => unknown;
}
const isClipboard = (child: unknown): child is ClipboardChild =>
  typeof child === "object" && child !== null && ClipboardTypeId in child;

export interface BreadcrumbsItemProps<M> {
  readonly href: string;
  readonly icon?: Children<M> | undefined;
  readonly children?: Children<M> | undefined;
}

const iconSlot = <M>(h: Html.H<M>, icon: Children<M> | undefined) =>
  icon
    ? h.span.class("flex shrink-0 items-center").children(icon as any)
    : null;

const Link = <M>(h: Html.H<M>, props: BreadcrumbsItemProps<M>) =>
  mark(
    h.a
      .attrs({
        "data-kumo-component": "Breadcrumbs",
        "data-kumo-part": "link",
        href: props.href,
      })
      // Ancestors do not shrink. Letting every crumb truncate proportionally
      // turns the whole trail into unreadable stubs ("Com… › Anal… › Acco…");
      // the current page is the only crumb allowed to give up width.
      .class(
        "flex shrink-0 items-center gap-1 whitespace-nowrap text-kumo-subtle no-underline",
      )
      .children(
        iconSlot(h, props.icon),
        h.span.children(props.children as any),
      ),
    "link",
  );

export interface BreadcrumbsCurrentProps<M> {
  readonly loading?: boolean | undefined;
  readonly icon?: Children<M> | undefined;
  readonly children?: Children<M> | undefined;
}

const Current = <M>(h: Html.H<M>, props: BreadcrumbsCurrentProps<M> = {}) =>
  props.loading
    ? // React mounts a SkeletonLine in each trail, each with its own draw;
      // one built per trail gets its own key.
      mark<ClipboardChild>(
        {
          [ClipboardTypeId]: () =>
            h.div
              .class("flex w-[125px] min-w-0 items-center gap-1")
              .children(iconSlot(h, props.icon), SkeletonLine(h)),
        },
        "current",
      )
    : mark(
        h.div
          .class("flex max-w-full min-w-0 items-center gap-1 font-medium")
          .attr("aria-current", "page")
          .children(
            iconSlot(h, props.icon),
            h.span.class("truncate").children(props.children as any),
          ),
        "current",
      );

const Separator = <M>(h: Html.H<M>) =>
  mark(
    h.span
      .class(
        "flex shrink-0 items-center text-kumo-inactive rtl:[&_svg]:rotate-180",
      )
      .attr("aria-hidden", "true")
      .children(
        h.svg
          .attrs({
            width: "24",
            height: "24",
            fill: "none",
            viewBox: "0 0 24 24",
          })
          .children(
            h.path.attrs({
              stroke: "currentColor",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              "stroke-width": "1.5",
              d: "M10.75 8.75L14.25 12L10.75 15.25",
            }),
          ),
      ),
    "separator",
  );

const MobileEllipsis = <M>(h: Html.H<M>) =>
  h.span
    .class("flex shrink-0 items-center text-kumo-subtle")
    .attr("aria-hidden", "true")
    .children("...");

const ClipboardMessage = UiSchema.TaggedEnum({
  ClickedCopy: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
});

const COPIED_FEEDBACK_MS = 2000;

/** The clipboard button: Kumo's `useCopyFeedback` and the clipboard write. */
export const BreadcrumbsClipboard = Html.component({
  name: "BreadcrumbsClipboard",
  props: Schema.Struct({ text: Schema.String }),
  model: Schema.Struct({ copied: Schema.Boolean, attempt: Schema.Number }),
  message: ClipboardMessage,
}).make({
  init: () => ({ copied: false, attempt: 0 }),
  update: {
    ClickedCopy: ($) => {
      if (!$.props.text) return $;
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(
        Command.map(CopyText.make({ text: $.props.text }), (ok) =>
          ClipboardMessage.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    CompletedCopy: ($, { ok, attempt }) => {
      if (attempt !== $.model.attempt) return $;
      if (!ok) return $.evolve({ copied: false });
      return $.evolve({ copied: true }).run(
        Command.map(Wait.make({ ms: COPIED_FEEDBACK_MS }), () =>
          ClipboardMessage.ElapsedFeedback({ attempt }),
        ),
      );
    },
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $,
  },
  view: (h, { copied }) =>
    Button(h, {
      variant: "ghost",
      shape: "square",
      size: "sm",
      className: "opacity-0 transition-[opacity] group-hover:opacity-100",
      onClick: ClipboardMessage.ClickedCopy(),
      title: LABELS.copyTooltip,
      "aria-label": LABELS.copy,
      children: copied
        ? Icon(h, CheckIcon, { weight: "bold", className: "text-kumo-success" })
        : Icon(h, CopyIcon, { weight: "regular" }),
    }),
});

const Clipboard = <M>(
  h: Html.H<M>,
  props: { readonly text: string },
): ClipboardChild => ({
  [ClipboardTypeId]: (key: string) =>
    BreadcrumbsClipboard(h, { key, props: { text: props.text } }),
});

/** A Breadcrumbs child: a part, a clipboard, or any other content. */
export type BreadcrumbsChild<M> = View.Input<M, any> | ClipboardChild;

export interface BreadcrumbsProps<M> extends KumoBreadcrumbsVariantsProps {
  readonly className?: string | undefined;
  /** Accessible name of the breadcrumb `nav` landmark. @default "breadcrumb" */
  readonly "aria-label"?: string | undefined;
  readonly children?:
    | ReadonlyArray<BreadcrumbsChild<M>>
    | BreadcrumbsChild<M>
    | undefined;
}

const toArray = <T>(
  children: ReadonlyArray<T> | T | undefined,
): ReadonlyArray<T> =>
  (children === undefined
    ? []
    : Array.isArray(children)
      ? children.flat(Infinity)
      : [children]
  ).filter(
    (child) => child != null && child !== false && child !== true,
  ) as ReadonlyArray<T>;

const getMobileBreadcrumbChildren = <M>(
  h: Html.H<M>,
  children: ReadonlyArray<unknown>,
): ReadonlyArray<unknown> => {
  const items = children.filter((child) => {
    const kind = kindOf(child);
    return kind === "link" || kind === "current";
  });
  if (items.length <= 2) return children;
  const [parentItem, currentItem] = items.slice(-2);
  const extras = children.filter((child) => kindOf(child) === undefined);
  return [
    MobileEllipsis(h),
    Separator(h),
    parentItem,
    Separator(h),
    currentItem,
    ...extras,
  ];
};

const draw = (children: ReadonlyArray<unknown>, trail: string): Array<any> =>
  children.map((child) =>
    isClipboard(child) ? child[ClipboardTypeId](trail) : child,
  );

/**
 * Navigation breadcrumb trail showing the current page's location in a hierarchy.
 *
 * ```ts
 * Breadcrumbs(h, {
 *   children: [
 *     Breadcrumbs.Link(h, { href: "/", children: "Home" }),
 *     Breadcrumbs.Separator(h),
 *     Breadcrumbs.Current(h, { children: "Dashboard" }),
 *   ],
 * })
 * ```
 */
const BreadcrumbsRoot = <M>(h: Html.H<M>, props: BreadcrumbsProps<M> = {}) => {
  const { size = "base", className } = props;
  const childArray = toArray(props.children);
  const mobileChildren = getMobileBreadcrumbChildren(h, childArray);
  return h.nav
    .class(cn(breadcrumbsVariants({ size }), className))
    .attr("aria-label", props["aria-label"] ?? LABELS.label)
    .children(
      h.div
        .class("contents sm:hidden")
        .children(...draw(mobileChildren, "mobile")),
      h.div
        .class("hidden sm:contents")
        .children(...draw(childArray, "desktop")),
    );
};

/** Breadcrumbs compound component. Mirrors `@cloudflare/kumo`'s `Breadcrumbs`. */
export const Breadcrumbs = Object.assign(BreadcrumbsRoot, {
  Link,
  Current,
  Separator,
  Clipboard,
});
