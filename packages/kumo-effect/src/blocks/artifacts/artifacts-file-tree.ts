import { Effect, Schema } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "../../components/button/button.ts";
import {
  LayerDialog,
  type LayerDialogParts,
} from "../../components/layer-dialog/layer-dialog.ts";
import { Icon } from "../../icons/icon.ts";
import { CaretDownIcon } from "../../icons/phosphor/CaretDown.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { FolderIcon } from "../../icons/phosphor/Folder.ts";
import { cn } from "../../utils/cn.ts";
import { fragment } from "../../utils/overlay.ts";
import { ArtifactsFileIcon } from "./artifacts-file-icon.ts";
import { ArtifactsLink, type ArtifactsView } from "./artifacts-context.ts";
import type { ArtifactsResource } from "./artifacts-resource.ts";
import type { ArtifactsError, ArtifactsTreeEntry } from "./artifacts-types.ts";
import { useCurrentRef } from "./artifacts-refs.ts";
import {
  ArtifactsFileLabel,
  ArtifactsFileListRetry,
  ArtifactsMatches,
  ArtifactsRowKeys,
  ArtifactsSheetGroup,
  ArtifactsSheetSearch,
  ArtifactsSkeletonText,
  DirectoryRows,
  MatchedText,
  SHEET_ROW_CLASSES,
  SKELETON_WIDTHS,
  resourceState,
} from "./artifacts-shared.ts";
import {
  baseName,
  findPaths,
  isSizeLimitError,
  joinPath,
  parentPath,
  refLabel,
} from "./artifacts-utils.ts";
import { FileTree, indexFileTree, type FileTreeIndex } from "./file-tree.ts";

const byName = new Intl.Collator(undefined, { numeric: true });
function folderEntries(entries: readonly ArtifactsTreeEntry[] = []) {
  return entries
    .filter((e) => e.type !== "gitlink")
    .sort(
      (a, b) =>
        Number(b.type === "tree") - Number(a.type === "tree") ||
        byName.compare(a.name, b.name),
    );
}

// =============================================================================
// File search: React's `useFileSearch`
// =============================================================================

/** Search results: the `paths` index, or a folder walk without one. */
export interface ArtifactsFileSearch<M> {
  readonly data?: readonly string[] | undefined;
  readonly error?: ArtifactsError | undefined;
  readonly isLoading?: boolean | undefined;
  readonly isFetching?: boolean | undefined;
  readonly refetch?: M | undefined;
  readonly complete: boolean;
  readonly foldersRead: number;
  readonly walking: boolean;
  readonly keepSearching?: M | undefined;
  readonly inlineError?: ArtifactsError | undefined;
  readonly retryInline?: M | undefined;
  readonly retrying?: boolean | undefined;
}

/**
 * React's `useFileSearch`. Without an index the root walks folders while a
 * part sets `ui("walk:<owner>")` to `true`, so set it while there's a query.
 */
export function useFileSearch<M>(
  view: ArtifactsView<M>,
  query: string,
): ArtifactsFileSearch<M> | undefined {
  const paths = view.queries.paths;
  const fallback = Boolean(paths?.error && !paths.data);
  const hasQuery = query.trim() !== "";
  if (!fallback) {
    if (!paths) return undefined;
    return {
      ...paths,
      complete: paths.data !== undefined,
      foldersRead: 0,
      walking: false,
    };
  }
  const walk = view.walk;
  const pathsTransientError =
    paths?.error && !isSizeLimitError(paths.error) ? paths.error : undefined;
  const walkTransientError =
    walk.error && !isSizeLimitError(walk.error) ? walk.error : undefined;
  const inlineError =
    walkTransientError ?? (!walk.complete ? pathsTransientError : undefined);
  // React retries both at once; one message retries the one that failed.
  const retryInline = inlineError
    ? pathsTransientError && !(walkTransientError || hasQuery)
      ? paths?.refetch
      : view.keepWalking
    : undefined;
  return {
    data: walk.paths,
    complete: walk.complete,
    foldersRead: walk.foldersRead,
    walking: walk.walking,
    isLoading: false,
    isFetching: walk.walking || Boolean(paths?.isFetching),
    keepSearching:
      !walk.complete && !walkTransientError ? view.keepWalking : undefined,
    inlineError,
    retryInline,
    retrying:
      Boolean(paths?.isFetching) ||
      (Boolean(walkTransientError) && walk.walking),
  };
}

