/**
 * Port of @cloudflare/kumo's artifacts-files.tsx: the Files tab (the open
 * folder and its README), the file view, the file controls and the finder.
 *
 * Parts take the block's view (React's `useArtifactsView()`) after `h`.
 * Local `useState` lives in `view.ui`; the file menu, which copies and
 * downloads, is its own component.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Command, Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Badge } from "../../components/badge/badge.ts";
import { Button } from "../../components/button/button.ts";
import { DropdownMenu } from "../../components/dropdown/dropdown.ts";
import { Tabs } from "../../components/tabs/tabs.ts";
import { Icon, type IconData } from "../../icons/icon.ts";
import { ArrowSquareOutIcon } from "../../icons/phosphor/ArrowSquareOut.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { CodeIcon } from "../../icons/phosphor/Code.ts";
import { CopyIcon } from "../../icons/phosphor/Copy.ts";
import { DotsThreeVerticalIcon } from "../../icons/phosphor/DotsThreeVertical.ts";
import { DownloadSimpleIcon } from "../../icons/phosphor/DownloadSimple.ts";
import { EyeIcon } from "../../icons/phosphor/Eye.ts";
import { FolderIcon } from "../../icons/phosphor/Folder.ts";
import { TerminalIcon } from "../../icons/phosphor/Terminal.ts";
import { TreeStructureIcon } from "../../icons/phosphor/TreeStructure.ts";
import { cn } from "../../utils/cn.ts";
import { CopyText, Wait } from "../../utils/copy.ts";
import { CodeView, MAX_LINES } from "./artifacts-code.ts";
import {
  ArtifactsLink,
  arrivalAttrs,
  type ArtifactsView,
} from "./artifacts-context.ts";
import { ArtifactsFileIcon } from "./artifacts-file-icon.ts";
import { useFileSearch } from "./artifacts-file-tree.ts";
import type { ArtifactsLabels } from "./artifacts-labels.ts";
import {
  ArtifactsFileAction,
  ArtifactsMarkdown,
  findPreview,
  MAX_PREVIEW_BYTES,
  previewByteLimit,
  PreviewSlot,
  RunFileAction,
} from "./artifacts-previews.ts";
import {
  ArtifactsEmpty,
  ArtifactsFileLabel,
  ArtifactsFileListRetry,
  ArtifactsMatches,
  ArtifactsSkeleton,
  ArtifactsSkeletonRows,
  ArtifactsSkeletonShape,
  ArtifactsSkeletonText,
  ArtifactsErrorState,
  DirectoryRows,
  FOOTER_CLASSES,
  INTERACTIVE_ROW_CLASSES,
  LIST_CLASSES,
  MatchedText,
  onRowKeyDown,
  resourceState,
  ROW_CLASSES,
  SKELETON_WIDTHS,
  staleError,
  STATIC_BADGE_CLASSES,
  statusOf,
  useCopyText,
} from "./artifacts-shared.ts";
import type {
  ArtifactsFile,
  ArtifactsPreview,
  ArtifactsRender,
  ArtifactsRenderCodeInput,
  ArtifactsTreeEntry,
} from "./artifacts-types.ts";
import {
  baseName,
  countLines,
  formatBytes,
  joinPath,
  parentPath,
  splitLines,
} from "./artifacts-utils.ts";

/** A section heading inside the card, after the reference's `.cfa-section-title`. */
const SECTION_TITLE_CLASSES =
  "flex min-h-10 items-center gap-2 border-b border-kumo-hairline bg-kumo-elevated px-4 py-1.5 text-xs font-semibold text-kumo-default";

const fileIcon = <M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  path: string,
  className: string,
) =>
  ArtifactsFileIcon(h, {
    path,
    className,
    renderFileIcon: view.renderFileIcon,
    previews: view.previews,
  });

// Views here return arrays, as React returns fragments; children take them flat.
const flat = (node: unknown): unknown[] =>
  Array.isArray(node) ? node.flatMap(flat) : [node];

/** React's `useArrivalFocus(ready)`: spread on the view's element. */
const arrival = <M>(h: Html.H<M>) => arrivalAttrs(h.id("view"));

// =============================================================================
// Files: the open folder
// =============================================================================

export interface ArtifactsFilesProps<M> {
  className?: string | undefined;
  /** Optional actions shown under the empty repository's text. */
  emptyActions?: View.Input<M, any> | undefined;
}

/**
 * The entries in the open folder, followed by its README when present.
 */
