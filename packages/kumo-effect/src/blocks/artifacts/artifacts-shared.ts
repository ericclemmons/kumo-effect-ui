import { Effect, Queue, Schema, Stream } from "effect";
import { Command, Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Banner } from "../../components/banner/banner.ts";
import { Button } from "../../components/button/button.ts";
import { Empty } from "../../components/empty/empty.ts";
import { InputGroup } from "../../components/input-group/input-group.ts";
import { Input } from "../../components/input/input.ts";
import {
  LayerDialog,
  type LayerDialogParts,
} from "../../components/layer-dialog/layer-dialog.ts";
import { Loader } from "../../components/loader/loader.ts";
import { SkeletonLine } from "../../components/skeleton-line/skeleton-line.ts";
import { Icon, type IconProp } from "../../icons/icon.ts";
import { MagnifyingGlassIcon } from "../../icons/phosphor/MagnifyingGlass.ts";
import { WarningIcon } from "../../icons/phosphor/Warning.ts";
import { WarningCircleIcon } from "../../icons/phosphor/WarningCircle.ts";
import { XIcon } from "../../icons/phosphor/X.ts";
import { cn } from "../../utils/cn.ts";
import { CopyText, Wait } from "../../utils/copy.ts";
import { fragment } from "../../utils/overlay.ts";
import {
  ARTIFACTS_DEFAULT_LABELS,
  type ArtifactsLabels,
} from "./artifacts-labels.ts";
import type {
  ArtifactsLoadedList,
  ArtifactsResource,
} from "./artifacts-resource.ts";
import type {
  ArtifactsError,
  ArtifactsNode,
  ArtifactsTreeEntry,
} from "./artifacts-types.ts";
import {
  findPaths,
  isAccessDenied,
  isSizeLimitError,
  matchPositions,
  quotaErrorMessage,
} from "./artifacts-utils.ts";

const defaultLabels = ARTIFACTS_DEFAULT_LABELS as ArtifactsLabels;

// Many rows can share a single observer. Only overflowing names need measuring.
const labelUpdates = new WeakMap<Element, () => void>();
let labelObserver: ResizeObserver | undefined;
let segmenter: Intl.Segmenter | undefined;

function shortenFilename(text: Text, space: number) {
  const name = text.data;
  const range = text.ownerDocument.createRange();
  function width(start: number, end: number) {
    range.setStart(text, start);
    range.setEnd(text, end);
    return range.getBoundingClientRect().width;
  }

  // Reserve the extension before splitting the remaining space. For compound
  // endings such as .test.tsx, .module.css and .tar.gz, keep both if possible.
  const end = name.length;
  const dot = name.lastIndexOf(".");
  const compound = dot > 0 ? name.lastIndexOf(".", dot - 1) : -1;
  let suffix = dot > 0 ? dot : end;
  if (compound > 0 && dot - compound <= 8 && width(compound, end) <= space) {
    suffix = compound;
  }

  segmenter ??= new Intl.Segmenter();
  const starts = Array.from(segmenter.segment(name), (part) => part.index);
  // Include a stem character before the dot when possible, so the
  // ellipsis and extension don't run together. Leave room for a prefix.
  const stem = starts[starts.indexOf(suffix) - 1];
  if (stem && width(stem, end) + width(0, starts[1]!) <= space) {
    suffix = stem;
  }

  // Allocate the tail first. Measure rendered glyphs instead of counting
  // characters, since fonts, tracking and emoji all affect what fits.
  const tailBudget = Math.min(
    space,
    Math.max(space * 0.6, width(suffix, end), width(starts.at(-1)!, end)),
  );
  let left = 0;
  let right = starts.length;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (width(starts[mid]!, end) <= tailBudget) right = mid;
    else left = mid + 1;
  }
  const tail = starts[left] ?? end;
  const remaining = space - width(tail, end);
  right = Math.max(0, left - 1);
  left = 0;
  while (left < right) {
    const mid = Math.ceil((left + right) / 2);
    if (width(0, starts[mid]!) <= remaining) left = mid;
    else right = mid - 1;
  }
  return name.slice(0, starts[left]) + "…" + name.slice(tail);
}

/** Keep the measured text intact. Paint matches only on the visible label. */
export function MatchedText<M>(
  h: Html.H<M>,
  {
    text,
    query,
    filename = false,
    short,
  }: {
    text: string;
    query: string;
    filename?: boolean | undefined;
    short?: string | undefined;
  },
): string | ReadonlyArray<unknown> {
  if (!query.trim()) return short || text;
  const positions = matchPositions(text, query, filename);
  const visible = short || text;
  const split = short ? short.indexOf("…") : -1;
  const parts: unknown[] = [];
  let start = 0,
    marked = false;
  for (let i = 0; i <= visible.length; i++) {
    const index =
      split < 0 || i < split
        ? i
        : i === split
          ? -1
          : i + text.length - visible.length;
    const next = positions.has(index);
    if (next !== marked || i === visible.length) {
      const segment = visible.slice(start, i);
      parts.push(
        marked
          ? h.mark
              .key(String(start))
              .class(
                "rounded-xs bg-kumo-warning-tint text-kumo-strong underline decoration-kumo-brand underline-offset-2",
              )
              .children(segment)
          : segment,
      );
      start = i;
      marked = next;
    }
  }
  return parts;
}

// =============================================================================
// ArtifactsFileLabel: the middle ellipsis is measured in the browser
// =============================================================================

/** Measures the label and reports its shortened text, or "" when it fits. */
const MeasureFileLabel = Mount.makeStream(
  "ArtifactsFileLabel",
  { args: { name: Schema.String } },
  (element: HTMLElement, _args, changes) =>
    Stream.callback<string>((queue) =>
      Effect.gen(function* () {
        const source = element.firstElementChild as HTMLElement | null;
        const dots = source?.nextElementSibling as HTMLElement | null;
        if (!source || !dots || typeof ResizeObserver === "undefined") return;
        let last = "";
        const update = () => {
          const available = element.getBoundingClientRect().width;
          const text = [...source.childNodes].find(
            (node): node is Text => node instanceof Text,
          );
          if (!available || !text) return;
          const short =
            source.getBoundingClientRect().width <= available
              ? ""
              : shortenFilename(
                  text,
                  available - dots.getBoundingClientRect().width - 1,
                );
          if (short === last) return;
          last = short;
          Queue.offerUnsafe(queue, short);
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            labelObserver ??= new ResizeObserver((entries) => {
              const updates = new Set(
                entries.map(({ target }) => labelUpdates.get(target)),
              );
              for (const refresh of updates) refresh?.();
            });
            // The unshortened span keeps intrinsic sizing stable when the panel
            // grows, and also reports late font loads and weight changes.
            for (const node of [element, source]) {
              labelUpdates.set(node, update);
              labelObserver.observe(node);
            }
          }),
          () =>
            Effect.sync(() => {
              for (const node of [element, source]) {
                labelObserver?.unobserve(node);
                labelUpdates.delete(node);
              }
            }),
        );
        yield* Stream.runForEach(changes, () => Effect.sync(update)).pipe(
          Effect.forkScoped,
        );
      }),
    ),
);

