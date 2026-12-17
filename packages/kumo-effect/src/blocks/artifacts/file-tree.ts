/**
 * FileTree: a virtualized, single-selection file browser.
 *
 * A headless `FileTreeComponent` owns the expanded folders, the selection
 * when uncontrolled, the keyboard cursor, the scroll position and the
 * viewport measurement; the `FileTree(h, props)` wrapper draws the rows with
 * the caller's `h`, so `renderIcon`, `renderLabel` and `renderTrailing` are
 * the caller's views. `onSelect` and `onExpandedChange` are messages.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { FileIcon } from "../../icons/phosphor/File.ts";
import { FolderIcon } from "../../icons/phosphor/Folder.ts";
import { cn } from "../../utils/cn.ts";
import type { ArtifactsNode, ArtifactsRender } from "./artifacts-types.ts";
import {
  indexFileTree,
  parents,
  sortDirectories,
  visibleRows,
  type FileTreeIndex,
  type TreeRow,
} from "./file-tree-model.ts";

export { indexFileTree, type FileTreeIndex } from "./file-tree-model.ts";

export const KUMO_FILE_TREE_VARIANTS = {
  density: {
    compact: {
      classes: "text-xs",
      height: 24,
      description: "Compact rows for dense navigation.",
    },
    default: {
      classes: "text-sm",
      height: 28,
      description: "Standard repository rows.",
    },
    relaxed: {
      classes: "text-sm",
      height: 36,
      description: "Larger pointer targets.",
    },
  },
} as const;
export const KUMO_FILE_TREE_DEFAULT_VARIANTS = { density: "default" } as const;

export type KumoFileTreeDensity = keyof typeof KUMO_FILE_TREE_VARIANTS.density;

export interface FileTreeItem {
  /** Full slash-separated path, even for a compacted row. */
  path: string;
  label: string;
  directory: boolean;
  expanded: boolean;
}

export interface FileTreeProps<M> {
  /** Repository-relative paths. Append a slash for an empty directory. Accepts a shared index for lazy folders. */
  paths: readonly string[] | FileTreeIndex;
  /** Active file. Pass null for no selection. */
  selectedPath?: string | null | undefined;
  /** Folder to open when navigating to a directory without a selected file. */
  directoryPath?: string | undefined;
  /** Sent on activation, never just for moving focus. */
  onSelect?: ((path: string) => M | undefined) | undefined;
  /** Return a URL to render native links. Modified clicks use the browser. */
  getHref?: ((path: string) => string | undefined) | undefined;
  /** Sent with the visible expanded folders, including ancestors opened during reveal. */
  onExpandedChange?: ((paths: readonly string[]) => M | undefined) | undefined;
  /** Start with every known folder expanded. */
  defaultExpandAll?: boolean | undefined;
  /** Combine chains of folders as space allows. */
  compactFolders?: boolean | undefined;
  /** Keep up to two ancestor folders visible as the user scrolls. */
  stickyFolders?: boolean | undefined;
  density?: KumoFileTreeDensity | undefined;
  /**
   * Expand ancestors, scroll into view and focus the row without selecting
   * it (React's `FileTreeHandle.reveal`). A new `key` reveals again.
   */
  reveal?: { readonly path: string; readonly key: number } | undefined;
  /** Override the default file and folder icons. */
  renderIcon?: ArtifactsRender<FileTreeItem> | undefined;
  /** Override the label, e.g. to preserve a long filename's extension. */
  renderLabel?: ArtifactsRender<FileTreeItem> | undefined;
  /** Render trailing content at the right end of a row, such as diff stats or status indicators. */
  renderTrailing?: ArtifactsRender<FileTreeItem> | undefined;
  /** Accessible tree name. */
  "aria-label"?: string | undefined;
  className?: string | undefined;
  /** Other attributes on the tree element, such as `data-artifacts-rows`. */
  attrs?: Readonly<Record<string, string | undefined>> | undefined;
  /** Tells several FileTrees under one parent apart. */
  key?: string | undefined;
}

