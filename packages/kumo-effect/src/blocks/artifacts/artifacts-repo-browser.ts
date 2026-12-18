import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Banner } from "../../components/banner/banner.ts";
import { Breadcrumbs } from "../../components/breadcrumbs/breadcrumbs.ts";
import { Button, buttonVariants } from "../../components/button/button.ts";
import {
  Combobox,
  type ComboboxParts,
} from "../../components/combobox/combobox.ts";
import { DropdownMenu } from "../../components/dropdown/dropdown.ts";
import { LayerCard } from "../../components/layer-card/layer-card.ts";
import {
  LayerDialog,
  type LayerDialogParts,
} from "../../components/layer-dialog/layer-dialog.ts";
import {
  Popover,
  type PopoverParts,
} from "../../components/popover/popover.ts";
import { Tabs } from "../../components/tabs/tabs.ts";
import { Icon, type IconData } from "../../icons/icon.ts";
import { CaretDownIcon } from "../../icons/phosphor/CaretDown.ts";
import { CaretLeftIcon } from "../../icons/phosphor/CaretLeft.ts";
import { CaretUpDownIcon } from "../../icons/phosphor/CaretUpDown.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { DotsThreeIcon } from "../../icons/phosphor/DotsThree.ts";
import { FolderIcon } from "../../icons/phosphor/Folder.ts";
import { GitBranchIcon } from "../../icons/phosphor/GitBranch.ts";
import { GitCommitIcon } from "../../icons/phosphor/GitCommit.ts";
import { GitDiffIcon } from "../../icons/phosphor/GitDiff.ts";
import { LockSimpleIcon } from "../../icons/phosphor/LockSimple.ts";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";
import { fragment } from "../../utils/overlay.ts";
import {
  ArtifactsCloneButton,
  ArtifactsRepoMenu,
} from "./artifacts-actions.ts";
import { ArtifactsCommits, ArtifactsCommitView } from "./artifacts-commits.ts";
import { ArtifactsCompare } from "./artifacts-compare.ts";
import { ArtifactsLink, type ArtifactsView } from "./artifacts-context.ts";
import {
  repositoriesSpec,
  requestSubscriptions,
  resourceOf,
  settleResult,
  type RequestResults,
} from "./artifacts-data.ts";
import { ArtifactsFileIcon } from "./artifacts-file-icon.ts";
import {
  ArtifactsFileSheet,
  ArtifactsFileTree,
  useFileSearch,
} from "./artifacts-file-tree.ts";
import {
  ArtifactsFileControls,
  ArtifactsFiles,
  ArtifactsFileView,
  ArtifactsFinder,
  useDisplayedFilePath,
} from "./artifacts-files.ts";
import type { ArtifactsLabels } from "./artifacts-labels.ts";
import {
  useCurrentRef,
  useRefChoices,
  type RefChoice,
  type RefChoiceGroup,
} from "./artifacts-refs.ts";
import {
  ArtifactsErrorState,
  ArtifactsFileLabel,
  ArtifactsRowKeys,
  ArtifactsSearchMorph,
  ArtifactsSheetGroup,
  ArtifactsSheetSearch,
  ArtifactsSkeletonText,
  SHEET_BODY_CLASSES,
  SHEET_ROW_CLASSES,
  TITLE_CLASSES,
} from "./artifacts-shared.ts";
import { ArtifactsTokens } from "./artifacts-tokens.ts";
import type {
  ArtifactsError,
  ArtifactsLocation,
  ArtifactsPage,
  ArtifactsProps,
  ArtifactsRepo,
  ArtifactsTab,
} from "./artifacts-types.ts";
import {
  baseName,
  findPaths,
  quotaErrorMessage,
  refLabel,
} from "./artifacts-utils.ts";

/**
 * One row, always 44px: Kumo's smallest breadcrumbs are 40px, so with padding
 * a file's path would make the bar taller than at the root.
 */
const BAR_CLASSES =
  "flex h-11 shrink-0 items-center gap-2 border-b border-kumo-hairline px-4";

/**
 * Kumo's Button draws a titled button inside a tooltip, which an overlay's
 * trigger part can't render as. The trigger takes the plain button with the
 * closed tooltip trigger's marks; the title shows no tooltip on hover.
 */
const asTooltipTrigger = (button: unknown) =>
  (button as any)
    .attr("data-base-ui-tooltip-trigger", "")
    .class("cursor-default");

// =============================================================================
// RepoBrowser: the default layout of one repository
// =============================================================================

export interface ArtifactsRepoBrowserProps {
  className?: string | undefined;
  /**
   * Show the back arrow to the repository list. Default `true`; pass
   * `false` to embed one repository on its own.
   */
  back?: boolean | undefined;
}

/**
 * The view for the current place in a repository: Files, a file, the
 * finder, Compare, Commits, one commit, or Tokens. Use it in your own layout
 * instead of copying the switch.
 */
export function ArtifactsRepoContent<M>(h: Html.H<M>, view: ArtifactsView<M>) {
  const { queries, location, finderOpen, repoState, hasFileSidebar } = view;
  if (!location) return null;
  if (location.tab === "tokens") return ArtifactsTokens(h, view);
  if (location.tab === "compare") return ArtifactsCompare(h, view);
  if (location.tab === "commits") {
    return location.commit
      ? ArtifactsCommitView(h, view)
      : ArtifactsCommits(h, view);
  }
  // An empty repository has no tree to show: just its empty state.
  if (!hasFileSidebar) {
    if (!repoState.isEmptyRepo && finderOpen) return ArtifactsFinder(h, view);
    return location.file
      ? ArtifactsFileView(h, view, { toolbar: false })
      : ArtifactsFiles(h, view, {
          emptyActions: repoState.isEmptyRepo
            ? ArtifactsCloneButton(h, view, {
                size: "base",
                variant: "primary",
              })
            : undefined,
        });
  }
  const readme = !location.file ? repoState.readmePath : undefined;
  const listing = queries.tree && !queries.tree.data && !queries.tree.error;
  const asReadme = Boolean(!location.file && (readme || listing));
  // Search replaces only the file pane so the sidebar remains usable.
  return h.div
    .class(
      "flex min-h-36 flex-1 flex-col @min-[640px]/artifacts:grid @min-[640px]/artifacts:grid-cols-[auto_minmax(0,1fr)] @min-[640px]/artifacts:grid-rows-[minmax(0,1fr)]",
    )
    .children(
      TreeColumn(h, view, readme),
      h.div.class("h-full min-h-0 min-w-0 flex-1").children(
        finderOpen
          ? ArtifactsFinder(h, view, {
              className: "h-full overflow-auto overscroll-contain",
            })
          : null,
        // Keep media and scroll position when the user cancels search.
        h.div
          .attr("hidden", finderOpen ? "" : undefined)
          .class("h-full")
          .children(
            location.file || asReadme
              ? ArtifactsFileView(h, view, {
                  readme: !location.file,
                  toolbar: false,
                  className: "h-full",
                })
              : ArtifactsFiles(h, view, {
                  className: "h-full overflow-auto overscroll-contain",
                }),
          ),
      ),
    );
}

