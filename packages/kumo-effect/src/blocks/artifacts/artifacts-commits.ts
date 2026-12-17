/**
 * Port of @cloudflare/kumo's artifacts-commits.tsx: authors, the history,
 * and one commit with what it changed.
 *
 * React's `useState` (the diff layout, whether any diff is open, loaded
 * photos) lives in the root's `ui` state. The diff list's imperative
 * handle (`expandAll`, `collapseAll`) is a `request` with a new `id`.
 */
import { Effect, Schema } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Badge } from "../../components/badge/badge.ts";
import { buttonVariants } from "../../components/button/button.ts";
import { Link } from "../../components/link/link.ts";
import { Icon } from "../../icons/icon.ts";
import { ArrowClockwiseIcon } from "../../icons/phosphor/ArrowClockwise.ts";
import { ArrowLeftIcon } from "../../icons/phosphor/ArrowLeft.ts";
import { CodeIcon } from "../../icons/phosphor/Code.ts";
import { GitCommitIcon } from "../../icons/phosphor/GitCommit.ts";
import { cn } from "../../utils/cn.ts";
import {
  ArtifactsLink,
  arrivalAttrs,
  asksAuthor,
  type ArtifactsAuthorDirectory,
  type ArtifactsShownAuthor,
  type ArtifactsView,
} from "./artifacts-context.ts";
import {
  ArtifactsDiffBrowser,
  ArtifactsDiffToolbar,
  type ArtifactsDiffListRequest,
} from "./artifacts-diff.ts";
import type { ArtifactsResource } from "./artifacts-resource.ts";
import {
  ArtifactsEmpty,
  ArtifactsErrorState,
  ArtifactsFileLabel,
  ArtifactsListFooter,
  ArtifactsRowKeys,
  ArtifactsSkeletonRows,
  ArtifactsSkeletonShape,
  ArtifactsSkeletonText,
  LIST_CLASSES,
  resourceState,
  ROW_CLASSES,
  SKELETON_WIDTHS,
  staleError,
  staleListError,
  statusOf,
} from "./artifacts-shared.ts";
import type {
  ArtifactsChangedFile,
  ArtifactsCommit,
  ArtifactsCommitDiff,
  ArtifactsDiffMode,
  ArtifactsPerson,
} from "./artifacts-types.ts";
import {
  messageBody,
  shortHash,
  subject,
  toMillis,
} from "./artifacts-utils.ts";

// =============================================================================
// Author: avatar, name, inline role
// =============================================================================