const OVERSCAN = 6;
const INSET = 6;
function isIndex(
  value: readonly string[] | FileTreeIndex,
): value is FileTreeIndex {
  return !Array.isArray(value);
}

// =============================================================================
// Derived rows, cached per input like React's useMemo
// =============================================================================

const sorted = new WeakMap<object, ReturnType<typeof sortDirectories>>();
const sourceOf = (paths: readonly string[] | FileTreeIndex) => {
  let source = sorted.get(paths);
  if (!source) {
    source = sortDirectories(
      isIndex(paths) ? paths : indexFileTree(paths as readonly string[]),
    );
    sorted.set(paths, source);
  }
  return source;
};

const measurers = new Map<string, (label: string) => number>();
const measurerFor = (font: string) => {
  let measure = measurers.get(font);
  if (!measure) {
    const ctx =
      font && typeof document !== "undefined"
        ? document.createElement("canvas").getContext("2d")
        : null;
    if (ctx) ctx.font = font;
    measure = (label: string) =>
      ctx?.measureText(label).width ?? label.length * 7;
    measurers.set(font, measure);
  }
  return measure;
};

let lastRows:
  | {
      readonly key: readonly unknown[];
      readonly value: ReturnType<typeof visibleRows>;
    }
  | undefined;
const rowsOf = (props: Props, model: Model) => {
  const key = [
    props.paths,
    model.open,
    props.compactFolders,
    model.box.width,
    model.box.font,
  ];
  if (lastRows && lastRows.key.every((part, i) => part === key[i]))
    return lastRows.value;
  const value = visibleRows(
    sourceOf(props.paths),
    new Set(model.open),
    props.compactFolders,
    model.box.width,
    measurerFor(model.box.font),
  );
  lastRows = { key, value };
  return value;
};

// =============================================================================
// The headless component
// =============================================================================

const Box = Schema.Struct({
  width: Schema.Number,
  height: Schema.Number,
  font: Schema.String,
  hidden: Schema.Boolean,
});

const Request = Schema.Struct({ path: Schema.String, focus: Schema.Boolean });

const Props = Schema.Struct({
  paths: Schema.Any,
  controlled: Schema.Boolean,
  selectedPath: Schema.NullOr(Schema.String),
  directoryPath: Schema.optional(Schema.String),
  defaultExpandAll: Schema.Boolean,
  compactFolders: Schema.Boolean,
  stickyFolders: Schema.Boolean,
  density: Schema.Literals(["compact", "default", "relaxed"]),
  reveal: Schema.optional(
    Schema.Struct({ path: Schema.String, key: Schema.Number }),
  ),
});
type Props = typeof Props.Type & {
  readonly paths: readonly string[] | FileTreeIndex;
};

const Model = Schema.Struct({
  open: Schema.Array(Schema.String),
  ownSelection: Schema.NullOr(Schema.String),
  scroll: Schema.Number,
  cursor: Schema.NullOr(Schema.String),
  request: Schema.NullOr(Request),
  box: Box,
  typed: Schema.Struct({ text: Schema.String, at: Schema.Number }),
  focusWithin: Schema.Boolean,
  /** What the viewport mount applies after the next render. */
  apply: Schema.Struct({
    seq: Schema.Number,
    scrollTo: Schema.NullOr(Schema.Number),
    focus: Schema.NullOr(Schema.Number),
  }),
  /** The expanded folders last reported through `ExpandedChanged`. */
  expanded: Schema.NullOr(Schema.Array(Schema.String)),
});
type Model = typeof Model.Type;

const Message = UiSchema.TaggedEnum({
  Measured: { box: Box },
  Scrolled: { top: Schema.Number },
  FocusedRow: { path: Schema.String },
  ChangedFocusWithin: { within: Schema.Boolean },
  Activated: { index: Schema.Number },
  PressedKey: { index: Schema.Number, key: Schema.String, at: Schema.Number },
  ChangedTarget: {},
  RequestedReveal: { path: Schema.String },
});

export const FileTreeEvents = UiSchema.TaggedEnum({
  Selected: { path: Schema.String },
  ChangedExpanded: { paths: Schema.Array(Schema.String) },
});