// React mounts the tree only while its CSS column shows, so phones never ask
// for the full index. Here the root decides when the index loads, so the
// tree is always drawn.
/** Reports whether the column is displayed (narrow containers hide it). */
const WatchDisplayed = Mount.makeStream(
  "kumo/ArtifactsTreeColumn",
  { args: {} },
  (el: HTMLElement) =>
    Stream.callback<boolean>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          let last: boolean | undefined;
          const sync = () => {
            const next = getComputedStyle(el).display !== "none";
            if (next === last) return;
            last = next;
            Queue.offerUnsafe(queue, next);
          };
          sync();
          if (typeof ResizeObserver === "undefined") return undefined;
          const observer = new ResizeObserver(sync);
          observer.observe(el);
          return observer;
        }),
        (observer) => Effect.sync(() => observer?.disconnect()),
      ),
    ),
);

function TreeColumn<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  current: string | undefined,
) {
  const { sidebarId, sidebarOpen } = view;
  const visible = view.ui("treeColumn.visible", false);
  return h.div
    .class("min-h-0 self-stretch @max-[640px]/artifacts:hidden")
    .onMount(
      WatchDisplayed({}).pipe(
        Mount.map((next) => view.setUi("treeColumn.visible", next)),
      ),
    )
    .children(
      // Keep the tree mounted so reopening restores expanded folders and scroll.
      h.div
        .attrs({ id: sidebarId, hidden: sidebarOpen ? undefined : "" })
        .class("h-full w-64 border-r border-kumo-hairline")
        .children(
          visible
            ? ArtifactsFileTree(h, view, { current, className: "h-full" })
            : null,
        ),
    );
}

/**
 * One repository: header, tabs, the path bar, then `RepoContent`. Compose
 * the parts yourself for another layout.
 */
export function ArtifactsRepoBrowser<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { back = true, className }: ArtifactsRepoBrowserProps = {},
) {
  const { queries, location, labels, repoState, hasFileSidebar } = view;
  if (!location) return null;
  const beforePush = repoState.isEmptyRepo && location.tab === "files";
  const { repo } = queries;
  const hasSplitPane =
    hasFileSidebar ||
    location.tab === "compare" ||
    (location.tab === "commits" && Boolean(location.commit));
  return LayerCard(h, {
    "data-artifacts-part": "repo-browser",
    "data-tab": location.tab,
    className: cn(
      "flex min-h-0 grow flex-col overflow-clip",
      // Bound split-pane views even when their host has no explicit height.
      hasSplitPane &&
        !(repo?.error && !repo.data) &&
        "h-[calc(100dvh-1.5rem)] max-h-full overflow-y-auto @min-[640px]/artifacts:h-[calc(100dvh-3rem)]",
      className,
    ),
    children:
      repo?.error && !repo.data
        ? ArtifactsErrorState(h, {
            title: labels.openFailed(location.repo),
            error: repo.error,
            onRetry: repo.refetch,
            retrying: repo.isFetching,
            labels,
            actions: back
              ? ArtifactsLink(h, view, {
                  to: null,
                  button: { size: "sm", variant: "secondary" },
                  children: labels.backToRepositories,
                })
              : undefined,
          })
        : ([
            ArtifactsRepoHeader(h, view, {
              back,
              actions: beforePush ? ArtifactsRepoMenu(h, view) : undefined,
              className: cn(beforePush && "border-b border-kumo-hairline"),
            }),
            ...(beforePush
              ? []
              : [ArtifactsRepoTabs(h, view), ArtifactsPathBar(h, view)]),
            ArtifactsRepoContent(h, view),
          ] as View.Input<M, any>),
  });
}

// =============================================================================
// RepoSwitcher: owns its repository request
// =============================================================================

/** Repositories the switcher lists before "All repositories". */
const SWITCHER_LIMIT = 50;

interface SwitcherConfig {
  readonly repos: ArtifactsProps["repos"];
  readonly namespaces: readonly string[];
  readonly namespace: string | null;
  readonly generation: number;
  readonly current: string;
  readonly labels: ArtifactsLabels;
}

const SwitcherMessage = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  Loaded: {
    slot: Schema.String,
    key: Schema.String,
    generation: Schema.Number,
    mode: Schema.Literals(["first", "refresh", "more"]),
    ok: Schema.Boolean,
    value: Schema.Any,
  },
  Picked: { to: Schema.Any },
});

const SwitcherEvents = UiSchema.TaggedEnum({
  Navigated: { to: Schema.Any },
});

const switcherSpec = (config: SwitcherConfig, open: boolean) =>
  repositoriesSpec("repos", config.repos, config.namespaces, !open);

/**
 * The repository name as a ghost menu button listing the loaded
 * repositories of every namespace, like the explorer's switcher. It owns
 * the request so reopening the popup can reuse its rows; the request waits
 * for the first open.
 */
const RepoSwitcherComponent = Html.component({
  name: "ArtifactsRepoSwitcher",
  props: Schema.Struct({ config: Schema.Any }),
  model: Schema.Struct({ open: Schema.Boolean, results: Schema.Any }),
  message: SwitcherMessage,
  events: SwitcherEvents,
  restore: false,
}).make({
  init: () => ({ open: false, results: {} }),
  update: {
    ChangedOpen: ($, { open }) => $.evolve({ open }),
    Loaded: ($, loaded) => {
      const spec = switcherSpec($.props.config as SwitcherConfig, true);
      if (spec.key !== loaded.key) return $;
      return $.evolve({
        results: settleResult(
          $.model.results as RequestResults,
          loaded.slot,
          loaded.key,
          loaded.generation,
          loaded.ok
            ? { data: loaded.value }
            : { cause: loaded.value, mode: loaded.mode },
        ),
      });
    },
    Picked: ($, { to }) => $.emit(SwitcherEvents.Navigated({ to })),
  },
  subscriptions: ($) => {
    const config = $.props.config as SwitcherConfig;
    return requestSubscriptions(
      [switcherSpec(config, $.model.open)],
      $.model.results as RequestResults,
      config.generation,
      (loaded) => SwitcherMessage.Loaded(loaded),
    );
  },
  view: (h, model) => {
    const config = h.props.config as SwitcherConfig;
    const { current } = config;
    const repos = resourceOf<ArtifactsPage<ArtifactsRepo>, undefined>(
      switcherSpec(config, model.open),
      model.results as RequestResults,
      config.generation,
      undefined,
    );
    return DropdownMenu.Root(h, {
      key: "switcher",
      open: model.open,
      onOpenChange: (open) => SwitcherMessage.ChangedOpen({ open }),
      children: (menu) => [
        DropdownMenu.Trigger(h, menu, {
          render: Button(h, {
            variant: "ghost",
            size: "sm",
            className: "max-w-64 min-w-0 shrink",
            title: config.labels.switchRepository,
            children: [
              h.span
                .class("truncate font-medium text-kumo-default")
                .children(current),
              Icon(h, CaretUpDownIcon, {
                className: "size-3.5 shrink-0 text-kumo-subtle",
              }),
            ],
          }) as any,
        }) as View.Input<SwitcherMessage, any>,
        DropdownMenu.Content(h, menu, {
          align: "start",
          children: RepoSwitcherItems(h, menu, config, repos),
        }),
      ],
    });
  },
});
type SwitcherMessage = typeof SwitcherMessage.Type;