export function ArtifactsFiles<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { emptyActions, className }: ArtifactsFilesProps<M> = {},
) {
  const { queries, location, props, labels, repoState, canClone } = view;
  const { tree } = queries;
  const ready = statusOf(tree) !== "loading" || !tree;
  if (!location) return null;
  const path = location.path;
  const { isEmptyRepo } = repoState;
  const status = isEmptyRepo
    ? "empty"
    : statusOf(tree, (entries) => entries.length === 0);

  let body: unknown;
  if (isEmptyRepo) {
    body = ArtifactsEmpty(h, {
      icon: Icon(h, TerminalIcon, { size: 32 }),
      title: labels.emptyRepository,
      description: canClone
        ? props.allowWriteTokens
          ? labels.emptyRepositoryHint
          : labels.cloneHint
        : undefined,
      contents: emptyActions,
    });
  } else {
    const title = path ? labels.openFolderFailed(path) : labels.listFilesFailed;
    const entries = tree?.data ?? [];
    body = resourceState(h, tree, {
      title,
      skeleton: FilesSkeleton(h),
      labels,
    }) ?? [
      staleError(h, tree, title, labels),
      entries.length === 0
        ? ArtifactsEmpty(h, {
            icon: Icon(h, FolderIcon, { size: 32 }),
            title: labels.emptyFolder,
          })
        : DirectoryRows(h, {
            key: path,
            entries,
            className: LIST_CLASSES,
            render: (entry) => EntryRow(h, view, entry, path),
          }),
      ReadmeSection(h, view),
    ];
  }

  return h.div
    .attrs({
      ...arrival(h),
      "data-directory-scroll": "",
      "data-artifacts-part": "files",
      "data-status": status,
    })
    .class(cn("relative outline-none [overflow-anchor:none]", className))
    .onMount(view.arrivalMount(ready))
    .children(...(flat(body) as any[]));
}

/** The open folder's README: its title bar and rendered contents, or its loading and error states. */
function ReadmeSection<M>(h: Html.H<M>, view: ArtifactsView<M>) {
  const { queries, location, labels, repoState } = view;
  const readme = queries.file;
  const { readme: readmeEntry, readmePath } = repoState;
  const {
    data: readmeFile,
    preview,
    size,
    largeText,
  } = useFileView(view, readmePath);
  if (!location || !readmeEntry || !readmePath) return null;
  const titleClasses = cn(SECTION_TITLE_CLASSES, "border-t");
  if (readme?.error && !readmeFile) {
    return ArtifactsErrorState(h, {
      title: labels.readmeFailed(readmeEntry.name),
      error: readme.error,
      onRetry: readme.refetch,
      retrying: readme.isFetching,
      labels,
    });
  }
  const title = h.div.class(titleClasses).children(
    fileIcon(h, view, readmePath, "size-3.5"),
    ArtifactsFileLabel(h, {
      key: `readme:${readmePath}`,
      name: readmeEntry.name,
    }),
  );
  if (!readmeFile) {
    return ArtifactsSkeleton(h, {
      labels,
      children: [
        title,
        h.div.class("grid gap-2 px-6 py-5 text-sm").children(
          ArtifactsSkeletonText(h, { size: "base", width: 40 }),
          ...SKELETON_WIDTHS.slice(0, 4).map((width, index) =>
            ArtifactsSkeletonText(h, {
              width: width + 25,
              delay: index * 0.08,
            }),
          ),
        ),
      ],
    });
  }
  return h.section.attr("aria-label", readmeEntry.name).children(
    title,
    ...(flat(
      largeText && !preview
        ? LargeTextFile(h, view, readmeFile, size)
        : PreviewSlot(h, view, {
            preview,
            file: readmeFile,
            size,
            // Markdown goes through the previews; without one, plain text.
            fallback: ArtifactsMarkdown(h, view, {
              source: readmeFile.file.contents,
              path: readmeFile.path,
              plain: true,
            }),
          }),
    ) as any[]),
  );
}

/** The folder's loading rows. */
function FilesSkeleton<M>(h: Html.H<M>) {
  return ArtifactsSkeletonRows(h, {
    count: 6,
    row: (index) =>
      h.div.class(ROW_CLASSES).children(
        ArtifactsSkeletonShape(h, {
          className: "size-4 rounded-sm",
          delay: index * 0.08,
        }),
        ArtifactsSkeletonText(h, {
          width: SKELETON_WIDTHS[index]! / 2.5,
          delay: index * 0.08,
          className: "flex-1",
        }),
      ),
  });
}

/** The file view's loading look: the size bar with Copy path and Download, then code lines. */
function FileViewSkeleton<M>(
  h: Html.H<M>,
  { toolbar, readme }: { toolbar?: boolean; readme?: boolean },
) {
  return [
    toolbar
      ? h.div
          .class(
            cn(
              SECTION_TITLE_CLASSES,
              readme && "@max-[640px]/artifacts:hidden",
            ),
          )
          .children(
            h.div.class("flex min-w-0 flex-1 items-center gap-2").children(
              ArtifactsSkeletonText(h, {
                size: "xs",
                width: 100,
                className: "w-24",
              }),
            ),
            h.div
              .class(
                "flex shrink-0 items-center gap-1 @max-[640px]/artifacts:hidden",
              )
              .children(
                ArtifactsSkeletonShape(h, { className: "size-6.5 rounded-md" }),
                ArtifactsSkeletonShape(h, { className: "size-6.5 rounded-md" }),
              ),
          )
      : null,
    h.div.class("grid py-2.5 font-mono text-xs leading-5").children(
      ...Array.from({ length: 12 }, (_, index) =>
        h.div.class("flex h-5 items-center gap-4 px-4").children(
          ArtifactsSkeletonShape(h, {
            className: "h-2 w-3",
            delay: index * 0.05,
          }),
          h.div.class("flex-1").children(
            index % 4 !== 3
              ? ArtifactsSkeletonShape(h, {
                  className: "h-2",
                  width: SKELETON_WIDTHS[index % 8]! * 0.8,
                  delay: index * 0.05,
                })
              : null,
          ),
        ),
      ),
    ),
  ];
}