// =============================================================================
// Toasts: failed folder reads, below the rows
// =============================================================================

interface TreeToast<M> {
  readonly id: string;
  readonly title: string;
  readonly resource: ArtifactsResource<unknown, M>;
}

// Toasty's global viewport floats over the page. These are Kumo's Toast
// parts in place, so the actions stay below the scrollable rows. The newest
// failure shows; Base UI's `limit={1}` hides the rest.
function FileTreeToasts<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  toasts: ReadonlyArray<TreeToast<M>>,
) {
  const { labels } = view;
  const dismissed = view.ui<readonly string[]>("tree:dismissed", []);
  return h.div
    .attrs({
      tabindex: "-1",
      role: "region",
      "aria-live": "polite",
      "aria-atomic": "false",
      "aria-relevant": "additions text",
      "aria-label": labels.fileNotifications,
      hidden: toasts.length ? undefined : "",
    })
    .class("relative isolate shrink-0 px-2.5 pt-2 pb-2.5 outline-none")
    .children(
      ...toasts.map((toast, index) => {
        const { resource } = toast;
        const busy = resource.isFetching;
        const titleId = h.id("tree-toast-title", toast.id);
        return h.div
          .key(toast.id)
          .attrs({
            role: "dialog",
            tabindex: "0",
            "aria-modal": "false",
            "aria-labelledby": titleId,
            "data-type": "error",
            "data-limited": index > 0 ? "" : undefined,
            "data-artifacts-part": "tree-toast",
          })
          .class(
            cn(
              "relative rounded-xl bg-kumo-base bg-clip-padding p-3 shadow-lg ring-[0.3px] outline-none select-none",
              "[transform:translate3d(var(--toast-swipe-movement-x,0px),0,0)] [transition:opacity_170ms_ease-out,transform_230ms_cubic-bezier(.22,1,.36,1)] data-[ending-style]:[transform:translateY(12px)] data-[ending-style]:opacity-0 data-[starting-style]:[transform:translateY(12px)] data-[starting-style]:opacity-0 data-[swiping]:transition-none motion-reduce:transition-none",
              "data-[ending-style]:data-[swipe-direction=left]:[transform:translateX(-105%)] data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(105%)]",
              index > 0 && "hidden",
              "ring-kumo-danger",
            ),
          )
          .children(
            h.div.class("absolute inset-0 rounded-xl bg-kumo-danger-tint/50"),
            h.div.class("isolate flex flex-col gap-2.5").children(
              h.h2
                .id(titleId)
                .class(
                  "min-w-0 text-base leading-[19px] font-[520] tracking-[-0.012em] wrap-anywhere text-kumo-danger",
                )
                .children(toast.title),
              h.div
                .class("flex shrink-0 items-center justify-end gap-1.5")
                .children(
                  Button(h, {
                    variant: "ghost",
                    size: "sm",
                    className: "pb-px text-kumo-subtle",
                    onClick: view.setUi("tree:dismissed", [
                      ...dismissed,
                      toast.id,
                    ]),
                    children: labels.dismiss,
                  }),
                  !isSizeLimitError(resource.error)
                    ? Button(h, {
                        size: "sm",
                        variant: "outline",
                        className:
                          "min-w-[74px] justify-center fill-kumo-danger pb-px text-kumo-danger ring-kumo-danger/50 hover:bg-kumo-danger/10 hover:text-kumo-danger! hover:ring-kumo-danger/50! disabled:opacity-70",
                        onClick: resource.refetch,
                        "aria-busy": busy || undefined,
                        disabled: busy || resource.refetch === undefined,
                        children: busy ? labels.retrying : labels.tryAgain,
                      })
                    : null,
                ),
            ),
          );
      }),
    );
}

// =============================================================================
// ArtifactsFileTree
// =============================================================================

