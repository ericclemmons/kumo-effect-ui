// Pagination passes its page state to `Pagination.Info`, `.PageSize` and
// `.Controls` through React context. A view function can't, so the parts tag
// their builders and the root draws them again with that context (see
// utils/compound.ts). The page is the caller's (`page` + `setPage`); the page
// number input keeps the text being typed in a small `KumoPageInput`
// instance, which shows the page again whenever `page` changes, as React's
// `useEffect(() => setEditingPage(String(page)), [page])` does.
import { Schema } from "effect";
import { UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { CaretDoubleLeftIcon } from "../../icons/phosphor/CaretDoubleLeft.ts";
import { CaretDoubleRightIcon } from "../../icons/phosphor/CaretDoubleRight.ts";
import { CaretLeftIcon } from "../../icons/phosphor/CaretLeft.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { cn } from "../../utils/cn.ts";
import {
  compoundOf,
  flattenChildren,
  tagCompound,
} from "../../utils/compound.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { InputGroup } from "../input-group/input-group.ts";
import { Select } from "../select/select.ts";
import { restartScopedKeys } from "../../utils/scoped-key.ts";

const DEFAULT_PAGE_SIZE_OPTIONS = [25, 50, 100, 250] as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Labels for internationalization of Pagination's aria-labels. */
export interface PaginationLabels {
  /** @default "Pagination" */
  readonly navigation?: string | undefined;
  /** @default "First page" */
  readonly firstPage?: string | undefined;
  /** @default "Previous page" */
  readonly previousPage?: string | undefined;
  /** @default "Next page" */
  readonly nextPage?: string | undefined;
  /** @default "Last page" */
  readonly lastPage?: string | undefined;
  /** @default "Page number" */
  readonly pageNumber?: string | undefined;
  /** @default "Page size" */
  readonly pageSize?: string | undefined;
}

type Labels = { readonly [K in keyof PaginationLabels]-?: string };

const DEFAULT_LABELS: Labels = {
  navigation: "Pagination",
  firstPage: "First page",
  previousPage: "Previous page",
  nextPage: "Next page",
  lastPage: "Last page",
  pageNumber: "Page number",
  pageSize: "Page size",
};

/** Pagination controls variant definitions. */
export const KUMO_PAGINATION_VARIANTS = {
  controls: {
    full: {
      classes: "",
      description:
        "Full pagination controls with first, previous, page input, next, and last buttons",
    },
    simple: {
      classes: "",
      description:
        "Simple pagination controls with only previous and next buttons",
    },
  },
} as const;

export type KumoPaginationControls =
  keyof typeof KUMO_PAGINATION_VARIANTS.controls;

export const KUMO_PAGINATION_DEFAULT_VARIANTS = {
  controls: "full",
} as const;

export interface KumoPaginationVariantsProps {
  readonly controls?: KumoPaginationControls | undefined;
}

export function paginationVariants({
  controls = KUMO_PAGINATION_DEFAULT_VARIANTS.controls,
}: KumoPaginationVariantsProps = {}) {
  return cn(
    "flex items-center justify-between gap-2",
    resolveVariant(
      KUMO_PAGINATION_VARIANTS.controls,
      controls,
      KUMO_PAGINATION_DEFAULT_VARIANTS.controls,
    ).classes,
  );
}

interface PaginationContext<M> {
  readonly page: number;
  readonly perPage: number | undefined;
  readonly totalCount: number | undefined;
  readonly hasNextPage: boolean | undefined;
  readonly maxPage: number;
  readonly pageShowingRange: string;
  readonly setPage: ((page: number) => M) | undefined;
  readonly labels: Labels;
}

// --- Page number input --------------------------------------------------------

const PageInputMessage = UiSchema.TaggedEnum({
  TypedPage: { text: Schema.String },
  CommittedPage: {},
});

const PageInputEvents = UiSchema.TaggedEnum({
  ChangedPage: { page: Schema.Number },
});

/**
 * The text being typed in the page number input, and the page it was typed
 * on. Its handlers sit on the `<nav>` around the group (input, keydown and
 * focusout bubble), so the group still draws `InputGroup.Input` itself.
 */
const KumoPageInput = Html.component({
  name: "KumoPageInput",
  props: Schema.Struct({ page: Schema.Number, maxPage: Schema.Number }),
  model: Schema.Struct({
    text: Schema.String,
    page: Schema.Number,
    edited: Schema.Boolean,
  }),
  message: PageInputMessage,
  events: PageInputEvents,
  restore: false,
}).make({
  init: ($) => ({
    text: String($.props.page),
    page: $.props.page,
    edited: false,
  }),
  update: {
    TypedPage: ($, { text }) =>
      $.evolve({ text, page: $.props.page, edited: true }),
    CommittedPage: ($) => {
      const { page, maxPage } = $.props;
      // Only the input commits, and only once it's been edited: React's
      // commit of an untouched input sets the same page again.
      if (!$.model.edited || $.model.page !== page) return $;
      const value = $.model.text.trim();
      if (!/^\d+$/.test(value))
        return $.evolve({ text: String(page), page, edited: false });
      const clamped = clamp(Number(value), 1, maxPage);
      return $.evolve({ text: String(clamped), page, edited: false }).emit(
        PageInputEvents.ChangedPage({ page: clamped }),
      );
    },
  },
  parts: (p, model) => ({
    // A `page` change since the last edit shows the page again.
    text: model.page === p.props.page ? model.text : String(p.props.page),
    wire: p.part((b: any) =>
      b
        .on("input", ({ value }: Html.InputPayload) =>
          PageInputMessage.TypedPage({ text: value }),
        )
        .on("keydown", ({ key, editable }: Html.KeyPayload) =>
          key === "Enter" && editable
            ? PageInputMessage.CommittedPage()
            : undefined,
        )
        .on("focusout", () => PageInputMessage.CommittedPage()),
    ),
  }),
});

// --- Pagination.Info -----------------------------------------------------------

export interface PaginationInfoRenderProps {
  readonly page: number;
  readonly perPage?: number | undefined;
  readonly totalCount?: number | undefined;
  readonly pageShowingRange: string;
}

export interface PaginationInfoProps<M> {
  /** Custom render function for the info text */
  readonly children?:
    | ((props: PaginationInfoRenderProps) => Children<M>)
    | undefined;
  readonly className?: string | undefined;
}

const showingText = <M>(h: Html.H<M>, context: PaginationContext<M>) =>
  context.totalCount && context.totalCount > 0
    ? [
        "Showing ",
        h.span.class("tabular-nums").children(context.pageShowingRange),
        " of ",
        h.span.class("tabular-nums").children(String(context.totalCount)),
      ]
    : null;

const drawInfo = <M>(
  h: Html.H<M>,
  props: PaginationInfoProps<M>,
  context: PaginationContext<M>,
) => {
  const { page, perPage, totalCount, pageShowingRange } = context;
  const content = props.children
    ? props.children({ page, perPage, totalCount, pageShowingRange })
    : showingText(h, context);
  return h.div
    .attr("data-slot", "pagination-info")
    .class(cn("text-sm text-kumo-subtle", props.className))
    .children(content as any);
};

// --- Pagination.PageSize -----------------------------------------------------------

export interface PaginationPageSizeProps<M> {
  /** Current page size value */
  readonly value: number;
  /** Message sent with the new page size. */
  readonly onChange?: ((size: number) => M) | undefined;
  /** @default [25, 50, 100, 250] */
  readonly options?: ReadonlyArray<number> | undefined;
  /** @default "Per page:" */
  readonly label?: Children<M> | undefined;
  readonly className?: string | undefined;
}

const drawPageSize = <M>(
  h: Html.H<M>,
  props: PaginationPageSizeProps<M>,
  context: PaginationContext<M>,
) => {
  const {
    value,
    onChange,
    options = DEFAULT_PAGE_SIZE_OPTIONS,
    label = "Per page:",
    className,
  } = props;
  return h.div
    .attr("data-slot", "pagination-page-size")
    .class(cn("flex items-center gap-2", className))
    .children(
      label
        ? h.span.class("text-sm text-kumo-subtle").children(label as any)
        : null,
      Select(h, {
        key: "pagination-page-size",
        "aria-label": context.labels.pageSize,
        // The oracle can drop `value` (React then renders an empty Select).
        value: value === undefined ? undefined : String(value),
        onValueChange: (next: string) => onChange?.(Number(next)),
        children: (select) =>
          options.map((size) =>
            Select.Option(h, select, {
              value: String(size),
              children: String(size),
            }),
          ),
      }),
    );
};

// --- Pagination.Controls -------------------------------------------------------------

export interface PaginationControlsProps extends KumoPaginationVariantsProps {
  /**
   * How the page number selector is rendered in "full" controls mode.
   * `"dropdown"` renders an option for every page, so prefer `"input"` for
   * large page counts.
   * @default "input"
   */
  readonly pageSelector?: "input" | "dropdown" | undefined;
  readonly className?: string | undefined;
}

const drawControls = <M>(
  h: Html.H<M>,
  props: PaginationControlsProps,
  context: PaginationContext<M>,
) => {
  const {
    controls = KUMO_PAGINATION_DEFAULT_VARIANTS.controls,
    pageSelector = "input",
    className,
  } = props;
  const { page, totalCount, hasNextPage, maxPage, setPage, labels } = context;
  const hasKnownTotal = totalCount != null;
  const isUnknownTotal = !hasKnownTotal && hasNextPage !== undefined;
  const showFullControls = controls === "full" && !isUnknownTotal;
  const isNextDisabled = hasKnownTotal ? page >= maxPage : hasNextPage !== true;
  const goTo = (next: number) => (setPage ? () => setPage(next) : undefined);
  const icon = (data: typeof CaretLeftIcon) => Icon(h, data, { size: 16 });

  type PageInput = { text: string; wire: <B>(builder: B) => B };
  const pageSelectorNode = (input: PageInput | null) =>
    !showFullControls
      ? null
      : pageSelector === "dropdown"
        ? Select(h, {
            key: "pagination-page-number",
            "aria-label": labels.pageNumber,
            className: "rounded-none ring-kumo-hairline",
            value: String(page),
            onValueChange: (value: string) => setPage?.(Number(value)),
            children: (select) =>
              Array.from({ length: maxPage }, (_, i) =>
                Select.Option(h, select, {
                  value: String(i + 1),
                  children: String(i + 1),
                }),
              ),
          })
        : InputGroup.Input(h, {
            style: { width: "50px" } as Html.Style,
            className: "text-center",
            "aria-label": labels.pageNumber,
            value: input!.text,
            autoComplete: "off",
            // Prevent password managers from auto-filling
            "data-1p-ignore": true,
            "data-lpignore": "true",
            "data-form-type": "other",
          } as never);

  const group = (input: PageInput | null) =>
    InputGroup(h, {
      children: [
        showFullControls
          ? InputGroup.Button(h, {
              variant: "secondary",
              "aria-label": labels.firstPage,
              disabled: page <= 1,
              onClick: goTo(1),
              children: icon(CaretDoubleLeftIcon),
            })
          : null,
        InputGroup.Button(h, {
          variant: "secondary",
          "aria-label": labels.previousPage,
          disabled: page <= 1,
          onClick: goTo(Math.max(page - 1, 1)),
          children: icon(CaretLeftIcon),
        }),
        pageSelectorNode(input),
        InputGroup.Button(h, {
          variant: "secondary",
          "aria-label": labels.nextPage,
          disabled: isNextDisabled,
          onClick: goTo(hasKnownTotal ? Math.min(page + 1, maxPage) : page + 1),
          children: icon(CaretRightIcon),
        }),
        showFullControls
          ? InputGroup.Button(h, {
              variant: "secondary",
              "aria-label": labels.lastPage,
              disabled: page >= maxPage,
              onClick: goTo(maxPage),
              children: icon(CaretDoubleRightIcon),
            })
          : null,
      ],
    });

  const nav = h.nav.attr("aria-label", labels.navigation);
  return h.div
    .attr("data-slot", "pagination-controls")
    .class(cn("flex grow flex-col items-end", className))
    .children(
      showFullControls && pageSelector !== "dropdown"
        ? KumoPageInput(h, {
            key: "pagination-page-input",
            props: { page, maxPage },
            onEmit: {
              ChangedPage: ({ page: next }: { page: number }) =>
                setPage?.(next),
            },
            view: restartScopedKeys(h, (input: PageInput) => input.wire(nav).children(group(input))),
          } as never)
        : nav.children(group(null)),
    );
};

// --- Pagination.Separator ------------------------------------------------------------

export interface PaginationSeparatorProps {
  readonly className?: string | undefined;
}

const PaginationSeparator = <M>(
  h: Html.H<M>,
  props: PaginationSeparatorProps = {},
) =>
  h.div
    .attr("data-slot", "pagination-separator")
    .class(cn("mx-2 h-6 border-l border-kumo-hairline", props.className));

// --- Root -------------------------------------------------------------------------------

/** Pagination props. Mirrors `@cloudflare/kumo`'s `PaginationProps`. */
export interface PaginationProps<M> extends KumoPaginationVariantsProps {
  /** Message sent with the new page. */
  readonly setPage?: ((page: number) => M) | undefined;
  /** Current page number (1-indexed). @default 1 */
  readonly page?: number | undefined;
  readonly perPage?: number | undefined;
  readonly totalCount?: number | undefined;
  /** Whether another page exists when the total count is unknown. Ignored when `totalCount` is set. */
  readonly hasNextPage?: boolean | undefined;
  readonly className?: string | undefined;
  readonly labels?: PaginationLabels | undefined;
  /** `Pagination.Info`, `.PageSize`, `.Controls` and `.Separator`, for custom layouts. */
  readonly children?: Children<M> | undefined;
  /** @deprecated Use `Pagination.Info` with a render function instead. */
  readonly text?:
    | ((props: PaginationInfoRenderProps) => Children<M>)
    | undefined;
}

const PaginationRoot = <M>(h: Html.H<M>, props: PaginationProps<M>) => {
  const {
    page = 1,
    perPage,
    totalCount,
    hasNextPage,
    setPage,
    children,
    className,
    text,
  } = props;
  const controls = props.controls ?? KUMO_PAGINATION_DEFAULT_VARIANTS.controls;
  const labels: Labels = { ...DEFAULT_LABELS, ...definedOnly(props.labels) };

  let lower = page * (perPage ?? 1) - (perPage ?? 0) + 1;
  let upper = Math.min(page * (perPage ?? 0), totalCount ?? 0);
  if (Number.isNaN(lower)) lower = 0;
  if (Number.isNaN(upper)) upper = 0;
  const pageShowingRange = `${lower}-${upper}`;
  // An empty result set still has a single (empty) page
  const maxPage = Math.max(Math.ceil((totalCount ?? 1) / (perPage ?? 1)), 1);

  const context: PaginationContext<M> = {
    page,
    perPage,
    totalCount,
    hasNextPage,
    maxPage,
    pageShowingRange,
    setPage,
    labels,
  };
  const root = h.div
    .attr("data-slot", "pagination")
    .class(cn("flex w-full items-center gap-2", className));

  const parts = flattenChildren(children);
  if (parts.length > 0) {
    // React's context reaches parts nested in plain elements too, so an
    // element holding parts is rebuilt with them drawn.
    const draw = (child: unknown): unknown => {
      const compound = compoundOf(child);
      switch (compound?.kind) {
        case "Pagination.Info":
          return drawInfo(h, compound.props, context);
        case "Pagination.PageSize":
          return drawPageSize(h, compound.props, context);
        case "Pagination.Controls":
          return drawControls(h, compound.props, context);
        case undefined:
          return redrawContent(child, draw);
        default:
          return child;
      }
    };
    return root.children(...(parts.map(draw) as Array<any>));
  }

  const info = text
    ? text({ page, perPage, totalCount, pageShowingRange })
    : showingText(h, context);
  return root.children(
    h.div
      .attrs({
        "aria-live": "polite",
        "aria-atomic": "true",
        "data-slot": "pagination-info",
      })
      .class("grow text-sm text-kumo-subtle")
      .children(info as any),
    drawControls(h, { controls }, context),
  );
};

const definedOnly = (labels: PaginationLabels | undefined): Partial<Labels> =>
  Object.fromEntries(
    Object.entries(labels ?? {}).filter(([, value]) => value !== undefined),
  );

// An element builder whose children include a part, rebuilt with `draw`
// applied to them. `content` and `attrs` are Effect UI's builder API: `attrs`
// copies the builder, and an element's children are its `content` nodes.
const redrawContent = (
  child: unknown,
  draw: (child: unknown) => unknown,
): unknown => {
  const builder = child as {
    readonly content?: ReadonlyArray<unknown>;
    readonly attrs?: (attrs: object) => any;
  };
  const content = builder?.content;
  if (
    !Array.isArray(content) ||
    typeof builder.attrs !== "function" ||
    !content.some(function holdsPart(node: unknown): boolean {
      if (compoundOf(node)?.kind.startsWith("Pagination.")) return true;
      const inner = (node as { content?: unknown })?.content;
      return Array.isArray(inner) && inner.some(holdsPart);
    })
  )
    return child;
  const copy = builder.attrs({});
  copy.content = undefined;
  return copy.children(...content.map(draw));
};

// The root draws these with its context. They tag a built node, not a
// builder: a builder nested in an element is rebuilt into a new node, which
// would drop the tag, while a node is kept as is.
const PaginationInfo = <M>(h: Html.H<M>, props: PaginationInfoProps<M> = {}) =>
  tagCompound(View.build(h.div, []), "Pagination.Info", props);
const PaginationPageSize = <M>(
  h: Html.H<M>,
  props: PaginationPageSizeProps<M>,
) => tagCompound(View.build(h.div, []), "Pagination.PageSize", props);
const PaginationControls = <M>(
  h: Html.H<M>,
  props: PaginationControlsProps = {},
) => tagCompound(View.build(h.div, []), "Pagination.Controls", props);

/**
 * Page navigation controls with page count display.
 *
 * ```ts
 * Pagination(h, {
 *   page,
 *   setPage: (page) => Msg.ChangedPage({ page }),
 *   perPage,
 *   totalCount: 500,
 *   children: [Pagination.Info(h), Pagination.Separator(h), Pagination.Controls(h)],
 * })
 * ```
 */
export const Pagination = Object.assign(PaginationRoot, {
  Info: PaginationInfo,
  PageSize: PaginationPageSize,
  Controls: PaginationControls,
  Separator: PaginationSeparator,
});

export {
  PaginationControls,
  PaginationInfo,
  PaginationPageSize,
  PaginationSeparator,
};
