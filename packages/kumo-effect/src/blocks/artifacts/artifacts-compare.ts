/**
 * Port of @cloudflare/kumo's artifacts-compare.tsx. The Files / Commits
 * tab, the diff layout and whether any diff is open live in the root's
 * `ui` state; Expand all and Collapse all are diff list requests.
 */
import type { Html } from "effect/ui/html";
import { Badge } from "../../components/badge/badge.ts";
import { Tabs } from "../../components/tabs/tabs.ts";
import { Icon } from "../../icons/icon.ts";
import { ArrowLeftIcon } from "../../icons/phosphor/ArrowLeft.ts";
import { GitDiffIcon } from "../../icons/phosphor/GitDiff.ts";
import { cn } from "../../utils/cn.ts";
import { ArtifactsCommitRow } from "./artifacts-commits.ts";
import { arrivalAttrs, type ArtifactsView } from "./artifacts-context.ts";
import {
  ArtifactsDiffBrowser,
  ArtifactsDiffToolbar,
  type ArtifactsDiffListRequest,
} from "./artifacts-diff.ts";
import { ArtifactsRefPicker } from "./artifacts-repo-browser.ts";
import {
  ArtifactsEmpty,
  ArtifactsSkeletonRows,
  ArtifactsSkeletonShape,
  ArtifactsSkeletonText,
  LIST_CLASSES,
  resourceState,
  ROW_CLASSES,
  SKELETON_WIDTHS,
  staleError,
  statusOf,
} from "./artifacts-shared.ts";
import type { ArtifactsDiffMode, ArtifactsError } from "./artifacts-types.ts";

/**
 * What the SDK's `compare` rejects with when there is nothing to compare,
 * such as in a repository with no commits: an empty state, not an error.
 */
function isNothingToCompare(error: ArtifactsError) {
  return (
    error.code === "NOT_FOUND" ||
    error.code === 404 ||
    /nothing to compare/i.test(error.message)
  );
}

function CompareSkeleton<M>(h: Html.H<M>) {
  return h.div.class("p-4").children(
    ArtifactsSkeletonText(h, {
      size: "sm",
      width: 100,
      className: "mb-3 w-48",
    }),
    ArtifactsSkeletonRows(h, {
      count: 4,
      row: (index) =>
        h.div.class(ROW_CLASSES).children(
          ArtifactsSkeletonShape(h, {
            className: "size-4 rounded-sm",
            delay: index * 0.08,
          }),
          ArtifactsSkeletonText(h, {
            width: SKELETON_WIDTHS[index]!,
            delay: index * 0.08,
            className: "flex-1",
          }),
        ),
    }),
  );
}

/** A tab's count. `more` when limits left out an unknown number. */
function CountBadge<M>(
  h: Html.H<M>,
  { count, more = false }: { count: number; more?: boolean },
) {
  return Badge(h, {
    variant: "secondary",
    children: [count.toLocaleString("en-US"), more ? "+" : null],
  });
}

export type ArtifactsCompareProps = { className?: string | undefined };

/**
 * Compare two branches, tags or commits using base and compare pickers.
 * Shows changes since the merge base (`base...head`, with commits only on the
 * compare side) as diffs with a file tree beside them on wide screens. Reads
 * `compare`.
 */