/** Two letters fit from 24px; smaller avatars show one, and the colour tells people apart. */
function initialsOf(name: string, size: number) {
  const words = name.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last =
    words.length > 1 && size >= 24 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

/**
 * Badge's colour pairs, without red (it reads as an error). The same email
 * always gets the same one, so people are easy to tell apart in a list.
 */
const INITIALS_COLORS = [
  "bg-kumo-badge-blue text-white",
  "bg-kumo-badge-green text-white",
  "bg-kumo-badge-purple text-white",
  "bg-kumo-badge-teal text-white",
  "bg-kumo-badge-orange text-black",
];

function colorFor(email: string) {
  let hash = 0;
  for (const char of email.trim().toLowerCase()) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return INITIALS_COLORS[Math.abs(hash) % INITIALS_COLORS.length];
}

/** Photos this page has shown, so a remounted avatar shows its photo at once. */
const shownPhotos = new Set<string>();

/**
 * Loads `src` off screen and reports once it has. Like Base UI's Avatar,
 * the photo replaces the fallback only then, so a slow or broken URL never
 * shows an empty circle.
 */
const LoadPhoto = Mount.make(
  "kumo/ArtifactsLoadPhoto",
  { args: { src: Schema.String } },
  (_node: Element, { src }) =>
    Effect.callback<string>((resume) => {
      const image = new Image();
      const onLoad = () => {
        shownPhotos.add(src);
        resume(Effect.succeed(src));
      };
      image.referrerPolicy = "no-referrer";
      image.addEventListener("load", onLoad);
      image.src = src;
      return Effect.sync(() => image.removeEventListener("load", onLoad));
    }),
);

const photoKey = (src: string) => `photo:${src}`;

function AvatarView<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    person,
    author,
    size,
    label,
    className,
  }: {
    person: ArtifactsPerson;
    author: ArtifactsShownAuthor;
    size: number;
    /** The accessible name; without it the avatar is hidden from assistive tech. */
    label?: string | undefined;
    className?: string | undefined;
  },
) {
  const src = author.avatarUrl;
  const photo = Boolean(
    src && (shownPhotos.has(src) || view.ui(photoKey(src), false)),
  );
  const directory =
    (view.props as { authors?: ArtifactsAuthorDirectory }).authors ?? {};
  const avatar = h.span
    .attrs(
      label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" },
    )
    .class(
      cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm font-semibold ring-1 ring-kumo-line",
        colorFor(person.email),
        className,
      ),
    )
    // Never under 10px, so the initials stay readable.
    .style({
      width: `${size}px`,
      height: `${size}px`,
      fontSize: `${Math.max(10, Math.round(size * 0.45))}px`,
    })
    .children(
      initialsOf(author.name, size),
      photo
        ? h.img
            .attrs({ src: src!, alt: "", referrerpolicy: "no-referrer" })
            .class(
              "absolute inset-0 size-full object-cover transition-opacity duration-150 motion-reduce:transition-none starting:opacity-0",
            )
        : null,
    );
  // One mount per element: ask for the author until a photo is known, then
  // load the photo.
  if (src && !photo)
    return avatar.onMount(
      LoadPhoto({ src }).pipe(
        Mount.map((loaded) => view.setUi(photoKey(loaded), true)),
      ),
    );
  if (!src && asksAuthor(directory, person))
    return avatar.onMount(view.authorMount(person));
  return avatar;
}

/**
 * A rounded square showing the author's photo or initials in a colour
 * picked from their email. Reads `getAuthor` and
 * `loadAuthors`. Named for screen readers; `AuthorLabel` shows the name.
 */
export function ArtifactsAvatar<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    person,
    size = 18,
    decorative = false,
    className,
  }: {
    person: ArtifactsPerson;
    /** Pixels. Default 18. */
    size?: number | undefined;
    /** Hide from assistive tech when an enclosing link already names the control. */
    decorative?: boolean | undefined;
    className?: string | undefined;
  },
) {
  const author = view.author(person);
  return AvatarView(h, view, {
    person,
    author,
    size,
    label: decorative ? undefined : author.name,
    className,
  });
}

/**
 * Avatar, name (a link when the author has `href`) and an inline role for agents.
 */
export function ArtifactsAuthorLabel<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    person,
    size = 18,
    className,
    nameClassName,
  }: {
    person: ArtifactsPerson;
    size?: number | undefined;
    className?: string | undefined;
    /** On the name and agent label, to hide them where only the avatar fits. */
    nameClassName?: string | undefined;
  },
) {
  const { labels } = view;
  const author = view.author(person);
  const nameClasses = "truncate font-medium text-kumo-default";
  return h.span
    .class(
      cn(
        // One line tall: the avatar and agent label centre on the line
        // instead of making agent rows taller than the rest.
        "inline-flex h-lh min-w-0 items-center gap-1.5 align-middle",
        className,
      ),
    )
    .children(
      // The name is next to it, so screen readers skip the avatar.
      AvatarView(h, view, { person, author, size }),
      author.href
        ? Link(h, {
            href: author.href,
            variant: "current",
            title: person.email,
            className: cn(nameClasses, nameClassName),
            children: author.name,
          })
        : h.span
            .class(cn(nameClasses, nameClassName))
            .attr("title", person.email)
            .children(author.name),
      author.agent
        ? h.span
            .attr("data-artifacts-agent", "")
            .class(
              cn(
                "inline-flex shrink-0 items-center gap-1.5 text-xs text-kumo-subtle",
                nameClassName,
              ),
            )
            .children(
              h.span.attr("aria-hidden", "true").children("·"),
              labels.agent,
            )
        : null,
    );
}