const selectionOf = (props: Props, model: Model) =>
  props.controlled ? props.selectedPath : model.ownSelection;
const targetOf = (props: Props, model: Model) =>
  selectionOf(props, model) ||
  (props.directoryPath ? props.directoryPath + "/" : "");

const sizeOf = (props: Props) =>
  KUMO_FILE_TREE_VARIANTS.density[props.density].height;

/** React's `reveal`: opens the ancestors and asks to scroll to the row. */
const reveal = (model: Model, path: string, focus: boolean): Model => {
  const ancestors = parents(path);
  return {
    ...model,
    open: ancestors.every((p) => model.open.includes(p))
      ? model.open
      : [...new Set([...model.open, ...ancestors])],
    request: { path: path.replace(/\/$/, ""), focus },
  };
};

const toggle = (model: Model, path: string): Model => {
  const next = new Set(model.open);
  if (next.has(path)) next.delete(path);
  else for (const part of [...parents(path), path]) next.add(part);
  return { ...model, open: [...next] };
};

const move = (props: Props, model: Model, i: number): Model => {
  const row = rowsOf(props, model).rows[i];
  return row ? { ...model, request: { path: row.path, focus: true } } : model;
};

/**
 * React's request effect: scrolls by row index, then focuses. The row may
 * not be drawn yet, or its parent may still be loading; then the request
 * waits for the next change.
 */
const settle = (props: Props, model: Model): Model => {
  const { request } = model;
  if (!request || model.box.hidden) return model;
  const { rows, positions } = rowsOf(props, model);
  const i = positions.get(request.path);
  if (i === undefined) return model;
  const size = sizeOf(props);
  const { height } = model.box;
  const total = rows.length * size + INSET * 2;
  const top = Math.min(model.scroll, Math.max(0, total - height));
  const y = INSET + i * size;
  const pad = props.stickyFolders ? Math.min(2, rows[i]!.depth) * size : 0;
  let scroll = model.scroll;
  let scrollTo: number | null = null;
  if (y < top + pad || y + size > top + height) {
    scroll = scrollTo = Math.max(
      0,
      Math.min(total - height, y - Math.max(pad, height / 3)),
    );
  }
  return {
    ...model,
    scroll,
    cursor: request.focus || !model.focusWithin ? rows[i]!.path : model.cursor,
    request: null,
    apply: {
      seq: model.apply.seq + 1,
      scrollTo,
      focus: request.focus ? i : null,
    },
  };
};

/** Settles a pending request and reports a changed set of expanded folders. */
const finish = (
  $: {
    readonly set: (model: Model) => any;
  },
  props: Props,
  model: Model,
) => {
  const next = settle(props, model);
  const expanded = rowsOf(props, next)
    .rows.filter((row) => row.expanded)
    .map((row) => row.path);
  const prev = next.expanded;
  if (
    prev &&
    prev.length === expanded.length &&
    prev.every((p, i) => p === expanded[i])
  )
    return $.set(next);
  return $.set({ ...next, expanded }).emit(
    FileTreeEvents.ChangedExpanded({ paths: expanded }),
  );
};

const keyDown = (
  props: Props,
  model: Model,
  i: number,
  key: string,
  at: number,
): { model: Model; activate?: boolean } => {
  const { rows } = rowsOf(props, model);
  const row = rows[i];
  if (!row) return { model };
  switch (key) {
    case "ArrowDown":
      return { model: move(props, model, i + 1) };
    case "ArrowUp":
      return { model: move(props, model, i - 1) };
    case "Home":
      return { model: move(props, model, 0) };
    case "End":
      return { model: move(props, model, rows.length - 1) };
    case "ArrowRight":
      if (row.directory && !row.expanded)
        return { model: toggle(model, row.path) };
      if (rows[i + 1]?.parent === i)
        return { model: move(props, model, i + 1) };
      return { model };
    case "ArrowLeft":
      if (row.expanded) return { model: toggle(model, row.path) };
      return { model: move(props, model, row.parent) };
    case " ":
      return { model, activate: true };
    default: {
      const letter = key.toLocaleLowerCase();
      const text =
        (at - model.typed.at < 700 && model.typed.text !== letter
          ? model.typed.text
          : "") + letter;
      let next: Model = { ...model, typed: { at, text } };
      for (let n = text.length > 1 ? 0 : 1; n <= rows.length; n++) {
        const candidate = (i + n) % rows.length;
        if (
          rows[candidate]!.label.toLocaleLowerCase()
            .split("/")
            .some((part) => part.startsWith(text))
        ) {
          next = move(props, next, candidate);
          break;
        }
      }
      return { model: next };
    }
  }
};