const FileLabelMessage = UiSchema.TaggedEnum({
  Measured: { short: Schema.String },
});

/** The stateful ArtifactsFileLabel. Use `ArtifactsFileLabel(h, props)`. */
export const ArtifactsFileLabelComponent = Html.component({
  name: "ArtifactsFileLabel",
  props: Schema.Struct({
    name: Schema.String,
    query: Schema.String,
    className: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({ short: Schema.String, name: Schema.String }),
  message: FileLabelMessage,
  restore: false,
}).make({
  init: ($) => ({ short: "", name: $.props.name }),
  update: {
    Measured: ($, { short }) => $.evolve({ short, name: $.props.name }),
  },
  view: (h, model) => {
    const { name, query, className } = h.props;
    // A measurement belongs to the name it measured.
    const short = model.name === name ? model.short : "";
    return h.span
      .class(
        cn(
          "relative flex min-w-0 justify-end overflow-hidden whitespace-pre",
          className,
        ),
      )
      .attr("title", short ? name : undefined)
      .onMount(
        MeasureFileLabel({ name }).pipe(
          Mount.map((short) => FileLabelMessage.Measured({ short })),
        ),
      )
      .children(
        h.span
          .class(cn("me-auto w-max shrink-0", (short || query) && "opacity-0"))
          .children(name),
        h.span
          .attr("aria-hidden", "true")
          .class("invisible absolute top-0 left-0 w-max after:content-['…']"),
        short || query
          ? h.span
              .attrs({
                "aria-hidden": "true",
                "data-artifacts-part": short
                  ? "short-filename"
                  : "matched-filename",
              })
              .class(
                "pointer-events-none absolute inset-y-0 right-0 w-max min-w-full text-left select-none",
              )
              .children(
                MatchedText(h, {
                  text: name,
                  short,
                  query,
                  filename: true,
                }) as any,
              )
          : null,
      );
  },
});

/** A filename with a single middle ellipsis. The full text remains accessible. */
export function ArtifactsFileLabel<M>(
  h: Html.H<M>,
  {
    name,
    query = "",
    className,
    key,
  }: {
    name: string;
    query?: string | undefined;
    className?: string | undefined;
    /** Tells labels with the same name under one parent apart. Defaults to `name`. */
    key?: string | undefined;
  },
) {
  return ArtifactsFileLabelComponent(h, {
    key: key ?? name,
    props: {
      name,
      query,
      ...(className !== undefined ? { className } : {}),
    },
  });
}

// =============================================================================
// Copy text, with a manual fallback when the clipboard is unavailable
// =============================================================================

const CopyTextMessage = UiSchema.TaggedEnum({
  ClickedCopy: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
  ChangedFallbackOpen: { open: Schema.Boolean },
});

export const ArtifactsCopyTextEvents = UiSchema.TaggedEnum({
  Copied: {},
});

/** What `render` gets: whether the text was just copied, and the message that copies it. */
export interface ArtifactsCopyTextState<N> {
  copied: boolean;
  copy: N;
}

const FocusAndSelect = Mount.make(
  "ArtifactsCopyTextFallback",
  {},
  (node: HTMLInputElement) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const select = () => node.select();
        node.addEventListener("focus", select);
        node.focus();
        return select;
      }),
      (select) => Effect.sync(() => node.removeEventListener("focus", select)),
    ).pipe(Effect.andThen(Effect.never)),
);