function RepoSwitcherItems<N>(
  h: Html.H<N>,
  menu: Parameters<typeof DropdownMenu.Item>[1],
  { labels, current, namespace }: SwitcherConfig,
  repos:
    | {
        data?: ArtifactsPage<ArtifactsRepo> | undefined;
        error?: ArtifactsError | undefined;
      }
    | undefined,
) {
  const items = repos?.data?.items;
  if (!items && !repos?.error) {
    return [
      DropdownMenu.Item(h, menu, { disabled: true, children: labels.loading }),
    ];
  }
  // The open repository is where you are, so it isn't offered.
  const others = (items ?? []).filter(
    (repo) =>
      repo.name !== current ||
      (repo.namespace !== undefined && repo.namespace !== namespace),
  );
  const shown = others.slice(0, SWITCHER_LIMIT);
  // Use the same description as the list to distinguish duplicate names.
  const names = new Set([current]);
  const duplicates = new Set<string>();
  for (const { name } of shown) {
    if (names.has(name)) duplicates.add(name);
    names.add(name);
  }
  const more =
    !!repos?.error || others.length > shown.length || repos?.data?.hasMore;
  return [
    ...shown.map((repo) =>
      DropdownMenu.Item(h, menu, {
        label: repo.name,
        onClick: SwitcherMessage.Picked({
          to: { namespace: repo.namespace, repo: repo.name },
        }) as N,
        children: h.span
          .class("grid max-w-80 min-w-0 gap-0.5")
          .children(
            h.span.class("truncate").children(repo.name),
            duplicates.has(repo.name) && repo.description
              ? h.span
                  .class("truncate text-xs text-kumo-subtle")
                  .children(repo.description)
              : null,
          ),
      }),
    ),
    // With nothing else loaded, the list is the way to another repository.
    ...(more || shown.length === 0
      ? [
          shown.length > 0 ? DropdownMenu.Separator(h, menu) : null,
          DropdownMenu.Item(h, menu, {
            onClick: SwitcherMessage.Picked({ to: null }) as N,
            children: labels.allRepositories,
          }),
        ]
      : []),
  ];
}

function RepoSwitcher<M>(h: Html.H<M>, view: ArtifactsView<M>) {
  const { location, props, labels, namespaces, namespace, generation } = view;
  if (!location) return null;
  return RepoSwitcherComponent(h, {
    key: "repo-switcher",
    props: {
      config: {
        repos: props.repos,
        namespaces,
        namespace,
        generation,
        current: location.repo,
        labels,
      } satisfies SwitcherConfig,
    },
    onEmit: {
      Navigated: ({ to }) => view.navigate(to as ArtifactsLocation | null),
    },
  });
}

// =============================================================================
// RepoHeader
// =============================================================================

export interface ArtifactsRepoHeaderProps<M> {
  className?: string | undefined;
  /**
   * Show the `Repositories / repo` crumbs: the first goes back to the list,
   * the name switches repository. Below 640px, a back arrow
   * instead. Default `true`.
   */
  back?: boolean | undefined;
  /**
   * Replaces the ⋮ menu and Clone. Compose the action parts with your own
   * Kumo Button props. Include `ArtifactsRepoMenu` for phone file actions.
   */
  actions?: Children<M> | null | undefined;
}