function EntryRow<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  entry: ArtifactsTreeEntry,
  folder: string,
) {
  const { location, labels } = view;
  const isFolder = entry.type === "tree";
  const path = joinPath(folder, entry.name);
  const inner = [
    isFolder
      ? Icon(h, FolderIcon, {
          weight: "fill",
          className: "size-4 shrink-0 text-kumo-brand",
        })
      : fileIcon(h, view, path, "size-4"),
    isFolder
      ? h.span.class("min-w-0 flex-1 truncate").children(entry.name)
      : ArtifactsFileLabel(h, {
          key: `entry:${path}`,
          name: entry.name,
          className: "flex-1",
        }),
    entry.type === "gitlink"
      ? Badge(h, {
          variant: "outline",
          className: STATIC_BADGE_CLASSES,
          children: labels.submodule,
        })
      : null,
    entry.type === "symlink"
      ? Badge(h, {
          variant: "outline",
          className: STATIC_BADGE_CLASSES,
          children: labels.symlink,
        })
      : null,
  ];
  if (entry.type === "gitlink" || !location) {
    return h.div
      .class(ROW_CLASSES)
      .attr("data-type", entry.type)
      .children(...inner);
  }
  return ArtifactsLink(h, view, {
    to: isFolder
      ? { repo: location.repo, ref: location.ref, path }
      : { repo: location.repo, ref: location.ref, file: path },
    attrs: { "data-artifacts-row": "", "data-type": entry.type },
    className: cn(ROW_CLASSES, INTERACTIVE_ROW_CLASSES),
    children: inner,
  });
}

// =============================================================================
// FileView: one file
// =============================================================================

export interface ArtifactsFileViewProps {
  /** Keep the inline controls in standalone layouts. Set to false when using PathBar. */
  toolbar?: boolean | undefined;
  className?: string | undefined;
  /**
   * Show the open folder's README instead of `location.file`, as if it were
   * open: for layouts that put the tree beside a folder. Reads `file`.
   */
  readme?: boolean | undefined;
  /** Draws the code (React's `CodeView` context). Default `CodeView`. */
  renderCode?: ArtifactsRender<ArtifactsRenderCodeInput> | undefined;
}

/** A file can be downloaded from its raw URL, or as its text. Binary text is empty, so not then. */
export const canDownload = (data: ArtifactsFile) =>
  Boolean(data.url) || !data.isBinary;

/** The toolbar and phone sheet only act on a file displayed in the viewer.
 * A README below a directory listing is a separate, read-only excerpt. */
export function useDisplayedFilePath<M>(view: ArtifactsView<M>) {
  const { location, repoState } = view;
  if (location?.tab !== "files") return undefined;
  // Only offer file actions for the requested path, even when a loader
  // returns another file. openFile also accepts paths with a leading slash.
  if (location.file) return repoState.openFile ? location.file : undefined;
  return repoState.readmePath;
}

/** The switch between a file's Preview and its Code. */
export interface ArtifactsFileAlternate<M> {
  icon: IconData;
  label: string;
  onClick: M;
}

export interface ArtifactsFileViewState<M> {
  data: ArtifactsFile | undefined;
  kind: "binary" | "text" | undefined;
  size: number;
  largeText: boolean;
  preview: ArtifactsPreview | undefined;
  view: "preview" | "code" | undefined;
  showView: (next: string) => M | undefined;
  alternate: ArtifactsFileAlternate<M> | undefined;
}

// One renamed copy per loaded file and path, as React's `useMemo`.
const renamed = new WeakMap<ArtifactsFile, Map<string, ArtifactsFile>>();
const fileAt = (loaded: ArtifactsFile, path: string) => {
  if (path === loaded.path) return loaded;
  let byPath = renamed.get(loaded);
  if (!byPath) renamed.set(loaded, (byPath = new Map()));
  let file = byPath.get(path);
  if (!file) byPath.set(path, (file = { ...loaded, path }));
  return file;
};

/** Share preview matching and route changes across the viewer, toolbar and phone sheet. */
export function useFileView<M>(
  view: ArtifactsView<M>,
  path: string | null | undefined,
): ArtifactsFileViewState<M> {
  const { queries, fileSize: size, location, labels, navigate } = view;
  const loaded = queries.file?.data;
  const data = !path || !loaded ? undefined : fileAt(loaded, path);
  const kind = !data ? undefined : data.isBinary ? "binary" : "text";
  const largeText = kind === "text" && size > MAX_PREVIEW_BYTES;
  const match = data && findPreview(view.previews, data);
  // Keep a higher format-specific limit (e.g. CSV). Otherwise both tabs
  // would lead to the same raw file actions.
  const preview =
    largeText && size > previewByteLimit(match) ? undefined : match;
  const shown =
    preview && !(kind === "text" && location?.plain)
      ? "preview"
      : kind === "text"
        ? "code"
        : undefined;
  const showView = (next: string) => {
    if (!location || !path) return undefined;
    return navigate(
      {
        repo: location.repo,
        ref: location.ref,
        file: path,
        ...(next === "code" && { plain: true }),
      },
      { focus: false },
    );
  };
  const alternate =
    preview && kind === "text"
      ? shown === "preview"
        ? {
            icon: CodeIcon,
            label: labels.showCode,
            onClick: showView("code") as M,
          }
        : {
            icon: EyeIcon,
            label: preview.label ?? labels.showPreview,
            onClick: showView("preview") as M,
          }
      : undefined;
  return {
    data,
    kind,
    size,
    largeText,
    preview,
    view: shown,
    showView,
    alternate,
  };
}