// =============================================================================
// Commits: the history
// =============================================================================

export type ArtifactsCommitsProps = { className?: string | undefined };

/** History at the current ref, newest first, with Load more. Reads `commits`. */
export function ArtifactsCommits<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: ArtifactsCommitsProps = {},
) {
  const { queries, location, labels } = view;
  const commits = queries.commits;
  const status = statusOf(commits, (data) => data.items.length === 0);
  if (!location) return null;
  const items = commits?.data?.items;

  const body =
    commits?.error && !items?.length
      ? ArtifactsErrorState(h, {
          title: labels.loadCommitsFailed,
          error: commits.error,
          onRetry: commits.retry,
          retrying: commits.isFetching,
          labels,
        })
      : (resourceState(h, commits, {
          title: labels.loadCommitsFailed,
          skeleton: ArtifactsSkeletonRows(h, {
            count: 8,
            row: (index) => CommitRowSkeleton(h, index),
          }),
          labels,
        }) ??
        (items?.length === 0
          ? ArtifactsEmpty(h, {
              icon: Icon(h, GitCommitIcon, { size: 32 }),
              title: labels.noCommits,
              description: labels.noCommitsHint,
            })
          : [
              staleListError(h, commits, labels.loadCommitsFailed, labels),
              h.ul
                .class(LIST_CLASSES)
                .attr("data-artifacts-rows", "")
                .onMount(ArtifactsRowKeys())
                .children(
                  ...(items ?? []).map((commit) =>
                    h.li
                      .key(commit.hash)
                      .children(ArtifactsCommitRow(h, view, { commit })),
                  ),
                ),
              ArtifactsListFooter(h, {
                list: commits,
                title: labels.loadMoreCommitsFailed,
                retryLabel: labels.retryCommits,
                retryIcon: Icon(h, ArrowClockwiseIcon).attr(
                  "aria-hidden",
                  "true",
                ),
                labels,
              }),
            ]));

  return h.div
    .attrs({
      ...arrivalAttrs(h.id("view")),
      "data-artifacts-part": "commits",
      "data-status": status,
    })
    .class(cn("text-pretty outline-none", className))
    .onMount(view.arrivalMount(status !== "loading"))
    .children(body as any);
}

/** CommitRow's loading look: subject, author and time, hash, Browse files. */
function CommitRowSkeleton<M>(h: Html.H<M>, index: number) {
  const width = SKELETON_WIDTHS[index % SKELETON_WIDTHS.length]!;
  const delay = index * 0.08;
  return h.div.class(ROW_CLASSES).children(
    h.span.class("grid min-w-0 flex-1 gap-0.5").children(
      ArtifactsSkeletonText(h, { width, delay }),
      h.span.class("flex min-w-0 items-center gap-1.5 text-xs").children(
        ArtifactsSkeletonShape(h, { className: "size-4 rounded-sm", delay }),
        ArtifactsSkeletonText(h, {
          size: "xs",
          width: 100,
          delay,
          className: "w-40 max-w-full",
        }),
      ),
    ),
    ArtifactsSkeletonText(h, {
      size: "xs",
      width: 100,
      delay,
      className: "w-14 shrink-0 @max-[640px]/artifacts:hidden",
    }),
    ArtifactsSkeletonShape(h, {
      className: "size-6.5 rounded-md @max-[640px]/artifacts:hidden",
      delay,
    }),
  );
}