/** Measures the tree's box, and applies the scroll and focus `settle` asks for. */
const FileTreeViewport = Mount.makeStream(
  "KumoFileTreeViewport",
  {
    args: {
      density: Schema.String,
      seq: Schema.Number,
      scrollTo: Schema.NullOr(Schema.Number),
      focus: Schema.NullOr(Schema.Number),
    },
  },
  (el: HTMLElement, initial, changes) =>
    Stream.callback<typeof Box.Type>((queue) =>
      Effect.gen(function* () {
        let last = "";
        // A scroll the box can't take yet, such as before its styles load,
        // is retried when it resizes.
        let pending: number | null = null;
        const scrollTo = (top: number) => {
          el.scrollTop = top;
          pending = Math.abs(el.scrollTop - top) < 1 ? null : top;
        };
        const sync = () => {
          if (pending !== null) scrollTo(pending);
          if (!el.clientHeight || !el.clientWidth) {
            if (el.closest("[hidden]") && last !== "hidden") {
              last = "hidden";
              Queue.offerUnsafe(queue, {
                width: 256,
                height: 320,
                font: "",
                hidden: true,
              });
            }
            return;
          }
          const { fontSize, fontFamily, fontWeight } = getComputedStyle(el);
          const font = fontWeight + " " + fontSize + " " + fontFamily;
          const box = {
            width: el.clientWidth,
            height: el.clientHeight,
            font,
            hidden: false,
          };
          const id = `${box.width} ${box.height} ${font}`;
          if (id === last) return;
          last = id;
          Queue.offerUnsafe(queue, box);
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            sync();
            if (typeof ResizeObserver === "undefined") return undefined;
            const observer = new ResizeObserver(sync);
            observer.observe(el);
            return observer;
          }),
          (observer) => Effect.sync(() => observer?.disconnect()),
        );
        let seq = -1;
        const apply = (args: typeof initial) => {
          if (args.seq === seq) return;
          seq = args.seq;
          if (args.scrollTo !== null) scrollTo(args.scrollTo);
          if (args.focus !== null)
            el.querySelector<HTMLElement>(
              '[data-tree-index="' + args.focus + '"]',
            )?.focus({ preventScroll: true });
        };
        // The server rendered the window `init` scrolled to.
        apply(initial);
        yield* Stream.runForEach(changes, (args) =>
          Effect.sync(() => {
            sync();
            apply(args);
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/** The stateful FileTree. Use `FileTree(h, props)`. */
export const FileTreeComponent = Html.component({
  name: "KumoFileTree",
  props: Props,
  model: Model,
  message: Message,
  events: FileTreeEvents,
  restore: false,
}).make({
  init: ($) => {
    const props = $.props as Props;
    const target = targetOf(props, {
      ownSelection: null,
    } as unknown as Model);
    const model: Model = {
      open: props.defaultExpandAll
        ? [...sourceOf(props.paths).keys()]
        : parents(target),
      ownSelection: null,
      scroll: 0,
      cursor: null,
      request: null,
      box: { width: 256, height: 320, font: "", hidden: false },
      typed: { text: "", at: 0 },
      focusWithin: false,
      apply: { seq: 0, scrollTo: null, focus: null },
      expanded: null,
    };
    return settle(props, target ? reveal(model, target, false) : model);
  },
  onPropsChange: (props, previous) => {
    if (
      props.reveal &&
      (props.reveal.key !== previous.reveal?.key ||
        props.reveal.path !== previous.reveal?.path)
    )
      return Message.RequestedReveal({ path: props.reveal.path });
    return props.selectedPath !== previous.selectedPath ||
      props.controlled !== previous.controlled ||
      props.directoryPath !== previous.directoryPath ||
      props.paths !== previous.paths
      ? Message.ChangedTarget()
      : undefined;
  },
  update: ($, message) => {
    const props = $.props as Props;
    const model = $.model;
    return Message.match(message, {
      Measured: ({ box }) => {
        // React reveals the target after its first measurement, so the
        // first real box reveals it again.
        const target = targetOf(props, model);
        const next = { ...model, box };
        return finish(
          $,
          props,
          !model.box.font && box.font && target
            ? reveal(next, target, false)
            : next,
        );
      },
      Scrolled: ({ top }) =>
        top === model.scroll ? $.set(model) : $.set({ ...model, scroll: top }),
      FocusedRow: ({ path }) =>
        $.set({ ...model, cursor: path, focusWithin: true }),
      ChangedFocusWithin: ({ within }) =>
        within === model.focusWithin
          ? $.set(model)
          : $.set({ ...model, focusWithin: within }),
      ChangedTarget: () => {
        const target = targetOf(props, model);
        return finish(
          $,
          props,
          target ? reveal(model, target, false) : { ...model, request: null },
        );
      },
      RequestedReveal: ({ path }) =>
        finish($, props, reveal(model, path, true)),
      Activated: ({ index }) => activate($, props, model, index),
      PressedKey: ({ index, key, at }) => {
        const result = keyDown(props, model, index, key, at);
        return result.activate
          ? activate($, props, result.model, index)
          : finish($, props, result.model);
      },
    });
  },
  parts: (p, model) => {
    const props = p.props as Props;
    const { rows, positions } = rowsOf(props, model);
    const selected = selectionOf(props, model);
    const size = sizeOf(props);
    const height = model.box.height;
    const tabIndex =
      model.cursor === null ? undefined : positions.get(model.cursor);
    const active =
      typeof tabIndex === "number"
        ? tabIndex
        : (positions.get(selected ?? "") ?? 0);
    const total = rows.length * size + INSET * 2;
    const top = Math.min(model.scroll, Math.max(0, total - height));
    const first = Math.max(0, Math.floor((top - INSET) / size));
    const start = Math.max(0, first - OVERSCAN);
    const stop = Math.min(
      rows.length,
      first + Math.ceil(height / size) + OVERSCAN + 1,
    );
    const visible = new Set<number>();
    for (let i = start; i < stop; i++) visible.add(i);
    // Retain the tab stop even when scrolling with a pointer.
    if (rows[active]) visible.add(active);
    const pinned = new Map<number, number>();
    if (props.stickyFolders && height >= size * 3) {
      let parent = rows[first]?.parent ?? -1;
      const stack: number[] = [];
      while (parent >= 0 && stack.length < 2) {
        stack.unshift(parent);
        parent = rows[parent]!.parent;
      }
      stack.forEach((i, slot) => {
        const limit = INSET + (rows[i]!.end - 1) * size;
        const offset = Math.min(top + slot * size, limit);
        if (offset > INSET + i * size) {
          pinned.set(i, offset);
          visible.add(i);
        }
      });
    }
    return {
      rows: rows as readonly TreeRow[],
      selected,
      active,
      size,
      total,
      pinned: pinned as ReadonlyMap<number, number>,
      visible: Array.from(visible).sort((a, b) => a - b),
      root: p.part((b) =>
        (b as any)
          .on("scroll", ({ top }: Html.ScrollPayload) =>
            Message.Scrolled({ top }),
          )
          .on("focusout", ({ within }: Html.FocusOutPayload) =>
            Message.ChangedFocusWithin({ within }),
          )
          .onMount(
            FileTreeViewport({
              density: props.density,
              ...model.apply,
            }).pipe(Mount.map((box) => Message.Measured({ box }))),
          ),
      ),
      row: p.part((b, i: number, link: boolean, intercept: boolean) => {
        const path = rows[i]!.path;
        let el = (b as any)
          .on("focus", () => Message.FocusedRow({ path }))
          .on(
            "keydown",
            ({ key, alt, ctrl, meta, composing }: Html.KeyPayload) => {
              if (alt || ctrl || meta || composing) return undefined;
              if (
                key.length !== 1 &&
                ![
                  "ArrowDown",
                  "ArrowUp",
                  "Home",
                  "End",
                  "ArrowRight",
                  "ArrowLeft",
                ].includes(key)
              )
                return undefined;
              if (key === "/") return undefined;
              return Message.PressedKey({ index: i, key, at: Date.now() });
            },
            { preventDefault: true },
          );
        if (!link) el = el.on("click", Message.Activated({ index: i }));
        else
          el = el.on(
            "click",
            ({ button, meta, ctrl, alt, shift }: Html.PointerPayload) =>
              button !== 0 || meta || ctrl || alt || shift
                ? undefined
                : Message.Activated({ index: i }),
            // With `onSelect`, the caller navigates; without, the browser does.
            intercept ? { preventDefault: true } : undefined,
          );
        return el;
      }),
    };
  },
});

function activate(
  $: { readonly set: (model: Model) => any },
  props: Props,
  model: Model,
  index: number,
) {
  const { rows } = rowsOf(props, model);
  const row = rows[index];
  if (!row) return finish($, props, model);
  if (row.directory) {
    let next = toggle(model, row.path);
    if (isPinned(props, model, index)) next = move(props, next, index);
    return finish($, props, next);
  }
  const next =
    props.controlled || model.ownSelection === row.path
      ? model
      : { ...model, ownSelection: row.path };
  const target = targetOf(props, next);
  const revealed =
    target !== targetOf(props, model) ? reveal(next, target, false) : next;
  return finish($, props, revealed).emit(
    FileTreeEvents.Selected({ path: row.path }),
  );
}

// Whether row `index` is drawn pinned: a click on a pinned folder scrolls
// back to it, as React's `activate` does.
function isPinned(props: Props, model: Model, index: number) {
  if (!props.stickyFolders) return false;
  const { rows } = rowsOf(props, model);
  const size = sizeOf(props);
  const height = model.box.height;
  if (height < size * 3) return false;
  const total = rows.length * size + INSET * 2;
  const top = Math.min(model.scroll, Math.max(0, total - height));
  const first = Math.max(0, Math.floor((top - INSET) / size));
  let parent = rows[first]?.parent ?? -1;
  const stack: number[] = [];
  while (parent >= 0 && stack.length < 2) {
    stack.unshift(parent);
    parent = rows[parent]!.parent;
  }
  return stack.some((i, slot) => {
    const limit = INSET + (rows[i]!.end - 1) * size;
    return i === index && Math.min(top + slot * size, limit) > INSET + i * size;
  });
}

type FileTreeParts = Parameters<
  NonNullable<Parameters<typeof FileTreeComponent>[1]["view"]>
>[0];

const hasContent = (value: ArtifactsNode) =>
  value !== null && value !== undefined && value !== false;

/**
 * A virtualized, single-selection file browser. Constrain its height to make it scroll.
 * @example
 * FileTree(h, { paths: ["README.md", "src/app.ts"], compactFolders: true, stickyFolders: true, className: "h-64" })
 */
export const FileTree = <M>(h: Html.H<M>, props: FileTreeProps<M>) => {
  const {
    paths,
    selectedPath,
    directoryPath,
    onSelect,
    getHref,
    onExpandedChange,
    defaultExpandAll = false,
    compactFolders = false,
    stickyFolders = false,
    density = KUMO_FILE_TREE_DEFAULT_VARIANTS.density,
    renderIcon,
    renderLabel,
    renderTrailing,
    "aria-label": label = "Files",
    className,
  } = props;
  const variant = KUMO_FILE_TREE_VARIANTS.density[density];
  return (FileTreeComponent as any)(h, {
    ...(props.key !== undefined ? { key: props.key } : {}),
    props: {
      paths,
      controlled: selectedPath !== undefined,
      selectedPath: selectedPath ?? null,
      ...(directoryPath !== undefined ? { directoryPath } : {}),
      defaultExpandAll,
      compactFolders,
      stickyFolders,
      density,
      ...(props.reveal !== undefined ? { reveal: props.reveal } : {}),
    },
    onEmit: {
      Selected: ({ path }: { path: string }) => onSelect?.(path),
      ChangedExpanded: ({ paths }: { paths: readonly string[] }) =>
        onExpandedChange?.(paths),
    },
    view: (tree: FileTreeParts) =>
      tree
        .root(
          h.div
            .attrs({ ...props.attrs, role: "tree", "aria-label": label })
            .class(
              cn(
                "relative min-h-0 [scrollbar-width:thin] overflow-auto overscroll-contain [overflow-anchor:none]",
                variant.classes,
                className,
              ),
            ),
        )
        .children(
          h.div
            .attr("role", "none")
            .style({ height: `${tree.total}px` })
            .children(
              ...tree.visible.map((i) => {
                const row = tree.rows[i]!;
                const { path, directory } = row;
                const item: FileTreeItem = {
                  path,
                  label: row.label,
                  directory,
                  expanded: row.expanded,
                };
                const isSelected = !directory && path === tree.selected;
                const offset = tree.pinned.get(i);
                const href = directory ? undefined : getHref?.(path);
                const customIcon = renderIcon?.(h, item);
                const customLabel = renderLabel?.(h, item);
                const trailing = renderTrailing?.(h, item);
                const base = (href === undefined ? h.button : h.a) as any;
                const el = tree
                  .row(
                    base.key(path),
                    i,
                    href !== undefined,
                    onSelect !== undefined,
                  )
                  .attrs({
                    type: href === undefined ? "button" : undefined,
                    href,
                    role: "treeitem",
                    tabindex: i === tree.active ? "0" : "-1",
                    title: path,
                    "aria-level": String(row.depth + 1),
                    "aria-posinset": String(row.position),
                    "aria-setsize": String(row.siblings),
                    "aria-expanded": directory
                      ? String(row.expanded)
                      : undefined,
                    "aria-selected": directory ? undefined : String(isSelected),
                    "aria-current": isSelected ? "page" : undefined,
                    "data-shown": isSelected ? "" : undefined,
                    "data-tree-index": String(i),
                    "data-sticky": offset !== undefined ? "" : undefined,
                    "data-path": path,
                    "aria-label": row.label,
                  })
                  .style({
                    top: `${offset ?? INSET + i * tree.size}px`,
                    height: `${tree.size}px`,
                    paddingLeft: `${8 + Math.min(row.depth * 12, 84)}px`,
                  })
                  .class(
                    cn(
                      "absolute inset-x-1.5 flex w-[calc(100%-0.75rem)] min-w-0 cursor-pointer items-center gap-1.5 rounded-md pr-2 text-left text-kumo-default no-underline hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset",
                      offset !== undefined && "z-1 bg-kumo-base",
                      isSelected && "bg-kumo-tint font-medium",
                    ),
                  );
                return el.children(
                  directory
                    ? Icon(h, CaretRightIcon, {
                        className: cn(
                          "size-3 shrink-0 text-kumo-subtle transition-transform motion-reduce:transition-none",
                          row.expanded && "rotate-90",
                        ),
                      }).attr("aria-hidden", "true")
                    : h.span.class("size-3 shrink-0"),
                  customIcon != null
                    ? (customIcon as any)
                    : directory
                      ? Icon(h, FolderIcon, {
                          weight: "fill",
                          className: "size-4 shrink-0 text-kumo-brand",
                        }).attr("aria-hidden", "true")
                      : Icon(h, FileIcon, {
                          className: "size-4 shrink-0 text-kumo-subtle",
                        }).attr("aria-hidden", "true"),
                  customLabel !== undefined
                    ? h.span
                        .class("min-w-0 flex-1")
                        .children(customLabel as any)
                    : h.span
                        .class("min-w-0 flex-1 truncate")
                        .children(row.label),
                  hasContent(trailing)
                    ? h.span
                        .class("ml-auto flex shrink-0 items-center gap-1")
                        .children(trailing as any)
                    : null,
                );
              }),
            ),
        ),
  });
};