function FileViewTabs<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    state,
    pendingPath,
    className,
  }: {
    state: ArtifactsFileViewState<M>;
    pendingPath?: string | undefined;
    className?: string | undefined;
  },
) {
  const { labels, location } = view;
  const preview = pendingPath
    ? findPreview(view.previews, pendingPath)
    : state.alternate && state.preview;
  if (!preview) return null;
  return h.div
    .attrs(pendingPath ? { inert: "" } : {})
    .class(cn("shrink-0", className))
    .children(
      Tabs(h, {
        variant: "segmented",
        size: "sm",
        "aria-label": labels.view,
        value: state.view ?? (location?.plain ? "code" : "preview"),
        onValueChange: state.showView,
        tabs: [
          {
            value: "preview",
            label: preview.label ?? labels.preview,
            className: "text-kumo-default",
          },
          { value: "code", label: labels.code, className: "text-kumo-default" },
        ],
      }),
    );
}

// Counting the lines of a long file once, as React's `useMemo`.
const lineCounts = new WeakMap<ArtifactsFile, number>();
function lineCount(file: ArtifactsFile) {
  if (file.isBinary) return undefined;
  if (file.lineCount !== undefined) return file.lineCount;
  let count = lineCounts.get(file);
  if (count === undefined) {
    count = countLines(file.file.contents);
    lineCounts.set(file, count);
  }
  return count;
}

const fileDetails = (
  labels: ArtifactsLabels,
  file: ArtifactsFile,
  fileSize: number,
) => {
  const count = lineCount(file);
  return [
    count !== undefined ? `${labels.lines(count)} · ` : null,
    formatBytes(fileSize),
  ];
};

/** The open file's metadata for the toolbar, menu and sheet. */
export function FileDetails<M>(
  _h: Html.H<M>,
  view: ArtifactsView<M>,
  { file }: { file: ArtifactsFile },
) {
  return fileDetails(view.labels, file, view.fileSize);
}

function LargeTextFile<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  file: ArtifactsFile,
  size: number,
) {
  const { labels } = view;
  const count = lineCount(file);
  const actionSize = "min-h-10 @min-[640px]/artifacts:min-h-8";
  return ArtifactsEmpty(h, {
    className: "gap-5 px-4 py-12 text-center @min-[640px]/artifacts:py-20",
    icon: fileIcon(h, view, file.path, "size-9"),
    title: labels.openAsPlainText,
    description: `${formatBytes(size)} · ${labels.lines(count ?? 0)}`,
    contents: [
      h.p
        .class("m-0 -mt-2 max-w-72 text-sm text-kumo-subtle")
        .children(labels.largeFileHint),
      h.div.class("flex flex-wrap justify-center gap-2").children(
        ArtifactsFileAction(h, {
          file,
          action: "raw",
          render: (h, run) =>
            Button(h, {
              variant: "primary",
              className: actionSize,
              onClick: run,
              children: [labels.viewRaw, Icon(h, ArrowSquareOutIcon)],
            }),
        }) as any,
        ArtifactsFileAction(h, {
          file,
          render: (h, run) =>
            Button(h, {
              variant: "secondary",
              className: actionSize,
              icon: DownloadSimpleIcon,
              onClick: run,
              children: labels.download,
            }),
        }) as any,
      ),
    ] as any,
  });
}

// =============================================================================
// The file menu: details, Show code or preview, Copy path and Download
// =============================================================================

const FileActionsMessage = UiSchema.TaggedEnum({
  ClickedCopy: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
  ClickedDownload: {},
  RanDownload: {},
  ClickedAlternate: {},
});

const FileActionsEvents = UiSchema.TaggedEnum({ PickedAlternate: {} });