/** One commit in a list: subject, author, time, hash and Browse files. */
export function ArtifactsCommitRow<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { commit }: { commit: ArtifactsCommit },
) {
  const { location, labels } = view;
  if (!location) return null;
  const short = shortHash(commit.hash);
  const committed = toMillis(commit.committedAt);
  return h.div.class(ROW_CLASSES).children(
    h.span.class("grid min-w-0 flex-1 gap-0.5").children(
      ArtifactsLink(h, view, {
        to: {
          repo: location.repo,
          ref: location.ref,
          tab: "commits",
          commit: commit.hash,
        },
        attrs: { "data-artifacts-row": "" },
        // Phones wrap the message to two lines instead of cutting it short.
        className:
          "max-w-full justify-self-start truncate font-medium text-kumo-default hover:underline focus-visible:underline focus-visible:outline-none @max-[640px]/artifacts:line-clamp-2 @max-[640px]/artifacts:whitespace-normal",
        children: subject(commit.message, labels.noMessage),
      }),
      h.span
        .class("flex min-w-0 items-center gap-1.5 text-xs text-kumo-subtle")
        .children(
          ArtifactsAuthorLabel(h, view, { person: commit.author, size: 16 }),
          Number.isFinite(committed)
            ? h.span
                .class(
                  "inline-flex shrink-0 items-center gap-1.5 @max-[640px]/artifacts:hidden",
                )
                .children(
                  h.span.attr("aria-hidden", "true").children("·"),
                  h.time
                    .attr("datetime", new Date(committed).toISOString())
                    .children(labels.timeAgo(committed)),
                )
            : null,
        ),
    ),
    // Phones give the author the room; the commit view has both.
    h.span
      .class(
        "shrink-0 font-mono text-xs text-kumo-subtle @max-[640px]/artifacts:hidden",
      )
      .attr("title", commit.hash)
      .children(short),
    ArtifactsLink(h, view, {
      to: { repo: location.repo, ref: commit.hash },
      attrs: {
        "aria-label": labels.browseFilesAt(short),
        title: labels.browseFilesAt(short),
      },
      className: cn(
        buttonVariants({ size: "sm", shape: "square", variant: "ghost" }),
        "@max-[640px]/artifacts:hidden",
      ),
      children: Icon(h, CodeIcon).attr("aria-hidden", "true"),
    }),
  );
}

/** CommitView's loading look for the message: subject and author line. */
function CommitMetaSkeleton<M>(h: Html.H<M>) {
  return h.div
    .class("grid gap-1.5 border-b border-kumo-hairline px-4 pt-1.5 pb-3.5")
    .children(
      ArtifactsSkeletonText(h, {
        size: "base",
        width: 100,
        className: "w-80 max-w-full",
      }),
      h.span.class("flex h-lh items-center gap-1 text-xs").children(
        ArtifactsSkeletonShape(h, { className: "size-[18px] rounded-sm" }),
        ArtifactsSkeletonText(h, {
          size: "xs",
          width: 100,
          className: "w-56 max-w-full",
        }),
      ),
    );
}

/** CommitView's loading look for the files: a count, then a few rows. */
function CommitFilesSkeleton<M>(h: Html.H<M>) {
  return [
    h.div
      .class(
        "flex min-h-10 items-center border-b border-kumo-hairline bg-kumo-elevated px-4 text-xs",
      )
      .children(
        ArtifactsSkeletonText(h, { size: "xs", width: 100, className: "w-24" }),
      ),
    ArtifactsSkeletonRows(h, {
      count: 3,
      row: (index) =>
        h.div.class(ROW_CLASSES).children(
          ArtifactsSkeletonShape(h, {
            className: "h-5 w-16 rounded-full",
            delay: index * 0.08,
          }),
          ArtifactsSkeletonText(h, {
            width: SKELETON_WIDTHS[index]! / 2,
            delay: index * 0.08,
            className: "flex-1",
          }),
        ),
    }),
  ];
}