export interface ArtifactsFileTreeProps {
  className?: string | undefined;
  /**
   * The file to mark as showing. Default `location.file`; a layout that
   * shows a folder's README beside the tree passes the README's path.
   */
  current?: string | undefined;
}

/** Sends a message once the element mounts, and again when `key` changes. */
const Announce = Mount.make(
  "kumo/ArtifactsAnnounce",
  { args: { key: Schema.String } },
  (_node: Element, { key }) => Effect.succeed(key),
);

/** The desktop tree shares its index, loading and retry state with the phone sheet. */
export function ArtifactsFileTree<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { current, className }: ArtifactsFileTreeProps = {},
) {
  const { location, labels, props, queries, index } = view;
  const paths = queries.paths;
  if (!location) return null;
  // Without a complete index, the tree reads the root and every expanded
  // folder. Reads are shared with the main pane and dropped on collapse.
  const fallback = !index && !!queries.paths?.error;
  const expanded = view.ui<readonly string[]>("tree:expanded", []);
  const wanted = fallback ? ["", ...expanded] : [];
  const listed = view.ui<readonly string[]>("dirs:tree", []);
  const toasts: Array<TreeToast<M>> = [];
  const dismissed = view.ui<readonly string[]>("tree:dismissed", []);
  for (const path of wanted) {
    const resource = view.directory(path);
    if (!resource?.error || resource === queries.tree) continue;
    const id = `${path}\n${resource.error.message ?? ""}`;
    if (dismissed.includes(id)) continue;
    toasts.unshift({
      id,
      title: path ? labels.openFolderFailed(path) : labels.listFilesFailed,
      resource: resource as ArtifactsResource<unknown, M>,
    });
  }
  const filtered = props.filterTreeOnSearch && paths?.data;
  const query = view.finderQuery.trim();
  const matches =
    filtered && query ? indexFileTree(findPaths(paths.data!, query)) : null;
  let nav = h.nav
    .attrs({
      "aria-label": labels.files,
      "data-artifacts-part": "file-tree",
      "aria-busy": !paths?.data && !paths?.error ? "true" : undefined,
    })
    .class(cn("relative flex min-h-0 flex-col overflow-hidden", className));
  if (JSON.stringify(wanted) !== JSON.stringify(listed))
    nav = nav.onMount(
      Announce({ key: JSON.stringify(wanted) }).pipe(
        Mount.map(() => view.showDirectories("tree", wanted)),
      ),
    );
  // Only opt-in trees follow keystrokes. Keep the original tree mounted so
  // closing the filter restores its expansion and scroll position.
  return nav.children(
    filtered
      ? [
          h.div
            .attr("hidden", matches ? "" : undefined)
            .class("min-h-0 flex-1")
            .children(
              RepositoryTree(h, view, {
                key: location.ref,
                current,
                hidden: !!matches,
                wanted,
              }),
            ),
          matches
            ? RepositoryTree(h, view, {
                key: query,
                current,
                matches,
                wanted,
              })
            : null,
        ]
      : RepositoryTree(h, view, { key: location.ref, current, wanted }),
    FileTreeToasts(h, view, toasts),
  );
}