/** The file menu's copy feedback. Use it through `ArtifactsFileControls`. */
export const ArtifactsFileActions = Html.component({
  name: "ArtifactsFileActions",
  props: Schema.Struct({
    file: Schema.Any,
    alternate: Schema.Any,
    labels: Schema.Any,
    details: Schema.Any,
    renderFileIcon: Schema.Any,
    previews: Schema.Any,
  }),
  model: Schema.Struct({ copied: Schema.Boolean, attempt: Schema.Number }),
  message: FileActionsMessage,
  events: FileActionsEvents,
  restore: false,
}).make({
  init: () => ({ copied: false, attempt: 0 }),
  update: {
    ClickedCopy: ($) => {
      const attempt = $.model.attempt + 1;
      const file = $.props.file as ArtifactsFile | null;
      return $.evolve({ attempt }).run(
        Command.map(CopyText.make({ text: file?.path ?? "" }), (ok) =>
          FileActionsMessage.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    CompletedCopy: ($, { ok, attempt }) =>
      attempt !== $.model.attempt || !ok
        ? $
        : $.evolve({ copied: true }).run(
            Command.map(Wait.make({ ms: 1600 }), () =>
              FileActionsMessage.ElapsedFeedback({ attempt }),
            ),
          ),
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $,
    ClickedDownload: ($) =>
      $.run(
        Command.map(
          RunFileAction.make({ file: $.props.file, action: "download" }),
          () => FileActionsMessage.RanDownload(),
        ),
      ),
    RanDownload: ($) => $,
    ClickedAlternate: ($) => $.emit(FileActionsEvents.PickedAlternate()),
  },
  view: (h, model) => {
    const file = h.props.file as ArtifactsFile | null;
    const labels = h.props.labels as ArtifactsLabels;
    const alternate = h.props.alternate as {
      icon: IconData;
      label: string;
    } | null;
    const trigger = (title: boolean) =>
      Button(h, {
        size: "sm",
        shape: "square",
        variant: "ghost",
        className: cn(
          "shrink-0 aria-expanded:bg-kumo-tint",
          !file && "text-kumo-default opacity-100",
        ),
        disabled: !file,
        "aria-disabled": !file || undefined,
        "aria-busy": !file || undefined,
        "aria-label": labels.fileActions,
        // A menu trigger keeps its tooltip's marker; the menu owns the button.
        ...(title && { title: labels.fileActions }),
        children:
          file && model.copied
            ? Icon(h, CheckIcon, { className: "size-3.5" })
            : Icon(h, DotsThreeVerticalIcon, {
                weight: "bold",
                className: "size-3.5",
              }),
      });
    // Keep the button in the layout, but unmount the previous file's menu.
    if (!file) return trigger(true);
    return DropdownMenu.Root(h, {
      children: (menu) => [
        DropdownMenu.Trigger(h, menu, {
          render: (trigger(false) as any)
            .attr("data-base-ui-tooltip-trigger", "")
            .class("cursor-default"),
        }),
        DropdownMenu.Content(h, menu, {
          align: "end",
          sideOffset: 6,
          className: "w-64",
          children: DropdownMenu.Group(h, menu, {
            children: () => [
              DropdownMenu.Label(h, menu, {
                className: "relative flex flex-col gap-1 px-2 py-2",
                children: [
                  ArtifactsFileIcon(h, {
                    path: file.path,
                    className: "absolute top-[11px] left-2 size-3.5",
                    renderFileIcon: h.props.renderFileIcon,
                    previews: h.props.previews,
                  }),
                  h.span
                    .class(
                      "text-sm leading-5 font-medium [overflow-wrap:anywhere] whitespace-normal text-kumo-default",
                    )
                    .children(baseName(file.path)),
                  h.span
                    .class("text-xs font-normal text-kumo-subtle")
                    .children(...(h.props.details as string[])),
                ],
              }),
              DropdownMenu.Separator(h, menu),
              alternate
                ? DropdownMenu.Item(h, menu, {
                    icon: Icon(h, alternate.icon, { className: "size-3.5" }),
                    onClick: FileActionsMessage.ClickedAlternate(),
                    children: alternate.label,
                  })
                : null,
              DropdownMenu.Item(h, menu, {
                icon: Icon(h, CopyIcon, { className: "size-3.5" }),
                onClick: FileActionsMessage.ClickedCopy(),
                children: labels.copyPath,
              }),
              canDownload(file)
                ? DropdownMenu.Item(h, menu, {
                    icon: Icon(h, DownloadSimpleIcon, {
                      className: "size-3.5",
                    }),
                    onClick: FileActionsMessage.ClickedDownload(),
                    children: labels.download,
                  })
                : null,
            ],
          }),
        }),
      ],
    });
  },
});

function FileActions<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    file,
    alternate,
    key,
  }: {
    file: ArtifactsFile | undefined;
    alternate: ArtifactsFileAlternate<M> | undefined;
    key: string;
  },
) {
  return ArtifactsFileActions(h, {
    key,
    props: {
      file: file ?? null,
      alternate: alternate
        ? { icon: alternate.icon, label: alternate.label }
        : null,
      labels: view.labels,
      details: file ? fileDetails(view.labels, file, view.fileSize) : [],
      renderFileIcon: view.renderFileIcon,
      previews: view.previews,
    },
    onEmit: { PickedAlternate: () => alternate?.onClick },
  });
}

/** @internal Search expands over the path and view tabs, between the
 * branch picker and the file menu. Both ends of the toolbar stay fixed. */
export function ArtifactsFileControls<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    children,
    finder,
  }: {
    children: View.Input<M, any>;
    finder: View.Input<M, any>;
  },
) {
  const { finderOpen, toolbarMode, queries, location } = view;
  const path = useDisplayedFilePath(view);
  const state = useFileView(view, path);
  const file = state.data;
  // Use the new path for layout only. Actions still require matching bytes.
  const pendingPath = queries.file?.isLoading
    ? (location?.file ?? path)
    : undefined;
  const hasFinder = finder != null && (finder as unknown) !== false;
  return h.div
    .class(
      "flex min-w-0 flex-1 items-center gap-1 @max-[640px]/artifacts:hidden",
    )
    .children(
      h.div.class("grid min-w-0 flex-1 grid-cols-1 items-center").children(
        h.div
          .attrs({
            ...(finderOpen ? { inert: "" } : {}),
            "aria-hidden": finderOpen ? "true" : "false",
          })
          .class(
            cn(
              "col-start-1 row-start-1 flex min-w-0 items-center gap-2",
              // Reserve the closed search button and the 8px gutter.
              hasFinder && "mr-8.5",
              finderOpen
                ? "invisible opacity-0"
                : "motion-safe:transition-[opacity,visibility] motion-safe:delay-150 motion-safe:duration-75",
            ),
          )
          .children(
            children,
            toolbarMode === "wide"
              ? FileViewTabs(h, view, {
                  state,
                  pendingPath,
                  className: "mr-1 ml-auto @max-[768px]/artifacts:hidden",
                })
              : null,
          ),
        finder,
      ),
      file || pendingPath
        ? FileActions(h, view, {
            key: file?.path ?? pendingPath ?? "",
            file,
            alternate: toolbarMode === "narrow" ? state.alternate : undefined,
          })
        : null,
    );
}