// =============================================================================
// CommitView: one commit
// =============================================================================

const STATUS_BADGE = {
  added: "success",
  modified: "warning",
  deleted: "error",
  renamed: "info",
} as const;

export type ArtifactsCommitViewProps = { className?: string | undefined };

/**
 * One commit: its message, author, date and parent, then what it changed.
 * With the root's `commitDiff` loader, the changes show as diffs (Unified
 * or Split, with a file list beside them on wide screens). Without it,
 * `commit.files` shows as a list of paths. Reads `commit` and `commitDiff`.
 */
export function ArtifactsCommitView<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: ArtifactsCommitViewProps = {},
) {
  const { queries, location, labels, hasCommitDiff } = view;
  const diff = hasCommitDiff ? queries.commitDiff : undefined;
  const paths = queries.commit;
  // With diffs, the diff decides when the view is ready; the path-only
  // commit may still fill in the message sooner.
  const status = hasCommitDiff ? statusOf(diff) : statusOf(paths);
  const ready = status !== "loading" || !(hasCommitDiff ? diff : paths);
  if (!location?.commit) return null;
  const detail = (hasCommitDiff ? diff?.data : undefined) ?? paths?.data;
  const hash = detail?.commit.hash ?? location.commit;
  const back = {
    repo: location.repo,
    ref: location.ref,
    tab: "commits" as const,
  };

  const header = h.div
    .class("flex shrink-0 flex-wrap items-center gap-2 px-4 pt-3")
    .children(
      ArtifactsLink(h, view, {
        to: back,
        className:
          "inline-flex min-h-7 items-center gap-1.5 text-sm text-kumo-link hover:underline",
        children: [
          Icon(h, ArrowLeftIcon, { size: 14 }).attr("aria-hidden", "true"),
          labels.allCommits,
        ],
      }),
      h.span.class("flex-1"),
      h.span
        .class("font-mono text-xs text-kumo-subtle")
        .attr("title", hash)
        .children(shortHash(hash)),
      ArtifactsLink(h, view, {
        to: { repo: location.repo, ref: hash },
        className: buttonVariants({ size: "sm" }),
        children: labels.browseFiles,
      }),
    );

  let body: unknown = null;
  if (!detail) {
    const skeleton = [CommitMetaSkeleton(h), ...CommitFilesSkeleton(h)];
    body = hasCommitDiff
      ? resourceState(h, diff, {
          title: labels.loadDiffFailed,
          skeleton,
          labels,
        })
      : resourceState(h, paths, {
          title: labels.loadCommitFailed,
          skeleton,
          labels,
        });
  } else {
    const parent = detail.parent?.hash ?? detail.commit.parents?.[0];
    body = [
      CommitMeta(h, view, {
        commit: detail.commit,
        parent,
        parentMissing: Boolean(detail.parentMissing),
      }),
      hasCommitDiff
        ? diff?.data
          ? CommitDiffFiles(h, view, { resource: diff, hash, parent })
          : resourceState(h, diff, {
              title: labels.loadDiffFailed,
              skeleton: CommitFilesSkeleton(h),
              labels,
            })
        : paths?.data
          ? CommitPathFiles(h, view, {
              hash,
              parent,
              files: paths.data.files,
              truncated: Boolean(paths.data.truncated),
              omittedFiles: paths.data.omittedFiles,
            })
          : null,
    ];
  }

  return h.div
    .attrs({
      ...arrivalAttrs(h.id("view")),
      "data-artifacts-part": "commit-view",
      "data-status": status,
    })
    .class(
      cn("flex min-h-0 flex-1 flex-col text-pretty outline-none", className),
    )
    .onMount(view.arrivalMount(ready))
    .children(header, body as any);
}