function RepositoryTree<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    key,
    current,
    matches,
    hidden = false,
    wanted,
  }: {
    key: string;
    current: string | undefined;
    matches?: FileTreeIndex | undefined;
    hidden?: boolean | undefined;
    wanted: readonly string[];
  },
) {
  const {
    location,
    labels,
    index,
    queries,
    navigate,
    hrefFor,
    props,
    treeRequest,
    sidebarOpen,
  } = view;
  if (!location) return null;
  const fallback = !index && !!queries.paths?.error;
  const loaded = new Map<string, readonly ArtifactsTreeEntry[]>();
  for (const path of wanted) {
    const data = view.directory(path)?.data;
    if (data) loaded.set(path, data);
  }
  const ready = !!index || loaded.has("");
  const target = (path: string) => ({
    repo: location.repo,
    ref: location.ref,
    file: path,
  });
  const native =
    props.getHref && props.location !== undefined && !props.onLocationChange;
  if (ready) {
    return FileTree(h, {
      key: `tree:${key}`,
      "aria-label": labels.files,
      attrs: { "data-artifacts-rows": "" },
      className: "h-full min-h-0 flex-1",
      paths: matches ?? index ?? (loaded as unknown as FileTreeIndex),
      selectedPath: current ?? location.file,
      directoryPath: location.path,
      compactFolders: !fallback,
      stickyFolders: true,
      defaultExpandAll: !!matches,
      onExpandedChange: fallback
        ? (paths) =>
            view.setUis({
              "tree:expanded": paths,
              "dirs:tree": ["", ...paths],
            })
        : undefined,
      reveal:
        !hidden && sidebarOpen && treeRequest
          ? { path: treeRequest.path, key: 0 }
          : undefined,
      getHref: (path) => hrefFor(target(path)),
      onSelect: native
        ? undefined
        : (path) => navigate(target(path), { focus: false }),
      renderIcon: (h, { directory, path }) =>
        directory
          ? undefined
          : ArtifactsFileIcon(h, {
              path,
              className: "size-4",
              renderFileIcon: view.renderFileIcon,
              previews: view.previews,
            }),
      renderLabel: (h, { directory, label, path }) =>
        directory
          ? undefined
          : ArtifactsFileLabel(h, { key: `tree:${path}`, name: label }),
    });
  }
  if (fallback && !sidebarOpen) return null;
  return h.div
    .attr("aria-hidden", "true")
    .class("grid gap-2 p-3")
    .children(
      ...SKELETON_WIDTHS.slice(0, 8).map((width, i) =>
        ArtifactsSkeletonText(h, { width, delay: i * 0.08 }),
      ),
    );
}

// =============================================================================
// ArtifactsFileSheet: the phone sheet
// =============================================================================

interface SheetState {
  /** The place the sheet opened at: it closes when the place changes. */
  readonly at: string;
  readonly query: string;
  readonly base: string;
}

const SHEET = "fileSheet";

/**
 * Below 640px, in place of the breadcrumbs, the tree and Find a file: one
 * button showing only the current file or folder name that opens a
 * Kumo `LayerDialog` sheet. The sheet has Find a file on top, the files
 * opened recently, then the open folder's entries; folders drill in, and
 * picking a file closes it.
 */
export function ArtifactsFileSheet<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: { className?: string | undefined } = {},
) {
  const { queries, location, labels, repoState } = view;
  if (!location) return null;
  const place = `${location.ref}\n${location.file ?? location.path}`;
  const state = view.ui<SheetState | null>(SHEET, null);
  const open = state?.at === place;
  const ref = useCurrentRef(view);
  // A folder shows its README as the open file, so the button names that.
  const file = location.file ?? repoState.readmePath;
  const path = file ?? location.path;
  const name = baseName(path) || location.repo;
  const count = queries.paths?.data?.length;
  const start = location.file ? parentPath(location.file) : location.path;
  const close = view.setUis({
    [SHEET]: null,
    [`index:${SHEET}`]: false,
    [`walk:${SHEET}`]: false,
  });

  return fragment(
    h,
    Button(h, {
      variant: "secondary",
      size: "lg",
      icon: file
        ? ArtifactsFileIcon(h, {
            path: file,
            className: "size-5",
            renderFileIcon: view.renderFileIcon,
            previews: view.previews,
          })
        : FolderIcon,
      "data-artifacts-file-sheet": "",
      "aria-keyshortcuts": "/",
      className: cn("min-w-0 justify-start px-3", className),
      "aria-label": labels.filesButton(path || location.repo),
      "aria-haspopup": "dialog",
      onClick: view.setUis({
        [SHEET]: { at: place, query: "", base: start } satisfies SheetState,
        [`index:${SHEET}`]: true,
        [`dirs:${SHEET}`]: [start],
      }),
      children: [
        ArtifactsFileLabel(h, {
          key: `sheet-button:${name}`,
          name,
          className: "flex-1 font-medium",
        }),
        Icon(h, CaretDownIcon, {
          className: "size-4 shrink-0 text-kumo-subtle",
        }),
      ],
    }),
    LayerDialog.Root(h, {
      key: SHEET,
      open,
      onOpenChange: (next) => (next ? undefined : close),
      children: (dialog: LayerDialogParts) => [
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: labels.files }),
            LayerDialog.Description(h, dialog, {
              children: h.span
                .class("block text-pretty")
                .children(
                  count === undefined
                    ? refLabel(ref)
                    : labels.fileSheetDescription(refLabel(ref), count),
                ),
            }),
            LayerDialog.Body(h, dialog, {
              children: state
                ? FileSheetBody(h, view, { state, current: file })
                : null,
            }),
          ],
        }),
      ],
    }),
  );
}