/** Reports whether the description is clamped. */
const MeasureOverflow = Mount.makeStream(
  "kumo/ArtifactsRepoDescription",
  { args: { description: Schema.String, expanded: Schema.Boolean } },
  (el: HTMLElement, initial, changes) =>
    Stream.callback<boolean>((queue) =>
      Effect.gen(function* () {
        let expanded = initial.expanded;
        let last: boolean | undefined;
        const check = () => {
          if (expanded) return;
          const next = el.scrollHeight > el.clientHeight;
          if (next === last) return;
          last = next;
          Queue.offerUnsafe(queue, next);
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            check();
            if (typeof ResizeObserver === "undefined") return undefined;
            const observer = new ResizeObserver(check);
            observer.observe(el);
            return observer;
          }),
          (observer) => Effect.sync(() => observer?.disconnect()),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            expanded = next.expanded;
            check();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

const DescriptionMessage = UiSchema.TaggedEnum({
  Measured: { overflows: Schema.Boolean },
  Toggled: {},
  Reset: {},
});

/** Offer Show more only when the description exceeds two lines. */
const RepoDescription = Html.component({
  name: "ArtifactsRepoDescription",
  props: Schema.Struct({
    description: Schema.String,
    hideOnMobile: Schema.Boolean,
    labels: Schema.Any,
  }),
  model: Schema.Struct({ expanded: Schema.Boolean, overflows: Schema.Boolean }),
  message: DescriptionMessage,
  restore: false,
}).make({
  init: () => ({ expanded: false, overflows: false }),
  onPropsChange: (props, previous) =>
    props.description !== previous.description
      ? DescriptionMessage.Reset()
      : undefined,
  update: {
    Measured: ($, { overflows }) => $.evolve({ overflows }),
    Toggled: ($) => $.evolve({ expanded: !$.model.expanded }),
    Reset: ($) => $.evolve({ expanded: false }),
  },
  view: (h, { expanded, overflows }) => {
    const { description, hideOnMobile } = h.props;
    const labels = h.props.labels as ArtifactsLabels;
    const id = h.id("description");
    const visibility = hideOnMobile && "@max-[640px]/artifacts:hidden";
    return fragment(
      h,
      h.p
        .attrs({ id, tabindex: expanded ? "0" : undefined })
        .class(
          cn(
            "m-0 min-w-0 text-sm text-pretty wrap-anywhere text-kumo-subtle",
            expanded
              ? "max-h-36 overflow-y-auto focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset"
              : "line-clamp-2",
            visibility,
          ),
        )
        .onMount(
          MeasureOverflow({ description, expanded }).pipe(
            Mount.map((overflows) =>
              DescriptionMessage.Measured({ overflows }),
            ),
          ),
        )
        .children(description),
      overflows
        ? Button(h, {
            type: "button",
            variant: "ghost",
            size: "xs",
            "aria-expanded": expanded,
            "aria-controls": id,
            onClick: DescriptionMessage.Toggled(),
            className: cn(
              "-ml-1.5 justify-self-start @max-[640px]/artifacts:min-h-8",
              visibility,
            ),
            children: expanded ? labels.showLess : labels.showMore,
          })
        : null,
    );
  },
});

/**
 * `Repositories / repo` crumbs with the ⋮ menu and Clone on their row, then
 * the name and the description. Below 640px the header puts actions in a sheet. Folders and
 * commit views keep the repository description.
 */
export function ArtifactsRepoHeader<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { back = true, actions, className }: ArtifactsRepoHeaderProps<M> = {},
) {
  const { queries, location, labels, namespace, arrival } = view;
  if (!location) return null;
  const info = queries.repo?.data;
  const name = location.repo;
  const hideMobileDescription =
    Boolean(location.file) || location.tab === "tokens";

  return h.div
    .attr("data-artifacts-part", "repo-header")
    .class(
      cn(
        "grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1 gap-y-2 pt-3 pr-2 pb-2 pl-1 @min-[640px]/artifacts:grid-cols-[minmax(0,1fr)_auto] @min-[640px]/artifacts:gap-x-3 @min-[640px]/artifacts:px-4",
        // Keep the back and menu buttons beside the name as the description grows.
        info?.description &&
          !hideMobileDescription &&
          "@max-[640px]/artifacts:items-start",
        className,
      ),
    )
    .children(
      ...(back
        ? [
            ArtifactsLink(h, view, {
              to: null,
              attrs: { "aria-label": labels.backToRepositories },
              className: cn(
                buttonVariants({
                  variant: "ghost",
                  size: "lg",
                  shape: "square",
                }),
                "col-start-1 row-start-1 @min-[640px]/artifacts:hidden",
              ),
              children: Icon(h, CaretLeftIcon, { className: "size-5" }).attr(
                "aria-hidden",
                "true",
              ),
            }),
            // `Repositories / repo`: the first leads back to the list, the
            // name switches repository across namespaces.
            h.nav
              .attr("aria-label", labels.repositoryCrumbs)
              // Pulled left so the ghost text lines up with the title below.
              .class(
                "-ml-2 flex min-w-0 items-center gap-0.5 @max-[640px]/artifacts:hidden @min-[640px]/artifacts:col-start-1 @min-[640px]/artifacts:row-start-1",
              )
              .children(
                // The repository name gives way first.
                ArtifactsLink(h, view, {
                  to: null,
                  attrs: { title: labels.backToRepositories },
                  className: cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "max-w-[40%] min-w-0 shrink-0",
                  ),
                  children: h.span
                    .class("truncate")
                    .children(labels.repositories),
                }),
                h.span
                  .attr("aria-hidden", "true")
                  .class("text-kumo-subtle select-none")
                  .children("/"),
                RepoSwitcher(h, view),
              ),
          ]
        : []),
      // Limit the line length when the description is expanded.
      h.div
        .class(
          cn(
            "col-start-2 row-start-1 grid max-w-xl min-w-0 gap-0.5",
            back
              ? "@min-[640px]/artifacts:col-span-2 @min-[640px]/artifacts:col-start-1 @min-[640px]/artifacts:row-start-2"
              : "@max-[640px]/artifacts:pl-3 @min-[640px]/artifacts:col-start-1",
          ),
        )
        .children(
          // One line; the full name on hover, as GitHub's repo title does.
          // Claims focus when the user arrives in the repository.
          h.h2
            .attrs({ tabindex: "-1", title: name })
            .class(cn(TITLE_CLASSES, "@max-[640px]/artifacts:text-lg"))
            .onMount(view.arrivalMount(arrival === "repository"))
            .children(h.span.class("truncate").children(name)),
          !info && !queries.repo?.error
            ? ArtifactsSkeletonText(h, {
                size: "sm",
                width: 100,
                className: cn(
                  "w-72 max-w-full",
                  hideMobileDescription && "@max-[640px]/artifacts:hidden",
                ),
              })
            : null,
          info?.description
            ? RepoDescription(h, {
                key: `${namespace}\n${name}`,
                props: {
                  description: info.description,
                  hideOnMobile: hideMobileDescription,
                  labels,
                },
              })
            : null,
        ),
      // One set of actions: beside the crumbs, or beside the title. On phones Clone lives inside the ⋮ sheet.
      h.div
        .class(
          "col-start-3 row-start-1 ml-auto flex shrink-0 items-center gap-1 @min-[640px]/artifacts:col-start-2 @min-[640px]/artifacts:gap-2",
        )
        .children(
          (actions as any) ?? [
            ArtifactsRepoMenu(h, view),
            ArtifactsCloneButton(h, view, {
              className: "@max-[640px]/artifacts:hidden",
            }),
          ],
        ),
    );
}

// =============================================================================
// RepoTabs: Files, Compare, Commits, Tokens
// =============================================================================

/**
 * Files, Compare (when the root has `compare`), Commits, and Tokens (when it
 * has `tokens`), as Kumo underline tabs. With `getHref` each tab is a link.
 */
export function ArtifactsRepoTabs<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: { className?: string | undefined } = {},
) {
  const { location, navigate, hrefFor, props, labels, hasCompare } = view;
  if (!location) return null;

  const items: { value: ArtifactsTab; label: string; icon: IconData }[] = [
    { value: "files", label: labels.files, icon: FolderIcon },
  ];
  if (hasCompare) {
    items.push({ value: "compare", label: labels.compare, icon: GitDiffIcon });
  }
  items.push({ value: "commits", label: labels.commits, icon: GitCommitIcon });
  if (props.tokens) {
    items.push({ value: "tokens", label: labels.tokens, icon: LockSimpleIcon });
  }
  // Phones reach Tokens from the action sheet; the tab shows only while open.
  const phoneHidden = (value: ArtifactsTab) =>
    value === "tokens" && location.tab !== "tokens"
      ? "@max-[640px]/artifacts:hidden"
      : undefined;

  // Compare starts with the open branch against the default branch.
  const target = (tab: ArtifactsTab): ArtifactsLocation => ({
    repo: location.repo,
    ref: location.ref,
    tab,
    ...(tab === "compare" &&
      location.tab !== "compare" && { head: location.ref }),
    ...(tab === "compare" &&
      location.tab === "compare" && {
        base: location.base,
        head: location.head,
        compareMode: location.compareMode,
      }),
  });

  return h.div
    .attr("data-artifacts-part", "repo-tabs")
    .class(cn("flex shrink-0 items-center", className))
    .children(
      Tabs(h, {
        key: "repo-tabs",
        className: "min-w-0 flex-1",
        variant: "underline",
        "aria-label": labels.repositoryTabs,
        // Top padding sits inside the scrolling tablist (not on the wrapper)
        // so the 2px :focus-visible ring is never clipped by overflow-y-hidden.
        listClassName: "h-9.5 px-3 pt-2",
        value: location.tab,
        // Focus stays on the tab, as tabs do.
        onValueChange: (tab) =>
          tab !== location.tab
            ? navigate(target(tab as ArtifactsTab), { focus: false })
            : undefined,
        tabs: items.map(({ value, label, icon }) => {
          const href = hrefFor(target(value));
          return {
            value,
            className: cn("text-kumo-default", phoneHidden(value)),
            label: h.span
              .class("inline-flex items-center gap-1.5")
              .children(Icon(h, icon, { className: "size-3.5" }), label),
            ...(href !== undefined && { render: h.a.attr("href", href) }),
          };
        }),
      }),
    );
}