/** The commit's subject, message, author, date and parent. */
function CommitMeta<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    commit,
    parent,
    parentMissing,
  }: {
    commit: ArtifactsCommit;
    parent: string | undefined;
    parentMissing: boolean;
  },
) {
  const { location, labels } = view;
  if (!location) return null;
  const text = messageBody(commit.message);
  const committed = toMillis(commit.committedAt);
  const validCommitted = Number.isFinite(committed);
  const parents = commit.parents?.length ?? 0;
  return h.div
    .class(
      "grid shrink-0 grid-cols-1 gap-1.5 border-b border-kumo-hairline px-4 pt-1.5 pb-3.5",
    )
    .children(
      h.h3
        .class(
          "m-0 text-base font-semibold break-words text-kumo-default outline-none",
        )
        .attrs({ tabindex: "-1", "data-artifacts-focus": "" })
        .children(subject(commit.message, labels.noMessage)),
      text
        ? h.pre
            .class(
              "m-0 font-sans text-sm break-words whitespace-pre-wrap text-kumo-subtle",
            )
            .children(text)
        : null,
      h.span
        .class(
          "flex flex-wrap items-center gap-x-1 gap-y-1.5 text-xs text-kumo-subtle",
        )
        .children(
          ArtifactsAuthorLabel(h, view, { person: commit.author, size: 18 }),
          h.span
            .class(
              "flex flex-wrap items-center gap-1 @max-[640px]/artifacts:basis-full",
            )
            .children(
              validCommitted
                ? h.time
                    .attrs({
                      datetime: new Date(committed).toISOString(),
                      title: new Date(committed).toLocaleString(),
                    })
                    .children(labels.committed(labels.timeAgo(committed)))
                : h.span.children(String(commit.committedAt)),
              h.span.attr("aria-hidden", "true").children("·"),
              parentMissing
                ? h.span.children(labels.parentMissing)
                : parent
                  ? h.span.children(
                      labels.parent,
                      " ",
                      ArtifactsLink(h, view, {
                        to: {
                          repo: location.repo,
                          ref: location.ref,
                          tab: "commits",
                          commit: parent,
                        },
                        className: "font-mono text-kumo-link hover:underline",
                        children: shortHash(parent),
                      }),
                      parents > 1 ? ` +${parents - 1}` : null,
                    )
                  : h.span.children(labels.firstCommit),
            ),
        ),
    );
}

/** Says the list is too long to show, and offers the files at the commit instead. */
function TooManyFiles<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { hash }: { hash: string },
) {
  const { location, labels } = view;
  if (!location) return null;
  return h.section.attr("aria-label", labels.tooManyFilesChanged).children(
    ArtifactsEmpty(h, {
      icon: Icon(h, GitCommitIcon, { size: 32 }).attr("aria-hidden", "true"),
      title: labels.tooManyFilesChanged,
      contents: ArtifactsLink(h, view, {
        to: { repo: location.repo, ref: hash },
        button: { size: "sm", variant: "secondary" },
        children: labels.browseFilesAt(shortHash(hash)),
      }),
    }),
  );
}

/** The commit's diffs, from `commitDiff`. */
function CommitDiffFiles<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    resource,
    hash,
    parent,
  }: {
    resource: ArtifactsResource<ArtifactsCommitDiff, M>;
    hash: string;
    parent: string | undefined;
  },
) {
  const { labels } = view;
  const mode = view.ui<ArtifactsDiffMode>("commit.diffMode", "split");
  const anyExpanded = view.ui("commit.anyExpanded", true);
  const request = view.ui<ArtifactsDiffListRequest | undefined>(
    "commit.diffRequest",
    undefined,
  );
  const data = resource.data;
  if (!data) return null;
  // Nothing to diff: the same honest notes as the path list.
  if (data.files.length === 0) {
    return CommitPathFiles(h, view, {
      hash,
      parent,
      files: [],
      truncated: Boolean(data.truncated),
      omittedFiles: data.omittedFiles,
    });
  }
  const setMode = (next: ArtifactsDiffMode) =>
    view.setUi("commit.diffMode", next);
  const ask = (action: "expandAll" | "collapseAll") =>
    view.setUi("commit.diffRequest", { id: (request?.id ?? 0) + 1, action });
  return h.section
    .attr("aria-label", labels.changedFiles)
    .class("flex min-h-0 flex-1 flex-col")
    .children(
      staleError(h, resource, labels.loadDiffFailed, labels),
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
        labels,
      }),
      ArtifactsDiffBrowser(h, {
        key: "commit-diffs",
        files: data.files,
        stats: data.stats,
        truncated: data.truncated,
        omittedFiles: data.omittedFiles,
        mode,
        onModeChange: setMode,
        hideToolbar: true,
        request,
        onAnyExpandedChange: (open) => view.setUi("commit.anyExpanded", open),
        className: "flex-1",
        labels,
        renderDiff: view.renderDiff,
        renderFileIcon: view.renderFileIcon,
        previews: view.previews,
      }),
    );
}