/** The stateful copy control. Use `useCopyText(h, props)`. */
export const ArtifactsCopyText = Html.component({
  name: "ArtifactsCopyText",
  props: Schema.Struct({
    text: Schema.String,
    labels: Schema.Any,
    render: Schema.Any,
    resetKey: Schema.optional(Schema.Unknown),
  }),
  model: Schema.Struct({
    result: Schema.NullOr(Schema.Literals(["copied", "manual"])),
    attempt: Schema.Number,
  }),
  message: CopyTextMessage,
  events: ArtifactsCopyTextEvents,
  restore: false,
}).make({
  init: () => ({ result: null, attempt: 0 }),
  onPropsChange: (props, previous) =>
    props.resetKey !== previous.resetKey
      ? CopyTextMessage.ChangedFallbackOpen({ open: false })
      : undefined,
  update: {
    ClickedCopy: ($) => {
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(
        Command.map(CopyText.make({ text: $.props.text }), (ok) =>
          CopyTextMessage.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    CompletedCopy: ($, { ok, attempt }) =>
      attempt !== $.model.attempt
        ? $
        : !ok
          ? $.evolve({ result: "manual" })
          : $.evolve({ result: "copied" })
              .emit(ArtifactsCopyTextEvents.Copied())
              .run(
                Command.map(Wait.make({ ms: 1600 }), () =>
                  CopyTextMessage.ElapsedFeedback({ attempt }),
                ),
              ),
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ result: null }) : $,
    ChangedFallbackOpen: ($, { open }) =>
      open ? $ : $.evolve({ result: null, attempt: $.model.attempt + 1 }),
  },
  view: (h, model) => {
    const labels = h.props.labels as ArtifactsLabels;
    const render = h.props.render as <N>(
      h: Html.H<N>,
      state: ArtifactsCopyTextState<N>,
    ) => ArtifactsNode;
    return fragment(
      h,
      render(h, {
        copied: model.result === "copied",
        copy: CopyTextMessage.ClickedCopy(),
      }) as any,
      LayerDialog.Root(h, {
        open: model.result === "manual",
        onOpenChange: (open) =>
          open ? undefined : CopyTextMessage.ChangedFallbackOpen({ open }),
        children: (dialog: LayerDialogParts) => [
          LayerDialog.Content(h, dialog, {
            size: "sm",
            closeLabel: labels.close,
            children: [
              LayerDialog.Title(h, dialog, { children: labels.copyFailed }),
              LayerDialog.Body(h, dialog, {
                children: (
                  Input(h, {
                    "aria-label": labels.copyFailed,
                    readOnly: true,
                    value: h.props.text,
                    className: "w-full font-mono",
                  }) as any
                ).onMount(FocusAndSelect()),
              }),
            ],
          }),
        ],
      }),
    );
  },
});

/**
 * For public text only. A browser may hide the API or deny the write. React's
 * hook returns `{ copy, copied, resetCopy, fallback }`; here `render` draws the
 * control from `{ copied, copy }`, and the manual-copy dialog follows it.
 * Change `resetKey` to clear the state (React's `resetCopy`).
 */
export function useCopyText<M>(
  h: Html.H<M>,
  props: {
    text: string;
    render: <N>(
      h: Html.H<N>,
      state: ArtifactsCopyTextState<N>,
    ) => ArtifactsNode;
    labels?: ArtifactsLabels | undefined;
    onCopied?: M | undefined;
    resetKey?: unknown;
    key?: string | undefined;
  },
) {
  return ArtifactsCopyText(h, {
    key: props.key ?? props.text,
    props: {
      text: props.text,
      labels: props.labels ?? defaultLabels,
      render: props.render,
      ...(props.resetKey !== undefined ? { resetKey: props.resetKey } : {}),
    },
    onEmit: { Copied: () => props.onCopied },
  });
}

export const HEADER_CLASSES =
  "flex flex-wrap items-center gap-3 border-b border-kumo-hairline px-4 py-3";
export const TITLE_CLASSES =
  "m-0 flex min-w-0 items-center gap-2 text-base font-semibold text-kumo-default";
export const FOOTER_CLASSES =
  "flex justify-center border-t border-kumo-hairline p-2.5";

export type ArtifactsStatus = "loading" | "error" | "empty" | "ready";

export function statusOf<T, M = never>(
  resource: ArtifactsResource<T, M> | undefined,
  isEmpty: (data: T) => boolean = () => false,
): ArtifactsStatus {
  if (resource?.data !== undefined)
    return isEmpty(resource.data) ? "empty" : "ready";
  if (resource?.error) return "error";
  return "loading";
}

export function ArtifactsLoading<M>(
  h: Html.H<M>,
  {
    label,
    className,
    labels = defaultLabels,
  }: {
    /** Read by screen readers and shown under the spinner. */
    label?: string | undefined;
    className?: string | undefined;
    labels?: ArtifactsLabels | undefined;
  } = {},
) {
  return h.output
    .class(
      cn(
        "flex flex-col items-center gap-2 px-5 py-9 text-sm text-pretty text-kumo-subtle",
        className,
      ),
    )
    .children(Loader(h), h.span.children(label ?? labels.loading));
}

// =============================================================================
// Skeletons: each view's loading look, sized like its real rows
// =============================================================================

const TEXT_SIZE = { xs: "text-xs", sm: "text-sm", base: "text-base" } as const;

/** Widths (percent) that repeat down a skeleton list, so rows don't all match. */
export const SKELETON_WIDTHS = [62, 45, 74, 52, 68, 38, 57, 70] as const;

/**
 * Kumo's `SkeletonLine` with a fixed width and shimmer timing: its random
 * defaults would differ between the server and the browser.
 */
export function ArtifactsSkeletonShape<M>(
  h: Html.H<M>,
  {
    className,
    width = 100,
    delay = 0,
  }: {
    /** Size and shape, such as `size-4 rounded-full`. */
    className?: string | undefined;
    /** Percent of its box. */
    width?: number | undefined;
    /** Seconds before the shimmer starts. */
    delay?: number | undefined;
  } = {},
) {
  // Whole numbers only: SkeletonLine floors `random + width`, so 24.8 lands
  // on 24 or 25.
  const percent = Math.round(width);
  return SkeletonLine(h, {
    className: cn("shrink-0", className),
    minWidth: percent,
    maxWidth: percent,
    minDuration: 1.5,
    maxDuration: 1.5,
    minDelay: delay,
    maxDelay: delay,
  });
}

/**
 * A bar exactly one line of `size` text tall (`1lh`), so a skeleton row is
 * as tall as the row it stands in for.
 */
export function ArtifactsSkeletonText<M>(
  h: Html.H<M>,
  {
    size = "sm",
    width,
    delay,
    className,
  }: {
    size?: keyof typeof TEXT_SIZE | undefined;
    /** Percent of the box; size the box with `className`. */
    width: number;
    delay?: number | undefined;
    className?: string | undefined;
  },
) {
  return h.div
    .class(cn("flex h-[1lh] min-w-0 items-center", TEXT_SIZE[size], className))
    .children(ArtifactsSkeletonShape(h, { width, delay }));
}

/**
 * Wraps a view's skeleton: hidden from screen readers, which hear the
 * loading label instead.
 */
export function ArtifactsSkeleton<M>(
  h: Html.H<M>,
  {
    label,
    className,
    children,
    labels = defaultLabels,
  }: {
    label?: string | undefined;
    className?: string | undefined;
    children: ArtifactsNode;
    labels?: ArtifactsLabels | undefined;
  },
) {
  return h.div
    .class(className)
    .attrs({ "aria-busy": "true", "data-artifacts-skeleton": "" })
    .children(
      h.output.class("sr-only").children(label ?? labels.loading),
      h.div.attr("aria-hidden", "true").children(children as any),
    );
}

/** `count` skeleton rows from `row(index)`, in the same list the real rows use. */
export function ArtifactsSkeletonRows<M>(
  h: Html.H<M>,
  {
    count,
    row,
  }: {
    count: number;
    row: (index: number) => ArtifactsNode;
  },
) {
  return h.ul
    .class(LIST_CLASSES)
    .children(
      ...Array.from({ length: count }, (_, index) =>
        h.li.key(String(index)).children(row(index) as any),
      ),
    );
}

export interface ArtifactsErrorProps<M> {
  /** What failed, as the user would say it. */
  title?: string | undefined;
  error?: ArtifactsError | null | undefined;
  /** Shows "Try again". */
  onRetry?: M | undefined;
  retrying?: boolean | undefined;
  /** Extra actions next to "Try again". */
  actions?: ArtifactsNode;
  className?: string | undefined;
  labels?: ArtifactsLabels | undefined;
}

/** The whole view failed. Only translate reasons we recognize. */
export function ArtifactsErrorState<M>(
  h: Html.H<M>,
  {
    title,
    error,
    onRetry,
    retrying,
    actions,
    labels = defaultLabels,
  }: ArtifactsErrorProps<M>,
) {
  const code = String(error?.code);
  const denied = isAccessDenied(error);
  const quotaMessage = quotaErrorMessage(error);
  const description = denied
    ? labels.accessDenied
    : quotaMessage
      ? quotaMessage
      : code === "SEARCH_LIMIT"
        ? labels.searchTooLarge
        : code === "404" || code === "NOT_FOUND"
          ? labels.missingResource
          : labels.temporarilyUnavailable;
  const retry =
    !denied &&
    !isSizeLimitError(error) &&
    code !== "SEARCH_LIMIT" &&
    onRetry !== undefined;
  const hasActions = actions != null && actions !== false;
  return h.div
    .class("w-full min-w-0")
    .attr("role", "alert")
    .children(
      ArtifactsEmpty(h, {
        icon: Icon(h, WarningIcon, { size: 32 }).attr("aria-hidden", "true"),
        title: denied
          ? labels.permissionDenied
          : code === "SEARCH_LIMIT"
            ? labels.searchUnavailable
            : (title ?? labels.somethingWentWrong),
        description,
        contents:
          hasActions || retry
            ? h.div
                .class("flex flex-wrap items-center justify-center gap-2")
                .children(
                  hasActions ? (actions as any) : null,
                  retry
                    ? Button(h, {
                        type: "button",
                        size: "sm",
                        variant: "secondary",
                        loading: !!retrying,
                        onClick: onRetry,
                        children: labels.tryAgain,
                      })
                    : null,
                )
            : undefined,
      }),
    );
}

/** Use a banner only alongside retained data. */
export function ArtifactsErrorBanner<M>(
  h: Html.H<M>,
  {
    title,
    error,
    onRetry,
    retrying,
    className,
    labels = defaultLabels,
  }: ArtifactsErrorProps<M>,
) {
  const quotaMessage = quotaErrorMessage(error);
  return h.div.class(cn("p-4", className)).children(
    Banner(h, {
      variant: "error",
      size: "sm",
      attrs: { role: "alert" },
      icon: Icon(h, WarningCircleIcon, { weight: "fill" }),
      title:
        onRetry !== undefined
          ? labels.refreshFailed
          : (title ?? labels.somethingWentWrong),
      ...(quotaMessage ? { description: quotaMessage } : {}),
      action:
        onRetry !== undefined
          ? Banner.Action(h, {
              variant: "secondary",
              loading: !!retrying,
              onClick: onRetry,
              children: labels.tryAgain,
            })
          : undefined,
    }),
  );
}

export interface ArtifactsEmptyProps<M> {
  icon?: View.Input<M, any> | undefined;
  title: string;
  description?: string | undefined;
  /** Buttons or a command under the description. */
  contents?: View.Input<M, any> | undefined;
  className?: string | undefined;
}

/** Render empty states directly on the surrounding Artifacts surface. */
export function ArtifactsEmpty<M>(
  h: Html.H<M>,
  { className, description, icon, title, contents }: ArtifactsEmptyProps<M>,
) {
  return Empty(h, {
    size: "sm",
    className: cn(
      // Empty balances its description by default.
      "rounded-none border-0 bg-transparent py-16 text-center text-pretty wrap-anywhere [&_p]:text-pretty",
      className,
    ),
    icon,
    title,
    contents,
    ...(description !== undefined ? { description } : {}),
  });
}

/**
 * Shows a resource's loading or error state, or nothing once it has data.
 * Returns `null` when the caller should render the data; then call
 * `staleError` for a failed reload of data still shown.
 */
export function resourceState<T, M>(
  h: Html.H<M>,
  resource: ArtifactsResource<T, M> | undefined,
  {
    title,
    loadingLabel,
    skeleton,
    labels = defaultLabels,
  }: {
    title: string;
    loadingLabel?: string | undefined;
    /** The view's skeleton, shown while loading instead of a spinner. */
    skeleton?: ArtifactsNode;
    labels?: ArtifactsLabels | undefined;
  },
) {
  if (resource?.data !== undefined) return null;
  if (resource?.error) {
    return ArtifactsErrorState(h, {
      title,
      error: resource.error,
      onRetry: resource.refetch,
      retrying: resource.isFetching,
      labels,
    });
  }
  if (skeleton != null && skeleton !== false) {
    return ArtifactsSkeleton(h, {
      label: loadingLabel,
      children: skeleton,
      labels,
    });
  }
  return ArtifactsLoading(h, { label: loadingLabel, labels });
}

/**
 * A failed reload while the old data stays on screen: a compact error with
 * Try again above the data, so the user knows it may be out of date.
 */
export function staleError<T, M>(
  h: Html.H<M>,
  resource: ArtifactsResource<T, M> | undefined,
  title: string,
  labels: ArtifactsLabels = defaultLabels,
) {
  if (resource?.data === undefined || !resource.error) return null;
  return ArtifactsErrorBanner(h, {
    title,
    error: resource.error,
    onRetry: resource.refetch,
    retrying: resource.isFetching,
    className: "pb-0",
    labels,
  });
}

/** Keep page-one errors above the rows and continuation errors at the cursor. */
export function staleListError<T, M>(
  h: Html.H<M>,
  list: ArtifactsLoadedList<T, M> | undefined,
  title: string,
  labels: ArtifactsLabels = defaultLabels,
) {
  if (!list?.error || !list.data?.items.length || list.failed === "more")
    return null;
  return ArtifactsErrorBanner(h, {
    title,
    error: list.error,
    onRetry: list.retry,
    retrying: list.isFetching,
    labels,
  });
}

export function ArtifactsListFooter<T, M>(
  h: Html.H<M>,
  {
    list,
    title,
    disabled = false,
    retryLabel,
    retryIcon,
    labels = defaultLabels,
  }: {
    list: ArtifactsLoadedList<T, M> | undefined;
    title: string;
    disabled?: boolean | undefined;
    retryLabel?: string | undefined;
    retryIcon?: IconProp<M> | undefined;
    labels?: ArtifactsLabels | undefined;
  },
) {
  if (!list?.data?.hasMore) return null;
  const error = list.failed === "more" && list.error;
  return h.div.class(FOOTER_CLASSES).children(
    error && !list.isFetching
      ? h.span.attr("role", "alert").class("sr-only").children(title)
      : null,
    Button(h, {
      type: "button",
      size: "sm",
      variant: "secondary",
      disabled,
      icon: error && !list.isFetching ? retryIcon : undefined,
      "aria-busy": list.isFetching ?? undefined,
      className: "shrink-0",
      loading: Boolean(list.isFetching),
      onClick: error ? list.retry : list.loadMore,
      children: list.isFetching
        ? labels.loading
        : error
          ? (retryLabel ?? labels.retryPage)
          : labels.loadMore,
    }),
  );
}

// =============================================================================
// Keyboard: arrow keys move between the rows of a list
// =============================================================================

const ROW = "[data-artifacts-row]";

/**
 * Arrow Up and Down, Home and End move focus between the focusable rows
 * (`data-artifacts-row`) of a list (`data-artifacts-rows`), so a long list
 * does not take one Tab per row. `row` is the row the key went to. The
 * `ArtifactsRowKeys` mount calls it for every row of its list.
 */
export function onRowKeyDown(event: KeyboardEvent, row: HTMLElement) {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  const list = row.closest("[data-artifacts-rows]");
  const rows = list ? [...list.querySelectorAll<HTMLElement>(ROW)] : [];
  const index = rows.indexOf(row);
  if (index < 0) return;
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? rows.length - 1
        : event.key === "ArrowDown"
          ? Math.min(rows.length - 1, index + 1)
          : Math.max(0, index - 1);
  event.preventDefault();
  rows[next]?.focus();
}

/**
 * Put on a list (`data-artifacts-rows`): runs `onRowKeyDown` for keys on its
 * rows, as React puts it on each row.
 */
export const ArtifactsRowKeys = Mount.make(
  "ArtifactsRowKeys",
  {},
  (list: HTMLElement) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const keyDown = (event: KeyboardEvent) => {
          if (event.defaultPrevented) return;
          const row = (event.target as Element | null)?.closest<HTMLElement>(
            ROW,
          );
          if (row && list.contains(row)) onRowKeyDown(event, row);
        };
        list.addEventListener("keydown", keyDown);
        return keyDown;
      }),
      (keyDown) =>
        Effect.sync(() => list.removeEventListener("keydown", keyDown)),
    ).pipe(Effect.andThen(Effect.never)),
);