// =============================================================================
// PathBar: the ref picker, breadcrumbs, Find a file
// =============================================================================

const CRUMB_LINK =
  "min-w-0 truncate text-kumo-subtle no-underline hover:text-kumo-default";

function ParentFolderPopover<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { folders, key }: { folders: { name: string; path: string }[]; key: string },
) {
  const { location, labels } = view;
  if (!location) return null;
  const root = { repo: location.repo, ref: location.ref };
  return Popover.Root(h, {
    key,
    align: "start",
    sideOffset: 6,
    children: (popover: PopoverParts) => [
      Popover.Trigger(h, popover, {
        render: Button(h, {
          variant: "ghost",
          shape: "square",
          size: "sm",
          className: "shrink-0",
          icon: Icon(h, DotsThreeIcon, { weight: "bold" }),
          "aria-label": labels.parentFolders,
          title: labels.parentFolders,
        }) as any,
      }) as View.Input<M, any>,
      Popover.Content(h, popover, {
        className:
          "grid max-h-[min(22rem,var(--available-height))] w-52 overflow-y-auto p-1",
        children: [
          Popover.Title(h, popover, {
            className: "sr-only",
            children: labels.parentFolders,
          }),
          ...folders.map((folder) =>
            ArtifactsLink(h, view, {
              to: { ...root, path: folder.path },
              attrs: { title: folder.path },
              className: cn(
                buttonVariants({ size: "sm", variant: "ghost" }),
                "w-full min-w-0 justify-start gap-2",
              ),
              children: [
                Icon(h, FolderIcon, {
                  className: "size-3.5 shrink-0 text-kumo-subtle",
                }),
                h.span.class("truncate").children(folder.name),
              ],
            }),
          ),
        ],
      }),
    ],
  });
}

/**
 * Breadcrumbs draws its children twice, once per breakpoint. A keyed child
 * needs its own key in each copy, which Breadcrumbs hands to the child it
 * builds per trail ("mobile" or "desktop"), as it does for its Clipboard.
 */
const perTrail = (render: (trail: string) => unknown) =>
  ({
    [Symbol.for("@kumo-effect/kumo/Breadcrumbs.Clipboard")]: render,
  }) as never;

/** Keep the root and current page visible. More than two folders use one popover. */
export function ArtifactsBreadcrumbs<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: { className?: string | undefined } = {},
) {
  const { location, labels } = view;
  if (!location) return null;
  const path = location.file ?? location.path;
  const parts = path.split("/").filter(Boolean);
  // The last part counts toward folder depth only when viewing a folder.
  const depth = location.file ? parts.length - 1 : parts.length;
  const current = parts.pop();
  const root = { repo: location.repo, ref: location.ref };
  const folders = parts.map((name, index) => ({
    name,
    path: parts.slice(0, index + 1).join("/"),
  }));

  return Breadcrumbs(h, {
    size: "sm",
    "aria-label": labels.path,
    className: cn("min-w-0 flex-[1_1_12rem]", className),
    children: current
      ? [
          ArtifactsLink(h, view, {
            to: root,
            attrs: { title: location.repo },
            className: cn(CRUMB_LINK, "max-w-[25%] shrink-0"),
            children: location.repo,
          }),
          Breadcrumbs.Separator(h),
          ...(depth > 2
            ? [
                perTrail((trail) =>
                  ParentFolderPopover(h, view, {
                    key: `${trail}:${path}`,
                    folders,
                  }),
                ),
                Breadcrumbs.Separator(h),
              ]
            : folders.flatMap((folder) => [
                ArtifactsLink(h, view, {
                  to: { ...root, path: folder.path },
                  className: cn(CRUMB_LINK, "max-w-[18%]"),
                  attrs: { title: folder.path },
                  children: folder.name,
                }),
                Breadcrumbs.Separator(h),
              ])),
          location.file
            ? perTrail((trail) =>
                Breadcrumbs.Current(h, {
                  children: ArtifactsFileLabel(h, {
                    key: `${trail}:${current}`,
                    name: current,
                  }),
                }),
              )
            : Breadcrumbs.Current(h, { children: current }),
        ]
      : Breadcrumbs.Current(h, { children: location.repo }),
  });
}

const BRANCH_MOTION =
  "duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";

/** Measure the ref at its final width so long names stay stable during the
 * phone animation. Beside the sidebar toggle, the picker changes instantly.
 * On desktop it is the combobox's trigger; on phones it opens the sheet. */