/**
 * The files a commit touched, by path. A truncated list says so; an empty
 * truncated list (limits left out every file) is never "no files changed".
 */
function CommitPathFiles<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    hash,
    parent,
    files,
    truncated,
    omittedFiles,
  }: {
    hash: string;
    parent: string | undefined;
    files: readonly ArtifactsChangedFile[] | undefined;
    truncated: boolean;
    omittedFiles: number | undefined;
  },
) {
  const { labels } = view;
  if (files === undefined || (truncated && files.length === 0)) {
    return TooManyFiles(h, view, { hash });
  }
  const fileCount = !truncated
    ? labels.filesChanged(files.length)
    : omittedFiles
      ? labels.filesChanged(files.length + omittedFiles)
      : labels.filesChangedAtLeast(files.length);
  return h.section.attr("aria-label", fileCount).children(
    h.div
      .class(
        "flex min-h-10 items-center border-b border-kumo-hairline bg-kumo-elevated px-4 text-xs font-semibold text-kumo-default",
      )
      .children(fileCount),
    truncated
      ? h.p
          .class(
            "m-0 border-b border-kumo-hairline px-4 py-2 text-xs text-kumo-subtle",
          )
          .children(labels.diffTruncated(files.length, omittedFiles))
      : null,
    files.length === 0
      ? h.p
          .class("m-0 px-4 py-6 text-center text-sm text-kumo-subtle")
          .children(labels.noFilesChanged)
      : h.ul
          .class(LIST_CLASSES)
          .attr("data-artifacts-rows", "")
          .onMount(ArtifactsRowKeys())
          .children(
            ...files.map((file) =>
              h.li
                .key(file.path)
                .children(ChangedFileRow(h, view, { file, hash, parent })),
            ),
          ),
  );
}

function ChangedFileRow<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    file,
    hash,
    parent,
  }: {
    file: ArtifactsChangedFile;
    hash: string;
    parent: string | undefined;
  },
) {
  const { location, labels } = view;
  if (!location) return null;
  // A deleted file still exists at the parent, so open it there.
  const at = file.status === "deleted" ? parent : hash;
  const name = file.oldPath ? `${file.oldPath} → ${file.path}` : file.path;
  return h.div.class(ROW_CLASSES).children(
    Badge(h, {
      variant: STATUS_BADGE[file.status],
      children: labels.fileStatus[file.status],
    }),
    at
      ? ArtifactsLink(h, view, {
          to: {
            repo: location.repo,
            ref: at,
            file:
              file.status === "deleted"
                ? (file.oldPath ?? file.path)
                : file.path,
          },
          attrs: { "data-artifacts-row": "" },
          className:
            "min-w-0 font-mono text-xs text-kumo-default hover:underline focus-visible:underline focus-visible:outline-none",
          children: ArtifactsFileLabel(h, { name }),
        })
      : ArtifactsFileLabel(h, { className: "font-mono text-xs", name }),
  );
}