// =============================================================================
// DirectoryRows: a windowed flat directory
// =============================================================================

const Range = Schema.Struct({
  start: Schema.Number,
  end: Schema.Number,
  height: Schema.Number,
});

const DirectoryRowsMessage = UiSchema.TaggedEnum({
  Measured: { range: Range },
  Focused: { index: Schema.Number },
  Jumped: { index: Schema.Number },
});
type DirectoryRowsMessage = typeof DirectoryRowsMessage.Type;

/**
 * React's layout effects: windows the rows by the scroll container, reveals
 * `current` once, and moves focus between rows that may not be drawn yet.
 */
const WindowDirectoryRows = Mount.makeStream(
  "ArtifactsDirectoryRows",
  {
    args: {
      count: Schema.Number,
      gitlinks: Schema.Array(Schema.Number),
      currentIndex: Schema.Number,
      current: Schema.NullOr(Schema.String),
      jumpSeq: Schema.Number,
      jump: Schema.Number,
    },
  },
  (el: HTMLUListElement, initial, changes) =>
    Stream.callback<DirectoryRowsMessage>((queue) =>
      Effect.gen(function* () {
        let args = initial;
        const container = el.closest<HTMLElement>("[data-directory-scroll]");
        if (!container) return;
        const pane =
          getComputedStyle(container).overflowY === "visible"
            ? null
            : container;
        const scroller: HTMLElement | Window = pane ?? window;
        let prev = { start: 0, end: 48, height: 0 };
        let revealed: string | undefined;
        const reveal = () => {
          if (
            !prev.height ||
            args.current === null ||
            revealed === args.current ||
            args.currentIndex < 0
          )
            return;
          revealed = args.current;
          const top = el.offsetTop + args.currentIndex * prev.height;
          if (top + prev.height > container.clientHeight)
            container.scrollTop = top - container.clientHeight / 3;
        };
        const sync = () => {
          const height =
            el.querySelector<HTMLElement>(":scope > li")?.offsetHeight;
          if (!height) return;
          const { count } = args;
          const offset = pane
            ? pane.scrollTop - el.offsetTop
            : -el.getBoundingClientRect().top;
          const size = pane?.clientHeight ?? window.innerHeight;
          const start = Math.min(
            count - 1,
            Math.max(0, Math.floor(offset / height) - 8),
          );
          const end = Math.min(count, start + Math.ceil(size / height) + 17);
          if (
            prev.start === start &&
            prev.end === end &&
            prev.height === height
          )
            return;
          prev = { start, end, height };
          Queue.offerUnsafe(
            queue,
            DirectoryRowsMessage.Measured({ range: prev }),
          );
        };
        const indexOf = (target: EventTarget | null) => {
          const row = (target as Element | null)?.closest<HTMLElement>(
            "[data-index]",
          );
          return row ? Number(row.dataset.index) : undefined;
        };
        const onFocus = (event: FocusEvent) => {
          const index = indexOf(event.target);
          if (index !== undefined)
            Queue.offerUnsafe(queue, DirectoryRowsMessage.Focused({ index }));
        };
        const onKeyDown = (event: KeyboardEvent) => {
          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
            return;
          const i = indexOf(event.target);
          if (i === undefined) return;
          const { count, gitlinks } = args;
          const step = event.key === "ArrowUp" || event.key === "End" ? -1 : 1;
          let dest =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? count - 1
                : i + step;
          while (gitlinks.includes(dest)) dest += step;
          if (dest < 0 || dest >= count || dest === i) return;
          event.stopPropagation();
          event.preventDefault();
          Queue.offerUnsafe(
            queue,
            DirectoryRowsMessage.Jumped({ index: dest }),
          );
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            sync();
            reveal();
            scroller.addEventListener("scroll", sync, { passive: true });
            el.addEventListener("focus", onFocus, true);
            el.addEventListener("keydown", onKeyDown, true);
            const observer =
              typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(sync)
                : undefined;
            observer?.observe(container);
            observer?.observe(el);
            return observer;
          }),
          (observer) =>
            Effect.sync(() => {
              scroller.removeEventListener("scroll", sync);
              el.removeEventListener("focus", onFocus, true);
              el.removeEventListener("keydown", onKeyDown, true);
              observer?.disconnect();
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const jumped = next.jumpSeq !== args.jumpSeq;
            args = next;
            sync();
            reveal();
            if (jumped)
              el.querySelector<HTMLElement>(
                `[data-index="${next.jump}"] [data-artifacts-row]`,
              )?.focus();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/** The windowing state of `DirectoryRows`. Use `DirectoryRows(h, props)`. */
export const DirectoryRowsComponent = Html.component({
  name: "ArtifactsDirectoryRows",
  props: Schema.Struct({
    count: Schema.Number,
    gitlinks: Schema.Array(Schema.Number),
    currentIndex: Schema.Number,
    current: Schema.NullOr(Schema.String),
  }),
  model: Schema.Struct({
    range: Range,
    focus: Schema.Number,
    jumpSeq: Schema.Number,
  }),
  message: DirectoryRowsMessage,
  restore: false,
}).make({
  init: () => ({
    range: { start: 0, end: 48, height: 0 },
    focus: -1,
    jumpSeq: 0,
  }),
  update: {
    Measured: ($, { range }) => $.evolve({ range }),
    Focused: ($, { index }) =>
      index === $.model.focus ? $ : $.evolve({ focus: index }),
    Jumped: ($, { index }) =>
      $.evolve({ focus: index, jumpSeq: $.model.jumpSeq + 1 }),
  },
  parts: (p, model) => {
    const { count, gitlinks, currentIndex, current } = p.props;
    const windowed = count > 25;
    const { range, focus } = model;
    const indices: number[] = [];
    for (
      let i = windowed ? Math.min(range.start, count - 1) : 0;
      i < (windowed ? Math.min(count, range.end) : count);
      i++
    )
      indices.push(i);
    if (windowed && focus >= 0 && focus < count && !indices.includes(focus)) {
      if (focus < range.start) indices.unshift(focus);
      else indices.push(focus);
    }
    const size = windowed ? range.height : 0;
    return {
      indices,
      list: p.part((b) => {
        let el = (b as any).attr("data-artifacts-rows", "");
        if (size)
          el = el.style({
            paddingTop: `${indices[0]! * size}px`,
            paddingBottom: `${(count - 1 - indices.at(-1)!) * size}px`,
          });
        if (windowed)
          el = el.onMount(
            WindowDirectoryRows({
              count,
              gitlinks,
              currentIndex,
              current,
              jumpSeq: model.jumpSeq,
              jump: focus,
            }),
          );
        return el;
      }),
      item: p.part((b, i: number, n: number) => {
        const gap = n ? i - indices[n - 1]! - 1 : 0;
        let el = (b as any).attrs({
          "data-index": String(i),
          "aria-posinset": String(i + 1),
          "aria-setsize": String(count),
        });
        if (gap) el = el.style({ marginTop: `${gap * size}px` });
        return el;
      }),
    };
  },
});

type DirectoryRowsParts = Parameters<
  NonNullable<Parameters<typeof DirectoryRowsComponent>[1]["view"]>
>[0];

/** A flat directory keeps the same scroll container as its breadcrumbs,
 * recent files and README. Measure a real row so the phone and desktop
 * variants can share windowing without hard-coding font or target sizes. */
export function DirectoryRows<M>(
  h: Html.H<M>,
  {
    entries,
    render,
    className,
    current,
    key,
  }: {
    entries: readonly ArtifactsTreeEntry[];
    render: (entry: ArtifactsTreeEntry) => ArtifactsNode;
    className: string;
    current?: string | undefined;
    key?: string | undefined;
  },
) {
  const gitlinks: number[] = [];
  entries.forEach((entry, i) => entry.type === "gitlink" && gitlinks.push(i));
  return (DirectoryRowsComponent as any)(h, {
    ...(key !== undefined ? { key } : {}),
    props: {
      count: entries.length,
      gitlinks,
      currentIndex:
        current === undefined
          ? -1
          : entries.findIndex((e) => e.name === current),
      current: current ?? null,
    },
    view: (rows: DirectoryRowsParts) =>
      rows.list(h.ul.class(className)).children(
        ...rows.indices.map((i, n) => {
          const entry = entries[i]!;
          return rows
            .item(h.li.key(entry.name), i, n)
            .children(render(entry) as any);
        }),
      ),
  });
}

/** A `<ul>` of rows; the last row drops its divider. */
export const LIST_CLASSES = "m-0 list-none p-0 [&>li:last-child>*]:border-b-0";

/** Row classes shared by every list, after the reference's `.cfa-row`. */
export const ROW_CLASSES =
  "flex w-full min-w-0 items-center gap-2.5 border-b border-kumo-hairline px-4 py-2.5 text-left text-sm text-kumo-default no-underline";

/** Hover and focus for rows that are links or buttons. */
export const INTERACTIVE_ROW_CLASSES =
  "cursor-pointer hover:bg-kumo-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kumo-brand";

/**
 * A row in a phone sheet: 48px at least, so a thumb hits it. Put it on
 * full-width links and buttons inside `LayerDialog.Body` (`-mx-4` undoes its
 * padding).
 */
export const SHEET_ROW_CLASSES =
  "-mx-4 flex min-h-12 w-[calc(100%+2rem)] min-w-0 cursor-pointer items-center gap-3 px-4 py-1.5 text-left text-base text-kumo-default no-underline hover:bg-kumo-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kumo-brand data-current:bg-kumo-tint data-current:font-medium data-shown:bg-kumo-tint data-shown:font-medium";

/**
 * Around a phone sheet's search and list: the sheet opens at its full
 * height, so it doesn't jump as results change or a folder opens.
 * LayerDialog caps a sheet at 85dvh; 8.5rem is its handle, title and
 * description.
 */
export const SHEET_BODY_CLASSES =
  "min-h-[calc(85dvh-8.5rem-env(safe-area-inset-bottom,0px))] text-pretty";

/** A titled group of rows in a phone sheet; renders nothing when empty. */
export function ArtifactsSheetGroup<M>(
  h: Html.H<M>,
  {
    title,
    children,
  }: {
    title: string;
    children: ReadonlyArray<unknown>;
  },
) {
  if (children.length === 0) return null;
  return [
    h.p
      .class("m-0 pt-3 pb-1 text-xs font-medium text-kumo-subtle")
      .children(title),
    h.ul.class("m-0 list-none p-0").children(...(children as any[])),
  ];
}

/** The search field on top of a phone sheet: it stays put as the list scrolls under it. */
export function ArtifactsSheetSearch<M>(
  h: Html.H<M>,
  {
    value,
    onValueChange,
    label,
    placeholder,
    onKeyDown,
  }: {
    value: string;
    onValueChange?: ((value: string) => M) | undefined;
    label: string;
    placeholder: string;
    onKeyDown?: View.Handler<M, Html.KeyPayload> | undefined;
  },
) {
  return h.div.class("sticky top-0 z-10 -mx-4 bg-kumo-base px-4 pb-2").children(
    InputGroup(h, {
      size: "lg",
      children: [
        InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
        InputGroup.Input(h, {
          type: "search",
          "aria-label": label,
          placeholder,
          spellCheck: false,
          attrs: {
            autocapitalize: "none",
            autocorrect: "off",
            enterkeyhint: "go",
          },
          value,
          onValueChange,
          onKeyDown,
        }),
      ],
    }),
  );
}

/** The explorer's morph: 200 ms on its emphasized curve, none with reduced motion. */
export const ARTIFACTS_MORPH_CLASSES =
  "transition-[width,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";

/**
 * React's focus effects: focuses the field when the search opens, a click on
 * the open button focuses the field, and closing from inside puts focus back
 * on the button.
 */
const MorphFocus = Mount.makeStream(
  "ArtifactsSearchMorph",
  { args: { open: Schema.Boolean } },
  (root: HTMLElement, initial, changes) =>
    Stream.callback<never>(() =>
      Effect.gen(function* () {
        const [trigger, input] = root.children as unknown as [
          HTMLButtonElement,
          HTMLInputElement,
        ];
        let open = initial.open;
        const onClick = () => {
          if (open) input.focus();
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => trigger.addEventListener("click", onClick)),
          () =>
            Effect.sync(() => trigger.removeEventListener("click", onClick)),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const active = root.ownerDocument.activeElement;
            if (next.open && !open) input.focus();
            else if (
              !next.open &&
              open &&
              (root.contains(active) ||
                active === root.ownerDocument.body ||
                active === null)
            )
              trigger.focus();
            open = next.open;
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/**
 * A search that starts as a ghost icon button and grows into a field, after
 * the Artifacts explorer's file search. Escape or the X closes it, putting
 * focus back on the button: `onOpenChange(false)` also clears the text, so
 * the caller empties `value` with it (React calls `onValueChange("")` too).
 */
export function ArtifactsSearchMorph<M>(
  h: Html.H<M>,
  {
    busy = false,
    open,
    onOpenChange,
    value,
    onValueChange,
    label,
    placeholder,
    cancelLabel,
    openClassName,
    className,
    disabled,
    onKeyDown,
    triggerProps,
    inputProps,
  }: {
    busy?: boolean | undefined;
    open: boolean;
    onOpenChange?: ((open: boolean) => M | undefined) | undefined;
    value: string;
    onValueChange?: ((value: string) => M | undefined) | undefined;
    /** Names the button and the field. */
    label: string;
    placeholder?: string | undefined;
    cancelLabel: string;
    /** Its width when open; it is a square when closed. */
    openClassName: string;
    className?: string | undefined;
    disabled?: boolean | undefined;
    /** Keys in the field other than Escape. */
    onKeyDown?: ((key: Html.KeyPayload) => M | undefined) | undefined;
    triggerProps?:
      | (Record<`data-${string}`, string> & {
          "aria-keyshortcuts"?: string;
        })
      | undefined;
    inputProps?: Record<`data-${string}`, string> | undefined;
  },
) {
  const close = () => onOpenChange?.(false);
  return h.div
    .attrs({
      "data-artifacts-search": "",
      "data-open": open ? "" : undefined,
    })
    .class(
      cn(
        "flex h-6.5 shrink-0 items-center overflow-hidden rounded-md ring",
        ARTIFACTS_MORPH_CLASSES,
        open
          ? cn(
              "bg-kumo-base pr-0.5 pl-2 ring-kumo-line focus-within:ring-kumo-brand",
              openClassName,
            )
          : "w-6.5 justify-center ring-transparent hover:bg-kumo-tint has-[:focus-visible]:ring-kumo-brand",
        disabled && "pointer-events-none opacity-50",
        className,
      ),
    )
    .onMount(MorphFocus({ open }))
    .children(
      h.button
        .attrs({
          ...triggerProps,
          type: "button",
          "aria-label": label,
          title: label,
          "aria-expanded": open ? "true" : "false",
          // Open, it is the field's icon; the field takes the focus.
          tabindex: open ? "-1" : undefined,
        })
        .disabled(Boolean(disabled))
        .on("click", () => (open ? undefined : onOpenChange?.(true)))
        .class(
          cn(
            "flex shrink-0 items-center justify-center text-kumo-default outline-none",
            open
              ? "size-4 cursor-default text-kumo-subtle"
              : "size-6.5 cursor-pointer",
          ),
        )
        .children(
          busy
            ? Loader(h, { size: 14 })
            : Icon(h, MagnifyingGlassIcon, { className: "size-3.5" }),
        ),
      h.input
        .attrs({
          ...inputProps,
          "aria-busy": busy ? "true" : "false",
          type: "search",
          spellcheck: "false",
          tabindex: open ? undefined : "-1",
          "aria-hidden": open ? undefined : "true",
          "aria-label": label,
          placeholder,
        })
        .value(value)
        .on("input", ({ value }) => onValueChange?.(value))
        .on(
          "keydown",
          (payload) =>
            payload.key === "Escape" ? close() : onKeyDown?.(payload),
          { preventDefault: true },
        )
        .class(
          cn(
            "min-w-0 bg-transparent text-xs text-kumo-default transition-opacity duration-150 outline-none placeholder:text-kumo-subtle motion-reduce:transition-none [&::-webkit-search-cancel-button]:appearance-none",
            open
              ? "ml-1.5 flex-1 opacity-100"
              : "pointer-events-none w-0 flex-none opacity-0",
          ),
        ),
      h.button
        .attrs({
          type: "button",
          tabindex: open ? undefined : "-1",
          "aria-hidden": open ? undefined : "true",
          "aria-label": cancelLabel,
          title: cancelLabel,
        })
        .on("click", close)
        .class(
          cn(
            "flex shrink-0 items-center justify-center rounded text-kumo-subtle transition-[opacity,transform,width] duration-150 ease-out hover:bg-kumo-tint hover:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none motion-reduce:transition-none",
            open
              ? "ml-0.5 size-5 scale-100 opacity-100"
              : "pointer-events-none w-0 scale-75 opacity-0",
          ),
        )
        .children(Icon(h, XIcon, { className: "size-3" })),
    );
}

/**
 * Kumo's Badge rings itself when a link around it is hovered. Rows here are
 * links, and their badges are labels, not controls: they stay still.
 */
export const STATIC_BADGE_CLASSES = "[a:hover_&]:ring-0";

/** Compact inline retry for transient file-list failures (never shown for 413 size limits). */
export function ArtifactsFileListRetry<M>(
  h: Html.H<M>,
  {
    onRetry,
    retrying,
    className,
    labels = defaultLabels,
  }: {
    onRetry?: M | undefined;
    retrying?: boolean | undefined;
    className?: string | undefined;
    labels?: ArtifactsLabels | undefined;
  } = {},
) {
  return h.div
    .attr("role", "status")
    .class(
      cn(
        "flex flex-wrap items-center justify-center gap-2 border-t border-kumo-hairline px-4 py-2 text-xs text-kumo-subtle",
        className,
      ),
    )
    .children(
      h.span.children(labels.fileListInlineError),
      onRetry !== undefined
        ? Button(h, {
            type: "button",
            size: "sm",
            variant: "ghost",
            loading: Boolean(retrying),
            onClick: onRetry,
            children: labels.tryAgain,
          })
        : null,
    );
}

// =============================================================================
// ArtifactsMatches: ranked search results, 50 at a time
// =============================================================================

const MatchesMessage = UiSchema.TaggedEnum({ ClickedShowMore: {} });

/** The page size state of `ArtifactsMatches`. Use `ArtifactsMatches(h, props)`. */
export const ArtifactsMatchesComponent = Html.component({
  name: "ArtifactsMatches",
  model: Schema.Struct({ limit: Schema.Number }),
  message: MatchesMessage,
  restore: false,
}).make({
  init: () => ({ limit: 50 }),
  update: {
    ClickedShowMore: ($) => $.evolve({ limit: $.model.limit + 50 }),
  },
  parts: (p, model) => ({
    limit: model.limit,
    showMore: p.part((b) =>
      (b as any).on("click", MatchesMessage.ClickedShowMore()),
    ),
  }),
});

type ArtifactsMatchesParts = Parameters<
  NonNullable<Parameters<typeof ArtifactsMatchesComponent>[1]["view"]>
>[0];

/** Both pickers page through the same ranking, including matches past the first 50. */
export function ArtifactsMatches<M>(
  h: Html.H<M>,
  {
    paths,
    recent,
    query,
    row,
    complete = true,
    foldersRead = 0,
    walking = false,
    onKeepSearching,
    labels = defaultLabels,
    key,
  }: {
    paths: readonly string[] | undefined;
    recent: readonly string[];
    query: string;
    row: (path: string) => ArtifactsNode;
    complete?: boolean | undefined;
    foldersRead?: number | undefined;
    walking?: boolean | undefined;
    onKeepSearching?: M | undefined;
    labels?: ArtifactsLabels | undefined;
    key?: string | undefined;
  },
) {
  const matches = findPaths(paths ?? [], query, recent);
  if (!matches.length) {
    if (!complete) {
      return ArtifactsEmpty(h, {
        icon: Icon(h, MagnifyingGlassIcon, { size: 32 }),
        title: labels.noMatchInFolders(foldersRead),
        contents:
          onKeepSearching !== undefined
            ? Button(h, {
                type: "button",
                variant: "secondary",
                size: "sm",
                loading: walking,
                onClick: onKeepSearching,
                children: labels.keepSearching,
              })
            : undefined,
      });
    }
    return ArtifactsEmpty(h, {
      icon: Icon(h, MagnifyingGlassIcon, { size: 32 }),
      title: labels.noFileMatches(query.trim()),
    });
  }
  return (ArtifactsMatchesComponent as any)(h, {
    ...(key !== undefined ? { key } : {}),
    view: (page: ArtifactsMatchesParts) => {
      const visible = matches.slice(0, page.limit);
      return fragment(
        h,
        h.ul
          .class(LIST_CLASSES)
          .attr("data-artifacts-rows", "")
          .children(...visible.map((path) => row(path) as any)),
        h.div
          .class(cn(FOOTER_CLASSES, "flex-wrap items-center gap-3"))
          .children(
            h.span
              .attr("role", "status")
              .class("text-xs text-kumo-subtle")
              .children(labels.matchCount(visible.length, matches.length)),
            visible.length < matches.length
              ? page.showMore(
                  Button(h, {
                    variant: "secondary",
                    size: "sm",
                    children: labels.showMore,
                  }) as any,
                )
              : null,
            !complete && onKeepSearching !== undefined
              ? Button(h, {
                  type: "button",
                  variant: "secondary",
                  size: "sm",
                  loading: walking,
                  onClick: onKeepSearching,
                  children: labels.keepSearching,
                })
              : null,
          ),
      );
    },
  });
}

/**
 * Nearest vertically scrollable ancestor strictly inside `[data-artifacts-root]`.
 * Stops before `document.body` and `document.documentElement` so callers never
 * scroll `window`.
 */
export function findArtifactsScrollContainer(
  element: HTMLElement,
): HTMLElement | null {
  const root = element.closest<HTMLElement>("[data-artifacts-root]");
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) {
      return null;
    }
    const { overflowY } = getComputedStyle(node);
    if (
      (overflowY === "auto" ||
        overflowY === "scroll" ||
        overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight
    ) {
      return node;
    }
    if (node === root) return null;
  }
  return null;
}

/**
 * Scrolls `target` into view inside its nearest internal artifacts scroll
 * container. Does nothing when no internal scrollable container exists — never
 * falls back to scrolling `window`.
 */
export function scrollElementIntoContainer(
  target: HTMLElement,
  options?: { block?: "start" | "nearest"; behavior?: ScrollBehavior },
): boolean {
  const container = findArtifactsScrollContainer(target);
  if (!container) return false;

  const targetRect = target.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  const block = options?.block ?? "start";

  let nextTop: number;
  if (block === "nearest") {
    if (targetRect.top < containerRect.top) {
      nextTop = targetRect.top - containerRect.top + container.scrollTop;
    } else if (targetRect.bottom > containerRect.bottom) {
      nextTop = targetRect.bottom - containerRect.bottom + container.scrollTop;
    } else {
      return false;
    }
  } else {
    nextTop = targetRect.top - containerRect.top + container.scrollTop;
  }

  const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
  const top = Math.max(0, Math.min(maxTop, nextTop));
  if (Math.abs(top - container.scrollTop) < 1) return false;

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = prefersReducedMotion
    ? "auto"
    : (options?.behavior ?? "auto");

  if (typeof container.scrollTo === "function") {
    container.scrollTo({ top, behavior });
  } else {
    container.scrollTop = top;
  }
  return true;
}