function CompactBranchButton<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    name,
    className,
    onOpenSheet,
    combobox,
  }: {
    name: string;
    className?: string | undefined;
    onOpenSheet?: M | undefined;
    combobox?: ComboboxParts | undefined;
  },
) {
  const { location, labels } = view;
  const expanded = location?.tab === "commits";
  const mobile = onOpenSheet !== undefined;
  const label = labels.refButton(name);
  const button = Button(h, {
    variant: "secondary",
    size: mobile ? "lg" : "sm",
    className: cn(
      "justify-start overflow-hidden p-0",
      mobile && ["transition-[width]", BRANCH_MOTION],
      mobile ? "w-10" : "w-6.5",
      expanded && (mobile ? "w-full" : "w-44"),
      className,
    ),
    "aria-label": label,
    ...(mobile && { title: label }),
    "aria-haspopup": mobile ? "dialog" : undefined,
    onClick: onOpenSheet,
    children: h.span
      .attr("aria-hidden", "true")
      .class(
        cn(
          "flex shrink-0 items-center",
          mobile ? "w-[100cqw] pr-3" : "w-44 pr-2",
        ),
      )
      .children(
        h.span
          .class(cn("flex shrink-0 justify-center", mobile ? "w-10" : "w-6.5"))
          .children(Icon(h, GitBranchIcon)),
        h.span
          .class(
            cn(
              "flex min-w-0 flex-1 items-center gap-2",
              !expanded && "invisible opacity-0",
              mobile &&
                "transition-[opacity,visibility] duration-75 ease-out motion-reduce:transition-none",
              mobile && expanded && "delay-[125ms]",
            ),
          )
          .children(
            ArtifactsFileLabel(h, {
              key: `ref:${name}`,
              name,
              className: cn("flex-1", !mobile && "font-mono"),
            }),
            Icon(h, mobile ? CaretDownIcon : CaretUpDownIcon, {
              className: cn(
                "shrink-0 text-kumo-subtle",
                mobile ? "size-4" : "size-3.5",
              ),
            }),
          ),
      ),
  });
  if (mobile || !combobox) return button;
  // Combobox.Trigger: the search input then sits in the popup.
  if (!combobox.kit) {
    combobox.recorded.inputInPopup = true;
    return null;
  }
  return combobox.kit.trigger(asTooltipTrigger(button)) as View.Input<M, any>;
}

export interface ArtifactsRefPickerProps<M> {
  className?: string | undefined;
  /** Collapse to an icon beside the file controls on narrow desktops. */
  compact?: boolean | undefined;
  /** Whether the list is open. Pair with `onOpenChange`. */
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  /** The selected revision instead of `location.ref`. `""` is the default branch. */
  value?: string | undefined;
  /** Sent with the picked revision instead of opening it. */
  onValueChange?: ((ref: string) => M | undefined) | undefined;
  /** The trigger's accessible name. Default `labels.branchOrTag`. */
  label?: string | undefined;
  /** Tells several pickers in one repository apart (their search text). */
  key?: string | undefined;
}

/**
 * Search branches and tags by name in a Kumo `Combobox`.
 * An empty `location.ref` selects the default branch.
 */
export function ArtifactsRefPicker<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    className,
    compact = false,
    open,
    onOpenChange,
    value: selected,
    onValueChange,
    label,
    key = "ref-picker",
  }: ArtifactsRefPickerProps<M> = {},
) {
  const { location, labels } = view;
  if (!location) return null;
  const uiKey = `refQuery:${key}`;
  // The search text belongs to the revision it was typed for.
  const typed = view.ui<{ at: string; query: string } | null>(uiKey, null);
  const at = selected ?? location.ref;
  const query = typed?.at === at ? typed.query : "";
  const { current, currentChoice, groups, pick, refsError, refetchRefs } =
    useRefChoices(view, query, { ref: selected, onPick: onValueChange });
  // The combobox filters by its input, so it gets every choice.
  const all = query
    ? useRefChoices(view, "", { ref: selected }).groups
    : groups;
  const name = label ?? labels.branchOrTag;
  const withValue = (item: RefChoice) => ({ ...item, value: item.key });
  const items = all.map((group) => ({
    ...group,
    items: group.items.map(withValue),
  }));
  // React's `isItemEqualToValue` matches items by ref, but the hidden input
  // keeps the `current:` key of the value it was given.
  const chosen = withValue(currentChoice);
  const shown = (ref: string) =>
    h.span.class("flex min-w-0 items-center gap-1.5").children(
      Icon(h, GitBranchIcon, {
        className: "size-3.5 shrink-0 text-kumo-subtle",
      }),
      h.span
        .class("min-w-0 truncate font-mono text-xs")
        .children(refLabel(ref) || labels.branchOrTag),
    );

  return h.div
    .class(cn("min-w-0", compact ? "w-fit" : "w-44", className))
    .children(
      Combobox(h, {
        key,
        items,
        value: chosen,
        size: "sm",
        open,
        onOpenChange: (next: boolean) => onOpenChange?.(next),
        inputValue: query,
        onInputValueChange: (next: string) =>
          view.setUi(uiKey, { at, query: next }),
        onValueChange: (next: RefChoice | null) =>
          next ? pick(next.ref) : view.setUi(uiKey, null),
        children: (cb: ComboboxParts) => [
          compact
            ? CompactBranchButton(h, view, {
                name: refLabel(current) || labels.branchOrTag,
                combobox: cb,
              })
            : withTitle(
                Combobox.TriggerValue(h, cb, {
                  className: "w-full",
                  "aria-label": name,
                  placeholder: shown(current) as never,
                  children: (value: unknown) =>
                    shown(
                      value &&
                        typeof value === "object" &&
                        "ref" in value &&
                        typeof value.ref === "string"
                        ? value.ref
                        : current,
                    ),
                }),
                current ? labels.refButton(refLabel(current)) : name,
              ),
          Combobox.Content(h, cb, {
            className: "w-72 text-pretty",
            align: "start",
            children: [
              withAttr(
                Combobox.Input(h, cb, {
                  placeholder: labels.findRef,
                  "aria-label": labels.findRef,
                }),
                "spellcheck",
                "false",
              ),
              refsError
                ? RefError(h, view, {
                    hasChoices: groups.length > 0,
                    error: refsError,
                    onRetry: refetchRefs,
                  })
                : null,
              !refsError
                ? Combobox.Empty(h, cb, { children: labels.noRefMatches })
                : null,
              Combobox.List(h, cb, {
                children: (group: RefChoiceGroup) =>
                  Combobox.Group(h, cb, {
                    children: [
                      Combobox.GroupLabel(h, cb, { children: group.value }),
                      Combobox.Collection(h, cb, {
                        children: (item: RefChoice) =>
                          Combobox.Item(h, cb, {
                            value: item,
                            className: "grid-cols-[minmax(0,1fr)_16px]",
                            children: h.span
                              .class("flex min-w-0 items-baseline gap-2")
                              .children(
                                ArtifactsFileLabel(h, {
                                  key: `ref-item:${item.key}`,
                                  name: item.label,
                                  className: "font-mono text-xs",
                                }),
                                item.hint
                                  ? h.span
                                      .class(
                                        "ml-auto shrink-0 text-xs text-kumo-subtle",
                                      )
                                      .children(item.hint)
                                  : null,
                              ),
                          }),
                      }),
                    ],
                  }),
              }),
            ],
          }),
        ],
      }),
    );
}

const withAttr = (element: unknown, name: string, value: string) =>
  element ? (element as any).attr(name, value) : element;
const withTitle = (element: unknown, title: string) =>
  withAttr(element, "title", title);