function CopyPathButton<M>(
  h: Html.H<M>,
  labels: ArtifactsLabels,
  { path, className }: { path: string; className?: string },
) {
  return useCopyText(h, {
    text: path,
    labels,
    render: (h, { copied, copy }) => {
      const label = copied ? labels.copied : labels.copyPath;
      return Button(h, {
        size: "sm",
        shape: "square",
        variant: "ghost",
        className: cn(className),
        icon: copied ? CheckIcon : CopyIcon,
        "aria-label": label,
        title: label,
        onClick: copy,
      });
    },
  });
}

/** Sent once: a file path that names a folder opens the folder instead. */
const OpenFolder = Mount.make(
  "kumo/ArtifactsOpenFolder",
  {},
  () => Effect.void,
);

/**
 * The open file: its size, a Preview / Code switch when a preview matches
 * (see `previews`), Copy path and Download, then the contents. Reads `file`.
 */
export function ArtifactsFileView<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    toolbar = true,
    readme: asReadme = false,
    className,
    renderCode = CodeView,
  }: ArtifactsFileViewProps = {},
) {
  const { queries, location, labels, navigate, repoState } = view;
  const file = asReadme ? repoState.readmePath : location?.file;
  // React keys this view by revision and file: Show all lines starts over.
  const showAllKey = `file:showAll:${JSON.stringify([location?.ref, file])}`;
  const showAllLines = view.ui(showAllKey, false);
  const resource = queries.file;
  const state = useFileView(view, file);
  const { data, kind, size, largeText, preview, view: shown, showView } = state;
  const lines =
    data && shown === "code" && !largeText
      ? splitLines(data.file.contents)
      : [];
  const status = statusOf(resource);

  // A path that turns out to be a folder (a Markdown link without a
  // trailing slash) opens the folder instead, replacing the history entry.
  const isFolder =
    !asReadme &&
    Boolean(file && resource?.error && !data) &&
    (resource?.error?.code === "IS_DIRECTORY" ||
      Boolean(queries.paths?.data?.some((p) => p.startsWith(`${file}/`))));

  if (!file) {
    // Until the folder lists, its README is not known yet.
    return asReadme && queries.tree && !queries.tree.data && !queries.tree.error
      ? FileViewSkeleton(h, { readme: true, toolbar })
      : null;
  }
  if (!location) return null;
  const path = file;
  const name = baseName(path);
  const truncated = lines.length > MAX_LINES && !showAllLines;

  let state0 = resourceState(h, resource, {
    title: labels.openFileFailed(name),
    skeleton: FileViewSkeleton(h, { readme: asReadme, toolbar }),
    labels,
  });
  if (state0 && isFolder) {
    state0 = (state0 as typeof h.div).onMount(
      OpenFolder().pipe(
        Mount.map(() =>
          navigate(
            { repo: location.repo, ref: location.ref, path: file },
            { replace: true },
          ),
        ),
      ),
    );
  }

  const body =
    state0 ??
    (data
      ? [
          staleError(h, resource, labels.openFileFailed(name), labels),
          toolbar
            ? h.div
                .class(
                  cn(
                    SECTION_TITLE_CLASSES,
                    asReadme && "@max-[640px]/artifacts:hidden",
                  ),
                )
                .children(
                  h.div
                    .class("flex min-w-0 flex-1 items-center gap-2")
                    .children(
                      asReadme
                        ? // Nothing else names it: the path bar shows the folder.
                          h.span
                            .class("flex min-w-0 items-center gap-1.5")
                            .children(
                              fileIcon(h, view, path, "size-3.5"),
                              ArtifactsFileLabel(h, {
                                key: `file-view:${path}`,
                                name,
                              }),
                            )
                        : null,
                      h.span
                        .class("min-w-0 truncate font-normal whitespace-nowrap")
                        .children(...fileDetails(labels, data, view.fileSize)),
                    ),
                  h.div.class("flex shrink-0 items-center gap-1").children(
                    FileViewTabs(h, view, { state }),
                    // Phones have them in the header's action sheet.
                    CopyPathButton(h, labels, {
                      path,
                      className: "shrink-0 @max-[640px]/artifacts:hidden",
                    }),
                    canDownload(data)
                      ? (ArtifactsFileAction(h, {
                          file: data,
                          render: (h, run) =>
                            Button(h, {
                              size: "sm",
                              shape: "square",
                              variant: "ghost",
                              className:
                                "shrink-0 @max-[640px]/artifacts:hidden",
                              icon: DownloadSimpleIcon,
                              "aria-label": labels.download,
                              title: labels.download,
                              onClick: run,
                            }),
                        }) as any)
                      : null,
                  ),
                )
            : null,
          shown === "preview" && preview
            ? PreviewSlot(h, view, {
                preview,
                file: data,
                size,
                onShowCode: kind === "text" ? showView("code") : undefined,
              })
            : largeText
              ? LargeTextFile(h, view, data, size)
              : shown === undefined
                ? ArtifactsEmpty(h, {
                    icon: fileIcon(h, view, data.path, "size-8"),
                    title: labels.binaryFile,
                    description: canDownload(data)
                      ? labels.binaryFileHint
                      : labels.binaryNoDownload,
                  })
                : [
                    h.section
                      .attrs({
                        tabindex: "0",
                        "data-artifacts-focus": "",
                        "aria-label": labels.contentsOf(name),
                      })
                      .class(
                        "min-h-0 flex-1 overflow-auto overscroll-contain py-2.5 focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset",
                      )
                      .children(
                        renderCode(h, {
                          path,
                          contents: truncated
                            ? lines.slice(0, MAX_LINES).join("\n")
                            : data.file.contents,
                          lines: truncated ? lines.slice(0, MAX_LINES) : lines,
                          truncated,
                        }) as any,
                      ),
                    truncated
                      ? h.div
                          .class(
                            cn(
                              FOOTER_CLASSES,
                              "shrink-0 flex-wrap items-center gap-x-2 gap-y-1 text-center text-xs",
                            ),
                          )
                          .children(
                            h.span
                              .class("text-kumo-subtle")
                              .children(
                                labels.showingLines(MAX_LINES, lines.length),
                              ),
                            h.div.class("flex items-center gap-2").children(
                              Button(h, {
                                size: "sm",
                                onClick: view.setUi(showAllKey, true),
                                children: labels.showAllLines(lines.length),
                              }),
                              canDownload(data)
                                ? (ArtifactsFileAction(h, {
                                    file: data,
                                    render: (h, run) =>
                                      Button(h, {
                                        size: "sm",
                                        variant: "ghost",
                                        icon: DownloadSimpleIcon,
                                        onClick: run,
                                        children: labels.download,
                                      }),
                                  }) as any)
                                : null,
                            ),
                          )
                      : null,
                  ],
        ]
      : null);

  return h.div
    .attrs({
      ...arrival(h),
      ...(shown === "preview" && {
        role: "region",
        "aria-label": labels.contentsOf(name),
        tabindex: "0",
      }),
      "data-artifacts-part": "file-view",
      "data-status": status,
      ...(kind !== undefined && { "data-kind": kind }),
      ...(preview && { "data-preview": preview.id }),
      ...(shown !== undefined && { "data-view": shown }),
    })
    .class(
      cn(
        "overflow-auto overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset",
        shown === "code" && !largeText && "flex flex-col",
        className,
      ),
    )
    .onMount(view.arrivalMount(status !== "loading"))
    .children(...(flat(body) as any[]));
}