function SheetPath<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { base, go }: { base: string; go: (path: string) => M },
) {
  const { location, labels } = view;
  if (!location) return null;
  const crumbs = base ? base.split("/") : [];
  return h.nav
    .attr("aria-label", labels.path)
    .class(
      "flex flex-wrap items-center gap-x-1 pt-3 pb-1 text-xs font-medium text-kumo-subtle",
    )
    .children(
      ...[location.repo, ...crumbs].map((part, index) => {
        const target = crumbs.slice(0, index).join("/");
        const last = index === crumbs.length;
        return h.span
          .key(target)
          .class("flex min-w-0 items-center gap-x-1 wrap-anywhere")
          .children(
            index > 0 ? h.span.attr("aria-hidden", "true").children("/") : null,
            last
              ? h.span
                  .attr("aria-current", "location")
                  .class("text-kumo-default")
                  .children(part)
              : h.button
                  .attr("type", "button")
                  .class(
                    "-my-1.5 cursor-pointer py-1.5 text-kumo-link hover:underline focus-visible:underline focus-visible:outline-none",
                  )
                  .on("click", go(target))
                  .children(part),
          );
      }),
    );
}

/** Drawn while the sheet is open, so `paths` loads on first open and the sheet starts fresh each time. */
function FileSheetBody<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { state, current }: { state: SheetState; current: string | undefined },
) {
  const { location, labels, recentFiles } = view;
  if (!location) return null;
  const { query } = state;
  const searching = query.trim() !== "";
  const search = useFileSearch(view, query);
  const firstMatch = searching
    ? findPaths(search?.data ?? [], query, recentFiles)[0]
    : undefined;

  return h.div
    .class(
      "flex h-[calc(85dvh-8.5rem-env(safe-area-inset-bottom,0px))] min-h-0 flex-col text-pretty [&>*:first-child]:shrink-0",
    )
    .children(
      ArtifactsSheetSearch(h, {
        value: query,
        onValueChange: (next) =>
          view.setUis({
            [SHEET]: { ...state, query: next },
            [`walk:${SHEET}`]: next.trim() !== "",
          }),
        label: labels.findFileByName,
        placeholder: labels.findFile,
        // Enter opens the first match.
        onKeyDown: (event: Html.KeyPayload) =>
          event.key === "Enter" && firstMatch !== undefined
            ? view.navigate({
                repo: location.repo,
                ref: location.ref,
                file: firstMatch,
              })
            : undefined,
      }),
      h.div
        .attr("data-directory-scroll", "")
        .class(
          "relative -mx-4 min-h-0 flex-1 [scrollbar-width:none] overflow-auto overscroll-contain px-4 [overflow-anchor:none]",
        )
        .children(FileSheetRows(h, view, { state, current, search })),
    );
}