export function ArtifactsCompare<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: ArtifactsCompareProps = {},
) {
  const { location, labels, navigate, repoState } = view;
  const compare = view.queries.compare;
  const shownTab = view.ui<"files" | "commits">("compare.view", "files");
  const mode = view.ui<ArtifactsDiffMode>("compare.diffMode", "split");
  const anyExpanded = view.ui("compare.anyExpanded", true);
  const request = view.ui<ArtifactsDiffListRequest | undefined>(
    "compare.diffRequest",
    undefined,
  );
  const status = statusOf(compare);
  const ready = status !== "loading" || !compare;
  if (location?.tab !== "compare") return null;
  const base = location.base ?? "";
  const head = location.head ?? "";
  const go = (next: Partial<{ base: string; head: string }>) =>
    navigate(
      {
        repo: location.repo,
        ref: location.ref,
        tab: "compare",
        base,
        head,
        ...next,
      },
      { focus: false },
    );
  const setMode = (next: ArtifactsDiffMode) =>
    view.setUi("compare.diffMode", next);
  const ask = (action: "expandAll" | "collapseAll") =>
    view.setUi("compare.diffRequest", { id: (request?.id ?? 0) + 1, action });

  const empty = (description: string) =>
    ArtifactsEmpty(h, {
      icon: Icon(h, GitDiffIcon, { size: 32 }).attr("aria-hidden", "true"),
      title: labels.compareEmpty,
      description,
    });

  const data = compare?.data;
  let body: unknown;
  if (repoState.isEmptyRepo) body = empty(labels.compareNothingHint);
  else if (!compare) body = empty(labels.compareEmptyHint);
  else if (!data && compare.error && isNothingToCompare(compare.error)) {
    body = empty(labels.compareNothingHint);
  } else if (!data) {
    body = resourceState(h, compare, {
      title: labels.compareFailed,
      skeleton: CompareSkeleton(h),
      labels,
    });
  } else {
    const commits = data.commits;
    if (!data.files.length && !commits?.length && !data.truncated) {
      body = empty(labels.compareEmptyHint);
    } else {
      const shown = commits && shownTab === "commits" ? "commits" : "files";
      const tabs = commits
        ? Tabs(h, {
            key: "compare-views",
            variant: "underline",
            size: "sm",
            "aria-label": labels.compareViews,
            listClassName: "h-10 border-b-0 pt-2",
            value: shown,
            onValueChange: (value) =>
              view.setUi(
                "compare.view",
                value === "commits" ? "commits" : "files",
              ),
            tabs: [
              {
                value: "files",
                className: "text-kumo-default",
                label: h.span
                  .class("inline-flex items-center gap-1.5")
                  .children(
                    labels.compareFiles,
                    CountBadge(h, {
                      count: data.files.length + (data.omittedFiles ?? 0),
                      more: Boolean(data.truncated && !data.omittedFiles),
                    }),
                  ),
              },
              {
                value: "commits",
                className: "text-kumo-default",
                label: h.span
                  .class("inline-flex items-center gap-1.5")
                  .children(
                    labels.compareCommits,
                    CountBadge(h, { count: commits.length }),
                  ),
              },
            ],
          })
        : undefined;
      body = [
        staleError(h, compare, labels.compareFailed, labels),
        ArtifactsDiffToolbar(h, {
          files: data.files,
          stats: data.stats,
          truncated: data.truncated,
          omittedFiles: data.omittedFiles,
          mode,
          onModeChange: setMode,
          anyExpanded,
          onExpandAll: ask("expandAll"),
          onCollapseAll: ask("collapseAll"),
          leading: tabs,
          hideControls: shown !== "files",
          labels,
        }),
        shown === "commits" && commits
          ? h.section
              .attr("aria-label", labels.commitsAhead(commits.length))
              .class(
                "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain",
              )
              .children(
                h.ul
                  .class(LIST_CLASSES)
                  .attr("data-artifacts-rows", "")
                  .children(
                    ...commits.map((commit) =>
                      h.li
                        .key(commit.hash)
                        .children(ArtifactsCommitRow(h, view, { commit })),
                    ),
                  ),
              )
          : h.section
              .attr("aria-label", labels.changedFiles)
              .class("flex min-h-0 flex-1 flex-col")
              .children(
                ArtifactsDiffBrowser(h, {
                  key: "compare-diffs",
                  files: data.files,
                  stats: data.stats,
                  truncated: data.truncated,
                  omittedFiles: data.omittedFiles,
                  mode,
                  onModeChange: setMode,
                  hideToolbar: true,
                  request,
                  onAnyExpandedChange: (open) =>
                    view.setUi("compare.anyExpanded", open),
                  className: "flex-1",
                  labels,
                  renderDiff: view.renderDiff,
                  renderFileIcon: view.renderFileIcon,
                  previews: view.previews,
                }),
              ),
      ];
    }
  }

  return h.div
    .attrs({
      ...arrivalAttrs(h.id("view")),
      "data-artifacts-part": "compare",
      "data-status": repoState.isEmptyRepo || !compare ? "empty" : status,
    })
    .class(
      cn("flex min-h-0 flex-1 flex-col text-pretty outline-none", className),
    )
    .onMount(view.arrivalMount(ready))
    .children(
      h.div
        .class(
          "flex shrink-0 flex-wrap items-center gap-2 border-b border-kumo-hairline px-4 py-2",
        )
        .children(
          ArtifactsRefPicker(h, view, {
            key: "compare-base",
            label: labels.compareBase,
            value: base,
            onValueChange: (ref: string) => go({ base: ref }),
            className: "w-auto max-w-64 min-w-32",
          }),
          Icon(h, ArrowLeftIcon, {
            className: "size-3.5 shrink-0 text-kumo-subtle",
          }).attr("aria-hidden", "true"),
          ArtifactsRefPicker(h, view, {
            key: "compare-head",
            label: labels.compareHead,
            value: head,
            onValueChange: (ref: string) => go({ head: ref }),
            className: "w-auto max-w-64 min-w-32",
          }),
        ),
      body as any,
    );
}