// =============================================================================
// Finder: find a file by name
// =============================================================================

type FinderReport = { readonly walk: boolean } | { readonly escape: true };

/**
 * The finder's keys and its folder walk: arrow keys between results, Up
 * from the first back to the search field, Escape closes. Reports whether
 * the walk should run (there's a query), and Escape.
 */
const FinderKeys = Mount.makeStream(
  "kumo/ArtifactsFinderKeys",
  { args: { walk: Schema.Boolean } },
  (node: HTMLElement, _args, changes) =>
    Stream.merge(
      changes.pipe(Stream.map(({ walk }): FinderReport => ({ walk }))),
      Stream.callback<FinderReport>((queue) =>
        Effect.acquireRelease(
          Effect.sync(() => {
            const keyDown = (event: KeyboardEvent) => {
              const row = (
                event.target as Element | null
              )?.closest<HTMLElement>("[data-artifacts-row]");
              if (!row || !node.contains(row)) return;
              const root = row.closest("[data-artifacts-root]");
              if (event.key === "Escape") {
                event.preventDefault();
                Queue.offerUnsafe(queue, { escape: true });
                root
                  ?.querySelector<HTMLElement>(
                    "[data-artifacts-finder-trigger]",
                  )
                  ?.focus();
              }
              // Up from the first result goes back to the search field.
              if (
                event.key === "ArrowUp" &&
                row === node.querySelector("[data-artifacts-row]")
              ) {
                event.preventDefault();
                root
                  ?.querySelector<HTMLElement>("[data-artifacts-finder-input]")
                  ?.focus();
                return;
              }
              onRowKeyDown(event, row);
            };
            node.addEventListener("keydown", keyDown);
            return keyDown;
          }),
          (keyDown) =>
            Effect.sync(() => node.removeEventListener("keydown", keyDown)),
        ),
      ),
    ),
);