/**
 * Below 640px, the branch button expands to full width on Commits and
 * opens a Kumo `LayerDialog` sheet of branches and tags. The keyboard stays
 * down until you tap the search field. Typing filters the available options.
 */
export function ArtifactsBranchSheet<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: { className?: string | undefined } = {},
) {
  const { location, labels } = view;
  if (!location) return null;
  // The sheet closes when the ref changes.
  const state = view.ui<{ at: string; query: string } | null>(
    "branchSheet",
    null,
  );
  const open = state?.at === location.ref;
  const current = useCurrentRef(view);
  const close = view.setUi("branchSheet", null);
  return fragment(
    h,
    CompactBranchButton(h, view, {
      name: refLabel(current) || labels.branchOrTag,
      className,
      onOpenSheet: view.setUi("branchSheet", { at: location.ref, query: "" }),
    }),
    LayerDialog.Root(h, {
      key: "branch-sheet",
      open,
      onOpenChange: (next) => (next ? undefined : close),
      children: (dialog: LayerDialogParts) => [
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: labels.switchBranch }),
            LayerDialog.Body(h, dialog, {
              children: open
                ? BranchSheetBody(h, view, {
                    query: state.query,
                    setQuery: (query) =>
                      view.setUi("branchSheet", { at: location.ref, query }),
                    close,
                  })
                : null,
            }),
          ],
        }),
      ],
    }),
  );
}

function BranchSheetBody<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    query,
    setQuery,
    close,
  }: { query: string; setQuery: (query: string) => M; close: M },
) {
  const { location, labels } = view;
  if (!location) return null;
  const { groups, pick, refsError, refetchRefs } = useRefChoices(view, query);
  // Picking another ref closes the sheet with the ref change.
  const onPick = (next: string) => pick(next) ?? close;
  const [first] = groups.flatMap((group) => group.items);

  return h.div.class(SHEET_BODY_CLASSES).children(
    ArtifactsSheetSearch(h, {
      value: query,
      onValueChange: setQuery,
      label: labels.findRef,
      placeholder: labels.findRef,
      onKeyDown: (event: Html.KeyPayload) =>
        event.key === "Enter" && !event.composing && first
          ? onPick(first.ref)
          : undefined,
    }),
    refsError
      ? RefError(h, view, {
          hasChoices: groups.length > 0,
          error: refsError,
          onRetry: refetchRefs,
        })
      : null,
    h.div
      .attr("data-artifacts-rows", "")
      .class("[contain:inline-size]")
      .onMount(ArtifactsRowKeys())
      .children(
        ...groups.map((group) =>
          ArtifactsSheetGroup(h, {
            title: group.value,
            children: group.items.map((item) =>
              h.li.key(item.key).children(
                h.button
                  .attrs({
                    type: "button",
                    "data-artifacts-row": "",
                    "data-current": item.current ? "" : undefined,
                    "aria-current": item.current ? "true" : undefined,
                  })
                  .class(SHEET_ROW_CLASSES)
                  .on("click", onPick(item.ref))
                  .children(
                    h.span.class("grid min-w-0 flex-1").children(
                      ArtifactsFileLabel(h, {
                        key: `branch-sheet:${item.key}`,
                        name: item.label,
                        className: "font-mono text-sm",
                      }),
                      item.hint
                        ? h.span
                            .class(
                              "truncate text-sm font-normal text-kumo-subtle",
                            )
                            .children(item.hint)
                        : null,
                    ),
                    item.current
                      ? Icon(h, CheckIcon, {
                          className: "size-5 shrink-0",
                        }).attr("aria-hidden", "true")
                      : null,
                  ),
              ),
            ),
          }),
        ),
        !refsError && groups.length === 0
          ? h.p
              .class("m-0 py-6 text-center text-sm text-kumo-subtle")
              .children(labels.noRefMatches)
          : null,
      ),
  );
}

/**
 * React's path bar effects: reads the toolbar mode CSS sets from the
 * Artifacts container width, closes search when it switches to phones, and
 * handles `/` and Escape for the focused browser.
 */