function FileSheetRows<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    state,
    current,
    search,
  }: {
    state: SheetState;
    current: string | undefined;
    search: ArtifactsFileSearch<M> | undefined;
  },
) {
  const { location, labels, recentFiles } = view;
  if (!location) return null;
  const { query, base } = state;
  const searching = query.trim() !== "";
  const folder = searching ? undefined : view.directory(base);
  const paths = search?.data;
  const known =
    recentFiles.length > 0 && search?.complete ? new Set(paths) : null;
  const entries = folderEntries(folder?.data);

  const sheetSkeleton = h.div
    .class("grid gap-4 py-3")
    .children(
      ...SKELETON_WIDTHS.slice(0, 6).map((width, index) =>
        ArtifactsSkeletonText(h, { width: width / 2, delay: index * 0.08 }),
      ),
    );
  const pending = searching
    ? search?.isLoading
      ? resourceState(h, search as ArtifactsResource<unknown, M>, {
          title: labels.readFileListFailed,
          loadingLabel: labels.readingFileList,
          skeleton: sheetSkeleton,
          labels,
        })
      : null
    : resourceState(h, folder, {
        title: base ? labels.openFolderFailed(base) : labels.listFilesFailed,
        loadingLabel: labels.readingFileList,
        skeleton: sheetSkeleton,
        labels,
      });

  const go = (next: string) =>
    view.setUis({
      [SHEET]: { ...state, base: next },
      [`dirs:${SHEET}`]: [next],
    });
  const fileButton = (path: string, folderPath?: string) =>
    ArtifactsLink(h, view, {
      to: { repo: location.repo, ref: location.ref, file: path },
      attrs: {
        "aria-label": searching ? path : undefined,
        "data-artifacts-row": "",
        "data-shown": path === current ? "" : undefined,
      },
      className: SHEET_ROW_CLASSES,
      children: [
        ArtifactsFileIcon(h, {
          path,
          className: "size-5",
          renderFileIcon: view.renderFileIcon,
          previews: view.previews,
        }),
        h.span.class("grid min-w-0 flex-1").children(
          ArtifactsFileLabel(h, {
            key: `sheet:${path}`,
            name: baseName(path),
            query,
          }),
          folderPath
            ? h.span
                .class("truncate text-sm font-normal text-kumo-subtle")
                .children(MatchedText(h, { text: folderPath, query }) as never)
            : null,
        ),
      ],
    });
  const fileRow = (path: string, folderPath: string) =>
    h.li.key(path).children(fileButton(path, folderPath));

  const recent = recentFiles
    .filter((path) => path !== current && (!known || known.has(path)))
    .slice(0, 3);

  if (pending)
    return [!searching ? SheetPath(h, view, { base, go }) : null, pending];
  return h.div
    .attr("data-artifacts-rows", "")
    .onMount(ArtifactsRowKeys())
    .children(
      ...(searching
        ? [
            ArtifactsMatches(h, {
              key: query,
              query,
              paths,
              recent: recentFiles,
              complete: search?.complete,
              foldersRead: search?.foldersRead,
              walking: search?.walking,
              onKeepSearching: search?.keepSearching,
              row: (path) => fileRow(path, parentPath(path)),
              labels,
            }),
            search?.inlineError
              ? ArtifactsFileListRetry(h, {
                  onRetry: search.retryInline,
                  retrying: search.retrying,
                  labels,
                })
              : null,
          ]
        : [
            ArtifactsSheetGroup(h, {
              title: labels.recentFiles,
              children: recent.map((path) => fileRow(path, parentPath(path))),
            }),
            SheetPath(h, view, { base, go }),
            folder?.data?.length === 0
              ? h.p
                  .class("m-0 py-6 text-center text-sm text-kumo-subtle")
                  .children(labels.emptyFolder)
              : null,
            DirectoryRows(h, {
              key: base,
              className: "m-0 list-none p-0",
              entries,
              current:
                current && parentPath(current) === base
                  ? baseName(current)
                  : undefined,
              render: ({ name: entry, type }) =>
                type === "tree"
                  ? h.button
                      .attrs({ type: "button", "data-artifacts-row": "" })
                      .class(SHEET_ROW_CLASSES)
                      .on("click", go(joinPath(base, entry)))
                      .children(
                        Icon(h, FolderIcon, {
                          weight: "fill",
                          className: "size-5 shrink-0 text-kumo-brand",
                        }),
                        h.span.class("min-w-0 flex-1 truncate").children(entry),
                        Icon(h, CaretRightIcon, {
                          className: "size-4 shrink-0 text-kumo-subtle",
                        }),
                      )
                  : fileButton(joinPath(base, entry)),
            }),
          ]),
    );
}