export type ArtifactsFinderProps = { className?: string | undefined };

/**
 * Find a file by name: a search box over every path at the current ref.
 * Before anything is typed it lists the files opened lately. Enter opens
 * the best match, Arrow Down moves into the results, Escape closes.
 */
export function ArtifactsFinder<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: ArtifactsFinderProps = {},
) {
  const {
    location,
    labels,
    recentFiles,
    finderQuery: query,
    hasFileSidebar,
  } = view;
  const search = useFileSearch(view, query);
  const idle = !search && !query.trim();
  if (!location) return null;
  const known = new Set(search?.data);
  const status = idle ? "ready" : statusOf(search, (all) => all.length === 0);
  const count = search?.data?.length ?? 0;
  const recent = recentFiles
    .filter(
      (path) =>
        path !== location.file && (!search?.complete || known.has(path)),
    )
    .slice(0, 5);
  const row = (path: string) => {
    const folder = parentPath(path);
    return h.li
      .key(path)
      .class(
        "group flex items-center gap-1 pr-2 focus-within:bg-kumo-tint hover:bg-kumo-tint",
      )
      .children(
        ArtifactsLink(h, view, {
          to: { repo: location.repo, ref: location.ref, file: path },
          attrs: { "aria-label": path, "data-artifacts-row": "" },
          className: cn(
            ROW_CLASSES,
            INTERACTIVE_ROW_CLASSES,
            "min-w-0 flex-1 pr-1",
          ),
          children: [
            fileIcon(h, view, path, "size-4"),
            h.span.class("flex min-w-0").children(
              folder
                ? h.span
                    .class("min-w-0 truncate text-kumo-subtle")
                    .children(
                      MatchedText(h, { text: folder, query }) as any,
                      "/",
                    )
                : null,
              ArtifactsFileLabel(h, {
                name: baseName(path),
                query,
                className: "max-w-full shrink-0",
                key: `finder:${path}`,
              }),
            ),
          ],
        }),
        hasFileSidebar
          ? Button(h, {
              size: "sm",
              shape: "square",
              variant: "ghost",
              icon: TreeStructureIcon,
              className:
                "shrink-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-fine:opacity-0",
              title: labels.revealInTree(path),
              "aria-label": labels.revealInTree(path),
              onClick: view.revealInTree(path),
            })
          : null,
      );
  };

  const retry = search?.inlineError
    ? ArtifactsFileListRetry(h, {
        onRetry: search.retryInline,
        retrying: search.retrying,
        labels,
      })
    : null;
  const body =
    (search?.isLoading
      ? resourceState(h, search, {
          title: labels.readFileListFailed,
          loadingLabel: labels.readingFileList,
          skeleton: h.div
            .class("flex justify-center px-4 py-6 text-sm")
            .children(
              ArtifactsSkeletonText(h, { width: 100, className: "w-48" }),
            ),
          labels,
        })
      : null) ??
    (query.trim() === ""
      ? [
          // Before anything is typed: the files opened lately, then the count.
          ...(recent.length > 0
            ? [
                h.p
                  .class(
                    "m-0 px-4 pt-3 pb-1 text-xs font-medium text-kumo-subtle",
                  )
                  .children(labels.recentFiles),
                h.ul
                  .class(LIST_CLASSES)
                  .attr("data-artifacts-rows", "")
                  .children(...recent.map(row)),
              ]
            : []),
          h.p
            .class(
              "m-0 px-4 py-6 text-center text-sm text-pretty text-kumo-subtle",
            )
            .children(
              search?.complete
                ? labels.fileCount(count)
                : labels.findFileByName,
            ),
          retry,
        ]
      : [
          ArtifactsMatches(h, {
            key: query,
            query,
            paths: search?.data,
            recent: recentFiles,
            complete: search?.complete,
            foldersRead: search?.foldersRead,
            walking: search?.walking,
            onKeepSearching: search?.keepSearching,
            row,
            labels,
          }),
          retry,
        ]);

  const walk = Boolean(
    view.queries.paths?.error && !view.queries.paths.data && query.trim(),
  );
  return h.div
    .attrs({
      "data-artifacts-part": "finder",
      "data-status": status,
      ...(className !== undefined && { class: className }),
    })
    .onMount(
      FinderKeys({ walk }).pipe(
        Mount.map((report) =>
          "escape" in report
            ? view.setFinderOpen(false)
            : view.setUi("walk:finder", report.walk),
        ),
      ),
    )
    .children(...(flat(body) as any[]));
}