const WatchPathBar = Mount.makeStream(
  "kumo/ArtifactsPathBar",
  { args: { finderOpen: Schema.Boolean, shortcut: Schema.Boolean } },
  (bar: HTMLElement, initial, changes) =>
    Stream.callback<"wide" | "narrow" | "mobile" | "close">((queue) =>
      Effect.gen(function* () {
        let args = initial;
        let last: string | undefined;
        const sync = () => {
          const raw = getComputedStyle(bar)
            .getPropertyValue("--artifacts-toolbar")
            .trim();
          const mode = raw === "narrow" || raw === "mobile" ? raw : "wide";
          if (mode !== last) {
            last = mode;
            Queue.offerUnsafe(queue, mode);
          }
          // A hidden finder would leave the user stuck on the results screen.
          if (mode === "mobile" && args.finderOpen)
            Queue.offerUnsafe(queue, "close");
        };
        // Slash belongs to the focused browser. Never steal typing, dialog
        // keys or a shortcut intended for another embedded repository.
        const shortcut = (event: KeyboardEvent) => {
          const root = bar.closest<HTMLElement>("[data-artifacts-root]");
          if (!root || !args.shortcut) return;
          const doc = root.ownerDocument;
          if (
            event.defaultPrevented ||
            event.isComposing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey
          )
            return;
          const target = event.target;
          if (
            !(target instanceof HTMLElement) ||
            target.isContentEditable ||
            target.closest(
              "textarea,input,select,[role=textbox],[role=combobox],[role=dialog],[role=menu]",
            )
          )
            return;
          if (
            !root.contains(target) &&
            (target !== doc.body ||
              doc.querySelectorAll("[data-artifacts-root]").length !== 1)
          )
            return;
          if (event.key === "Escape" && args.finderOpen) {
            event.preventDefault();
            Queue.offerUnsafe(queue, "close");
            bar
              .querySelector<HTMLElement>("[data-artifacts-finder-trigger]")
              ?.focus();
          } else if (event.key === "/") {
            // CSS may already have switched modes before ResizeObserver runs.
            const phone = bar.querySelector<HTMLElement>(
              "[data-artifacts-file-sheet]",
            );
            const trigger = phone?.getClientRects().length
              ? phone
              : bar.querySelector<HTMLElement>(
                  "[data-artifacts-finder-trigger]",
                );
            if (!trigger) return;
            event.preventDefault();
            trigger.click();
          }
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            sync();
            bar.ownerDocument.addEventListener("keydown", shortcut);
            if (typeof ResizeObserver === "undefined") return undefined;
            const observer = new ResizeObserver(sync);
            observer.observe(bar);
            return observer;
          }),
          (observer) =>
            Effect.sync(() => {
              observer?.disconnect();
              bar.ownerDocument.removeEventListener("keydown", shortcut);
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            args = next;
            sync();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/**
 * The branch picker, breadcrumbs and file finder sit under the tabs.
 * Below 640px the branch and file dropdowns open Kumo LayerDialogs.
 */
export function ArtifactsPathBar<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: { className?: string | undefined } = {},
) {
  const {
    location,
    repoState,
    labels,
    finderOpen,
    finderQuery,
    setFinderQuery,
    setFinderOpen,
    hasFileSidebar,
    sidebarId,
    toolbarMode,
    sidebarOpen,
    setSidebarOpen,
    recentFiles,
  } = view;
  const path = useDisplayedFilePath(view);
  const files = location?.tab === "files";
  const hasBar =
    location?.tab === "commits" || (files && !repoState.isEmptyRepo);
  if (!hasBar || !location) return null;
  const narrowDesktop = toolbarMode === "narrow";
  // Returning controls only need to wait when the branch picker moves.
  const fileControl = files
    ? "motion-safe:transition-[opacity,visibility] motion-safe:delay-150 motion-safe:duration-75"
    : "invisible opacity-0";
  const deep = Boolean(location.file ?? location.path);
  const sidebarLabel = sidebarOpen
    ? labels.collapseFileSidebar
    : labels.expandFileSidebar;
  // Enter in the search opens the Finder's first match.
  const query = finderQuery.trim();
  const [firstResult] = query
    ? findPaths(
        useFileSearch(view, finderQuery)?.data ?? [],
        query,
        recentFiles,
      )
    : [];

  return h.div
    .attr("data-artifacts-part", "path-bar")
    .class(
      cn(
        BAR_CLASSES,
        "@max-[640px]/artifacts:h-14 @max-[640px]/artifacts:[--artifacts-toolbar:mobile]",
        "@min-[640px]/artifacts:@max-[768px]/artifacts:[--artifacts-toolbar:narrow]",
        className,
      ),
    )
    .onMount(
      WatchPathBar({
        finderOpen,
        shortcut: Boolean(files && hasFileSidebar),
      }).pipe(
        Mount.map((out) =>
          out === "close" ? setFinderOpen(false) : view.setToolbarMode(out),
        ),
      ),
    )
    .children(
      h.div
        .class(
          "relative flex shrink-0 items-center @max-[640px]/artifacts:hidden",
        )
        .children(
          h.div
            .class(cn("absolute left-0", !narrowDesktop && fileControl))
            .children(
              hasFileSidebar
                ? Button(h, {
                    type: "button",
                    size: "sm",
                    shape: "square",
                    variant: "secondary",
                    className: "group/sidebar",
                    // Split the 12px sidebar outline so only its divider moves.
                    icon: h.svg
                      .attrs({
                        "aria-hidden": "true",
                        width: "12",
                        height: "12",
                        fill: "none",
                        stroke: "currentColor",
                        "stroke-width": "0.75",
                      })
                      .children(
                        (h.el as any)("rect").attrs({
                          x: "1.5",
                          y: "2.25",
                          width: "9",
                          height: "7.5",
                          rx: "0.375",
                        }),
                        h.path
                          .attr("d", "M4.125 2.25v7.5")
                          .class(
                            cn(
                              "transition-transform duration-200 ease-in-out motion-reduce:transition-none",
                              sidebarOpen
                                ? "group-hover/sidebar:-translate-x-px"
                                : "group-hover/sidebar:translate-x-px",
                            ),
                          ),
                      ),
                    "aria-label": sidebarLabel,
                    title: sidebarLabel,
                    "aria-expanded": sidebarOpen,
                    "aria-controls": sidebarId,
                    onClick: setSidebarOpen(!sidebarOpen),
                  })
                : null,
            ),
          ArtifactsRefPicker(h, view, {
            compact: narrowDesktop,
            className: cn(
              "w-fit max-w-44",
              !narrowDesktop && ["transition-[margin-left]", BRANCH_MOTION],
              hasFileSidebar && "ml-8.5",
            ),
          }),
        ),
      files && toolbarMode !== "mobile"
        ? ArtifactsFileControls(h, view, {
            finder: hasFileSidebar
              ? ArtifactsSearchMorph(h, {
                  className: "col-start-1 row-start-1 justify-self-end",
                  openClassName: "w-full",
                  open: finderOpen,
                  onOpenChange: setFinderOpen,
                  value: finderQuery,
                  onValueChange: setFinderQuery,
                  label: labels.findFileByName,
                  placeholder: labels.findFileByName,
                  cancelLabel: labels.cancelSearch,
                  triggerProps: {
                    "data-artifacts-finder-trigger": "",
                    "aria-keyshortcuts": "/",
                  },
                  inputProps: { "data-artifacts-finder-input": "" },
                  // Empty, the first row is a recent file: Enter waits for a query.
                  onKeyDown: (event) =>
                    event.key === "Enter" && firstResult !== undefined
                      ? view.navigate({
                          repo: location.repo,
                          ref: location.ref,
                          file: firstResult,
                        })
                      : undefined,
                })
              : null,
            children: deep
              ? ArtifactsBreadcrumbs(h, view, { className: "flex-1" })
              : path
                ? h.span
                    .class(
                      "flex min-w-0 flex-1 items-center gap-1.5 font-medium",
                    )
                    .children(
                      ArtifactsFileIcon(h, {
                        path,
                        className: "size-3.5",
                        renderFileIcon: view.renderFileIcon,
                        previews: view.previews,
                      }),
                      ArtifactsFileLabel(h, {
                        key: `bar:${path}`,
                        name: baseName(path),
                      }),
                    )
                : null,
          })
        : null,
      h.div
        .class(
          "@container relative flex min-w-0 flex-1 items-center @min-[640px]/artifacts:hidden",
        )
        .children(
          ArtifactsBranchSheet(h, view),
          h.div
            .class(cn("absolute right-0 w-[calc(100%-3rem)]", fileControl))
            .children(
              hasFileSidebar
                ? ArtifactsFileSheet(h, view, { className: "w-full" })
                : null,
            ),
        ),
    );
}

function RefError<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    hasChoices,
    error,
    onRetry,
  }: {
    hasChoices: boolean;
    error: ArtifactsError;
    onRetry: M | undefined;
  },
) {
  const { labels } = view;
  if (!hasChoices)
    return ArtifactsErrorState(h, {
      title: labels.refsFailed,
      error,
      onRetry,
      labels,
    });
  return Banner(h, {
    variant: "error",
    description: quotaErrorMessage(error) ?? labels.refsFailed,
    action:
      onRetry !== undefined
        ? Banner.Action(h, {
            variant: "secondary",
            onClick: onRetry,
            children: labels.tryAgain,
          })
        : undefined,
  });
}
