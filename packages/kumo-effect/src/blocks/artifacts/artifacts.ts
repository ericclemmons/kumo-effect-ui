/**
 * Artifacts block: browse repositories with a set of async loaders. Supply
 * action callbacks to enable writes. Port of @cloudflare/kumo's Artifacts.
 *
 * One component owns the block's state (React's `useArtifactsState`,
 * `useArtifactsData` and the finder draft); the parts are view functions
 * that read the `ArtifactsView` it builds. Loaders run in Subscriptions
 * keyed by their arguments, so leaving a place aborts their `signal`.
 */
import { Duration, Effect, Queue, Schema, Stream } from "effect";
import { Command, Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";
import {
  FocusArrival,
  LoadAuthor,
  directoryOf,
  shownAuthor,
  type ActionThen,
  type ArtifactsAuthorDirectory,
  type ArtifactsView,
  type FolderWalkSnapshot,
  type ToolbarMode,
} from "./artifacts-context.ts";
import {
  allSpecs,
  artifactsSpecs,
  deriveRepoState,
  fileIndex,
  folderReader,
  listOf,
  repositoriesSpec,
  repositorySearchSpec,
  requestLoad,
  requestSubscriptions,
  resourceOf,
  retryMode,
  settleResult,
  toError,
  type LoadMode,
  type RequestResults,
  type RequestSpec,
} from "./artifacts-data.ts";
import {
  ARTIFACTS_DEFAULT_LABELS,
  type ArtifactsLabels,
} from "./artifacts-labels.ts";
import { previews as builtinPreviews } from "./artifacts-previews.ts";
import { ArtifactsRepoBrowser } from "./artifacts-repo-browser.ts";
import { ArtifactsRepoList } from "./artifacts-repo-list.ts";
import { ArtifactsUnavailable } from "./artifacts-repo-list.ts";
import type {
  ArtifactsAuthor,
  ArtifactsCreateLocation,
  ArtifactsLocation,
  ArtifactsPreview,
  ArtifactsProps,
  ArtifactsRepo,
  ArtifactsRepoLocation,
} from "./artifacts-types.ts";
import {
  fileByteSize,
  formatLocation,
  httpsRemote,
  isAccessDenied,
  isCreateLocation,
  isSizeLimitError,
  resolveLocation,
} from "./artifacts-utils.ts";

/**
 * Artifacts props: React's `ArtifactsProps`, plus what React reads from
 * context (`labels`, `previews`, `authors`).
 */
export interface ArtifactsBlockProps<M> extends Omit<
  ArtifactsProps,
  "onLocationChange"
> {
  /**
   * Called whenever the user goes somewhere else, before the block shows it.
   * Returns your message, such as one that updates your router.
   */
  readonly onLocationChange?:
    | ((
        location: ArtifactsLocation | null,
        details: { readonly replace: boolean },
      ) => M | undefined)
    | undefined;
  /** Replaces some or all of the copy (React's `LabelsContext`). */
  readonly labels?: Partial<ArtifactsLabels> | undefined;
  /** Replaces the file previews (React's `FilePreviews` context). */
  readonly previews?: readonly ArtifactsPreview[] | undefined;
  /** Avatars and agent flags (React's `AuthorDirectory` context). */
  readonly authors?: ArtifactsAuthorDirectory | undefined;
  /** Tells several blocks under one parent apart. */
  readonly key?: string | undefined;
  /**
   * Draws the open repository in place of the default browser, from the
   * exported parts (React's `<ArtifactsLayout repository={…}>`). The list and
   * create routes keep their defaults.
   */
  readonly repository?:
    | (<R>(h: Html.H<R>, view: ArtifactsView<R>) => Children<R>)
    | undefined;
}

type Config = ArtifactsBlockProps<unknown>;

const Message = UiSchema.TaggedEnum({
  Navigated: {
    to: Schema.Any,
    replace: Schema.Boolean,
    focus: Schema.Boolean,
  },
  ChangedFinder: { open: Schema.Boolean },
  ChangedFinderQuery: { query: Schema.String },
  ChangedTreeRequest: { request: Schema.Any },
  RevealedInTree: { path: Schema.String },
  ChangedToolbarMode: { mode: Schema.Literals(["wide", "narrow", "mobile"]) },
  ChangedSidebar: { open: Schema.Boolean },
  Refreshed: {},
  TickedRefresh: {},
  Loaded: {
    slot: Schema.String,
    key: Schema.String,
    generation: Schema.Number,
    mode: Schema.Literals(["first", "refresh", "more"]),
    ok: Schema.Boolean,
    value: Schema.Any,
  },
  RequestedLoad: {
    slot: Schema.String,
    mode: Schema.Literals(["first", "refresh", "more"]),
  },
  ChangedUi: { values: Schema.Any },
  RanAction: { key: Schema.String, run: Schema.Any, then: Schema.Any },
  SettledAction: {
    key: Schema.String,
    ok: Schema.Boolean,
    value: Schema.Any,
    then: Schema.Any,
  },
  AnsweredAuthor: { email: Schema.String, author: Schema.Any },
  Arrived: {},
  UpdatedWalk: { key: Schema.String, snapshot: Schema.Any },
  KeptWalking: {},
  ChangedProps: {},
});
type Message = typeof Message.Type;

export const ArtifactsEvents = UiSchema.TaggedEnum({
  ChangedLocation: { location: Schema.Any, replace: Schema.Boolean },
});

const Model = Schema.Struct({
  instance: Schema.String,
  ownLocation: Schema.Any,
  finderAt: Schema.NullOr(Schema.String),
  finderQuery: Schema.String,
  treeRequest: Schema.Any,
  toolbarMode: Schema.Literals(["wide", "narrow", "mobile"]),
  wideSidebar: Schema.Boolean,
  narrowSidebar: Schema.Boolean,
  generation: Schema.Number,
  arrival: Schema.Any,
  recentRepo: Schema.String,
  recentFiles: Schema.Array(Schema.String),
  results: Schema.Any,
  uiScope: Schema.String,
  ui: Schema.Any,
  authors: Schema.Any,
  walkKey: Schema.String,
  walk: Schema.Any,
  walkGen: Schema.Number,
});
type Model = typeof Model.Type;

/** An action callback's result, from a Promise. */
const RunAction = Command.make(
  "kumo/ArtifactsRunAction",
  { args: { run: Schema.Any } },
  ({ run }) =>
    Effect.tryPromise(() => (run as () => Promise<unknown>)()).pipe(
      Effect.match({
        onSuccess: (value) => ({ ok: true, value }) as const,
        onFailure: (error) =>
          ({
            ok: false,
            value: toError(
              (error as { error?: unknown }).error ?? (error as unknown),
            ),
          }) as const,
      }),
    ),
);

const emptyWalk: FolderWalkSnapshot = {
  paths: [],
  foldersRead: 0,
  complete: false,
  walking: false,
};

// =============================================================================
// Derived state: React's render-time computations
// =============================================================================

const namespacesOf = (config: Config): readonly string[] =>
  typeof config.namespace === "string"
    ? [config.namespace]
    : [...(config.namespace ?? [])];

function derive(model: Model, config: Config) {
  const controlled = config.location !== undefined;
  const current: ArtifactsLocation | null = controlled
    ? (config.location ?? null)
    : (model.ownLocation as ArtifactsLocation | null);
  const namespaceKey = JSON.stringify(config.namespace ?? null);
  const namespaces = namespacesOf(config);
  const several = namespaces.length > 1;
  const unavailable =
    config.namespace !== undefined &&
    (namespaces.length === 0 ||
      (current?.namespace !== undefined &&
        !namespaces.includes(current.namespace)));
  // With several, the place says which; a repo link without one is the first's.
  const active: string | null = several
    ? (current?.namespace ??
      (current && !isCreateLocation(current) ? (namespaces[0] ?? null) : null))
    : (namespaces[0] ?? current?.namespace ?? null);
  /** A link inside the current namespace keeps it, with several. */
  const withNamespace = (
    next: ArtifactsLocation | null,
  ): ArtifactsLocation | null =>
    (several || namespaces.length === 0) &&
    next &&
    next.namespace === undefined &&
    active
      ? { ...next, namespace: active }
      : next;
  const place = formatLocation(withNamespace(current));
  const finderOpen = model.finderAt !== null && model.finderAt === place;
  const creating = isCreateLocation(current);
  const requested =
    current && !isCreateLocation(current)
      ? resolveLocation(withNamespace(current) as ArtifactsRepoLocation)
      : null;
  // A saved Tokens or Compare link may outlive the loader behind it.
  const location =
    (requested?.tab === "tokens" && !config.tokens) ||
    (requested?.tab === "compare" && !config.compare)
      ? resolveLocation({ ...requested, tab: "files" })
      : requested;
  const repoNamespace = location?.namespace ?? active ?? "";
  const recentRepo = location
    ? JSON.stringify([repoNamespace, location.repo])
    : "";
  const recentRef = JSON.stringify([recentRepo, location?.ref]);
  const repoArgs = location
    ? { namespace: repoNamespace, repo: location.repo }
    : null;
  const scopeKey = recentRepo || namespaceKey;
  const ui: Record<string, unknown> =
    model.uiScope === scopeKey ? (model.ui ?? {}) : {};
  const sidebarOpen =
    model.toolbarMode === "narrow" ? model.narrowSidebar : model.wideSidebar;
  const results = (model.results ?? {}) as RequestResults;
  const directories = [
    ...new Set(
      Object.entries(ui)
        .filter(([key]) => key.startsWith("dirs:"))
        .flatMap(([, paths]) => paths as string[]),
    ),
  ];
  const sheetOpen = Object.entries(ui).some(
    ([key, value]) => key.startsWith("index:") && value === true,
  );
  const target0 = unavailable ? null : repoArgs;
  const revision =
    target0 && location ? { ...target0, ref: location.ref } : null;
  const revisionKey = revision ? JSON.stringify(revision) : null;
  const reader =
    revisionKey && config.tree
      ? folderReader(model.instance, revisionKey, model.generation, config.tree)
      : null;
  const files = location?.tab === "files";
  const specs = artifactsSpecs({
    loaders: config as ArtifactsProps,
    requested: target0,
    location,
    showIndex: finderOpen || sheetOpen || (files && sidebarOpen),
    showCommitDiff: Boolean(
      config.commitDiff && location?.tab === "commits" && location.commit,
    ),
    directories,
    results,
    reader,
  });
  // Repository lists: the list view's, and any a part opened.
  const repoOwners = [
    ...(location ? [] : ["list"]),
    ...Object.entries(ui)
      .filter(([key, value]) => key.startsWith("repos:") && value === true)
      .map(([key]) => key.slice("repos:".length)),
  ];
  const repoLists = repoOwners.map((owner) => {
    const query = (
      ((owner === "list" ? ui["repos.filter"] : ui[`reposQuery:${owner}`]) as
        | string
        | undefined) ?? ""
    ).trim();
    const settled = (ui[`reposSettled:${owner}`] as string | undefined) ?? "";
    return {
      owner,
      query,
      settled,
      list: repositoriesSpec(
        `repos:${owner}`,
        config.repos,
        namespaces,
        !!query,
      ),
      search: repositorySearchSpec(
        `reposSearch:${owner}`,
        config.repos,
        namespaces,
        query,
        settled,
      ),
    };
  });
  const repoResult =
    results.repo?.key === specs.repo.key ? results.repo : undefined;
  const refsResult =
    results.refs?.key === specs.refs.key ? results.refs : undefined;
  const treeResult =
    results.tree?.key === specs.tree.key ? results.tree : undefined;
  const fileResult =
    results.file?.key === specs.file.key ? results.file : undefined;
  const repoState = deriveRepoState(location, {
    repo: repoResult?.data as never,
    refs: refsResult?.data as never,
    entries: treeResult?.data as never,
    file: fileResult?.data as never,
    readme: specs.readme,
  });
  const pathsResult =
    results.paths?.key === specs.paths.key ? results.paths : undefined;
  // Search without an index walks folders in batches.
  const fallback = Boolean(
    pathsResult?.error && pathsResult.data === undefined,
  );
  const walking = Object.entries(ui).some(
    ([key, value]) => key.startsWith("walk:") && value === true,
  );
  const walkKey = revisionKey
    ? JSON.stringify([revisionKey, model.generation])
    : "";
  return {
    controlled,
    current,
    namespaces,
    namespaceKey,
    unavailable,
    active,
    withNamespace,
    place,
    finderOpen,
    creating,
    location,
    repoNamespace,
    recentRepo,
    recentRef,
    repoArgs,
    scopeKey,
    ui,
    sidebarOpen,
    results,
    specs,
    repoLists,
    repoState,
    reader,
    revisionKey,
    walkActive: Boolean(fallback && walking && reader && location),
    walkKey,
    walk:
      model.walkKey === walkKey
        ? (model.walk as FolderWalkSnapshot)
        : (reader?.peekWalk() ?? emptyWalk),
  };
}

type Derived = ReturnType<typeof derive>;

/** React's render-time `setState` calls, applied after each change. */
function normalize(model: Model, config: Config): Model {
  const d = derive(model, config);
  let next = model;
  if (next.finderAt !== null && !d.finderOpen)
    next = { ...next, finderAt: null, finderQuery: "" };
  if (d.repoState.isEmptyRepo && d.finderOpen)
    next = { ...next, finderAt: null, finderQuery: "" };
  if (
    next.treeRequest &&
    (next.finderAt === null || next.treeRequest.place !== d.place)
  )
    next = { ...next, treeRequest: null };
  // Each file opened goes to the front of the repository's recent files.
  const file = d.location?.file;
  if (
    d.recentRef !== next.recentRepo ||
    (file && next.recentFiles[0] !== file)
  ) {
    const kept = next.recentRepo === d.recentRef ? next.recentFiles : [];
    next = {
      ...next,
      recentRepo: d.recentRef,
      recentFiles: file
        ? [file, ...kept.filter((f) => f !== file)].slice(0, 5)
        : kept,
    };
  }
  if (next.uiScope !== d.scopeKey)
    next = { ...next, uiScope: d.scopeKey, ui: {} };
  return next;
}

const everySpec = (d: Derived): ReadonlyArray<RequestSpec> => [
  ...allSpecs(d.specs),
  ...d.repoLists.flatMap((lists) => [lists.list, lists.search]),
];

const specBySlot = (d: Derived, slot: string): RequestSpec | undefined =>
  everySpec(d).find((spec) => spec.slot === slot);

// =============================================================================
// The root component
// =============================================================================

/** The stateful Artifacts root. Use `Artifacts(h, props)`. */
export const ArtifactsRoot = Html.component({
  name: "Artifacts",
  props: Schema.Struct({ config: Schema.Any }),
  model: Model,
  message: Message,
  events: ArtifactsEvents,
  restore: false,
}).make({
  init: ($) =>
    normalize(
      {
        instance: Math.random().toString(36).slice(2),
        ownLocation: ($.props.config as Config).defaultLocation ?? null,
        finderAt: null,
        finderQuery: "",
        treeRequest: null,
        toolbarMode: "wide",
        wideSidebar: true,
        narrowSidebar: false,
        generation: 0,
        arrival: false,
        recentRepo: "",
        recentFiles: [],
        results: {},
        uiScope: "",
        ui: {},
        authors: {},
        walkKey: "",
        walk: emptyWalk,
        walkGen: 0,
      },
      $.props.config as Config,
    ),
  onPropsChange: () => Message.ChangedProps(),
  update: ($, message): any => {
    const config = $.props.config as Config;
    const model = $.model;
    const d = derive(model, config);
    const done = (next: Model) => $.set(normalize(next, config));
    const go = (
      from: Model,
      next: ArtifactsLocation | null,
      replace: boolean,
      focus: boolean,
    ) => {
      const base = d.finderOpen
        ? { ...from, finderAt: null, finderQuery: "" }
        : from;
      const to = d.withNamespace(next);
      if (formatLocation(to) === d.place) return done(base);
      const current = d.current;
      const enteringRepo =
        to &&
        !isCreateLocation(to) &&
        (!current ||
          isCreateLocation(current) ||
          current.repo !== to.repo ||
          d.withNamespace(current)?.namespace !== to.namespace);
      const arrival = !focus ? false : enteringRepo ? "repository" : true;
      return $.set(
        normalize(
          {
            ...base,
            arrival,
            ...(d.controlled ? {} : { ownLocation: to }),
          },
          config,
        ),
      ).emit(ArtifactsEvents.ChangedLocation({ location: to, replace }));
    };
    switch (message._tag) {
      case "Navigated":
        return go(
          model,
          message.to as ArtifactsLocation | null,
          message.replace,
          message.focus,
        );
      case "ChangedFinder":
        return done({
          ...model,
          finderAt: message.open ? d.place : null,
          finderQuery: message.open ? model.finderQuery : "",
        });
      case "ChangedFinderQuery":
        return done({ ...model, finderQuery: message.query });
      case "ChangedTreeRequest":
        return done({ ...model, treeRequest: message.request });
      case "RevealedInTree":
        return done({
          ...model,
          ...(model.toolbarMode === "narrow"
            ? { narrowSidebar: true }
            : { wideSidebar: true }),
          treeRequest: { path: message.path, place: d.place },
        });
      case "ChangedToolbarMode":
        return done({ ...model, toolbarMode: message.mode });
      case "ChangedSidebar":
        return done(
          model.toolbarMode === "narrow"
            ? { ...model, narrowSidebar: message.open }
            : { ...model, wideSidebar: message.open },
        );
      case "Refreshed":
        return done({ ...model, generation: model.generation + 1 });
      case "TickedRefresh":
        return typeof document !== "undefined" &&
          document.visibilityState !== "visible"
          ? $
          : done({ ...model, generation: model.generation + 1 });
      case "Loaded": {
        const spec = specBySlot(d, message.slot);
        // A result for a place the block left is stale.
        if (!spec || spec.key !== message.key) return $;
        return done({
          ...model,
          results: settleResult(
            d.results,
            message.slot,
            message.key,
            message.generation,
            message.ok
              ? { data: message.value }
              : { cause: message.value, mode: message.mode },
          ),
        });
      }
      case "RequestedLoad": {
        const spec = specBySlot(d, message.slot);
        if (!spec) return $;
        const mode =
          message.mode === "first" && d.results[message.slot]?.failed
            ? retryMode(spec, d.results)
            : message.mode;
        return done({
          ...model,
          results: requestLoad(d.results, spec, mode),
        });
      }
      case "ChangedUi":
        return done({
          ...model,
          uiScope: d.scopeKey,
          ui: { ...d.ui, ...(message.values as object) },
        });
      case "RanAction":
        return $.set(
          normalize(
            {
              ...model,
              uiScope: d.scopeKey,
              ui: { ...d.ui, [message.key]: { pending: true } },
            },
            config,
          ),
        ).run(
          Command.map(RunAction.make({ run: message.run }), (result) =>
            Message.SettledAction({
              key: message.key,
              ok: result.ok,
              value: result.value,
              then: message.then,
            }),
          ),
        );
      case "SettledAction": {
        const then = message.then as ActionThen | undefined;
        const ui = {
          ...d.ui,
          [message.key]: message.ok
            ? { value: message.value }
            : { error: message.value },
          ...(message.ok ? then?.set : undefined),
        };
        const next = {
          ...model,
          uiScope: d.scopeKey,
          ui,
          generation:
            message.ok && then?.refresh
              ? model.generation + 1
              : model.generation,
        };
        const to = message.ok ? then?.navigate?.(message.value) : undefined;
        if (to === undefined) return done(next);
        return go(next, to, false, true);
      }
      case "AnsweredAuthor":
        return done({
          ...model,
          authors: { ...model.authors, [message.email]: message.author },
        });
      case "Arrived":
        return done({ ...model, arrival: false });
      case "UpdatedWalk":
        return message.key !== d.walkKey
          ? $
          : done({ ...model, walkKey: message.key, walk: message.snapshot });
      case "KeptWalking":
        return done({ ...model, walkGen: model.walkGen + 1 });
      case "ChangedProps":
        return done(model);
    }
  },
  subscriptions: ($) => {
    const config = $.props.config as Config;
    const d = derive($.model, config);
    const loads = requestSubscriptions(
      everySpec(d),
      d.results,
      $.model.generation,
      (loaded) => Message.Loaded(loaded),
    );
    const reader = d.reader;
    const revision =
      d.repoArgs && d.location ? { ...d.repoArgs, ref: d.location.ref } : null;
    return [
      ...loads,
      // The search starts after typing stops; clearing it settles at once.
      ...d.repoLists
        .filter(({ query, settled }) => query !== settled)
        .map(({ owner, query }) =>
          Subscription.make(`settle:${owner}`, query, (text) =>
            (text
              ? Stream.tick(Duration.millis(100)).pipe(
                  Stream.drop(1),
                  Stream.take(1),
                )
              : Stream.make(undefined)
            ).pipe(
              Stream.map(() =>
                Message.ChangedUi({
                  values: { [`reposSettled:${owner}`]: text },
                }),
              ),
            ),
          ),
        ),
      config.refreshInterval
        ? Subscription.make("refresh", config.refreshInterval, (interval) =>
            Stream.tick(Duration.millis(interval)).pipe(
              Stream.drop(1),
              Stream.map(() => Message.TickedRefresh()),
            ),
          )
        : null,
      d.walkActive && reader && revision
        ? Subscription.make("walk", [d.walkKey, $.model.walkGen], ([walkKey]) =>
            Stream.callback<Message>((queue) =>
              Effect.acquireRelease(
                Effect.sync(() => {
                  const controller = new AbortController();
                  void reader.walk(revision, controller.signal, (next) => {
                    if (!controller.signal.aborted)
                      Queue.offerUnsafe(
                        queue,
                        Message.UpdatedWalk({
                          key: walkKey as string,
                          snapshot: next,
                        }),
                      );
                  });
                  return controller;
                }),
                (controller) => Effect.sync(() => controller.abort()),
              ),
            ),
          )
        : null,
    ].filter((s) => s !== null);
  },
  view: (h, model) => {
    const config = h.props.config as Config;
    const view = buildView(h, model, config);
    const layout = h.div
      .attr("data-artifacts-root", "")
      .attr(
        "data-view",
        view.location ? "repo" : view.creating ? "create" : "list",
      )
      .attrs(view.location?.tab ? { "data-tab": view.location.tab } : {})
      .class(
        cn(
          "@container/artifacts flex w-full min-w-0 flex-col text-sm text-kumo-default",
          !config.repository && view.hasFileSidebar && "h-full",
          config.className,
        ),
      )
      .children(
        view.location
          ? (config.repository ?? ArtifactsRepoBrowser)(h, view)
          : ArtifactsRepoList(h, view),
      );
    const denied = isAccessDenied(view.queries.repo?.error);
    return view.unavailable || denied ? ArtifactsUnavailable(h, view) : layout;
  },
});

/** The parts' view of the root: React's `useArtifacts()` value. */
function buildView(
  h: Html.H<Message>,
  model: Model,
  config: Config,
): ArtifactsView<Message> {
  const d = derive(model, config);
  const generation = model.generation;
  const { results, specs } = d;
  const labels = { ...ARTIFACTS_DEFAULT_LABELS, ...config.labels };
  const load = (slot: string, mode: LoadMode) =>
    Message.RequestedLoad({ slot, mode });
  const resource = <T>(spec: RequestSpec) =>
    resourceOf<T, Message>(spec, results, generation, load(spec.slot, "first"));
  const list = <T>(spec: RequestSpec) =>
    listOf<T, Message>(spec, results, generation, {
      refetch: load(spec.slot, "first"),
      loadMore: load(spec.slot, "more"),
      retry: load(spec.slot, "first"),
    });
  const queries = {
    repo: resource<any>(specs.repo),
    refs: resource<any>(specs.refs),
    commits: list<any>(specs.commits),
    commit: resource<any>(specs.commit),
    commitDiff: resource<any>(specs.commitDiff),
    compare: resource<any>(specs.compare),
    paths: resource<readonly string[]>(specs.paths),
    tree: resource<any>(specs.tree),
    file: resource<any>(specs.file),
    tokens: resource<any>(specs.tokens),
  };
  const repoList = (spec: RequestSpec) => list<ArtifactsRepo>(spec);
  const index = fileIndex(queries.paths?.data);
  const loadedFile = queries.file?.data;
  const ui = <T>(key: string, initial: T): T =>
    key in d.ui ? (d.ui[key] as T) : initial;
  const authors = config.authors ?? {};
  const navigate: ArtifactsView<Message>["navigate"] = (next, options) =>
    Message.Navigated({
      to: next,
      replace: options?.replace ?? false,
      focus: options?.focus !== false,
    });
  return {
    props: config as ArtifactsProps,
    labels,
    queries,
    fileSize: loadedFile ? fileByteSize(loadedFile) : 0,
    canClone: Boolean(
      config.onCreateToken && httpsRemote(queries.repo?.data?.remote),
    ),
    index,
    generation,
    hasCommitDiff: Boolean(config.commitDiff),
    hasCompare: Boolean(config.compare),
    renderDiff: config.renderDiff,
    renderFileIcon: config.renderFileIcon,
    previews: config.previews ?? builtinPreviews,
    unavailable: d.unavailable,
    current: d.current,
    place: d.place,
    scopeKey: d.scopeKey,
    location: d.location,
    namespaces: d.namespaces,
    namespace: d.location ? d.repoNamespace || null : d.active,
    target: d.repoArgs,
    creating: d.creating,
    createLocation: d.creating ? (d.current as ArtifactsCreateLocation) : null,
    finderOpen: d.finderOpen,
    finderQuery: d.finderOpen ? model.finderQuery : "",
    sidebarId: h.id("sidebar"),
    treeRequest: model.treeRequest,
    toolbarMode: model.toolbarMode as ToolbarMode,
    sidebarOpen: d.sidebarOpen,
    hasFileSidebar: Boolean(
      d.location?.tab === "files" &&
      (d.location.file || !d.repoState.isEmptyRepo),
    ),
    recentFiles: model.recentFiles,
    repoState: d.repoState,
    arrival: model.arrival,
    walk: d.walk,
    navigate,
    hrefFor: (next) => config.getHref?.(d.withNamespace(next)),
    withNamespace: d.withNamespace,
    setCreating: (mode) => navigate(mode ? { view: "create", mode } : null),
    setFinderOpen: (open) => Message.ChangedFinder({ open }),
    setFinderQuery: (query) => Message.ChangedFinderQuery({ query }),
    setTreeRequest: (request) => Message.ChangedTreeRequest({ request }),
    revealInTree: (path) => Message.RevealedInTree({ path }),
    setToolbarMode: (mode) => Message.ChangedToolbarMode({ mode }),
    setSidebarOpen: (open) => Message.ChangedSidebar({ open }),
    refresh: Message.Refreshed(),
    load,
    directory: (path) =>
      directoryOf(path, {
        index,
        location: d.location,
        queries,
        results,
        revisionKey: d.revisionKey,
        refetch: load(`dir:${path}`, "first"),
      }),
    repositories: (owner) => {
      const lists = d.repoLists.find((entry) => entry.owner === owner);
      if (!lists) return { list: undefined, search: undefined, held: null };
      const list = repoList(lists.list);
      const search = repoList(lists.search);
      // The last result shown: an older search, or the full list.
      const stored = results[lists.search.slot];
      const older =
        stored && stored.key !== lists.search.key && stored.data !== undefined
          ? {
              source: {
                ...(search ?? list)!,
                data: stored.data,
                error: undefined,
                isFetching: false,
              } as never,
              query: String(JSON.parse(stored.key ?? "{}").query ?? ""),
            }
          : null;
      return {
        list,
        search,
        held: older ?? (list?.data ? { source: list, query: "" } : null),
      };
    },
    showDirectories: (owner, paths) =>
      Message.ChangedUi({ values: { [`dirs:${owner}`]: paths } }),
    keepWalking: Message.KeptWalking(),
    ui,
    setUi: (key, value) => Message.ChangedUi({ values: { [key]: value } }),
    setUis: (values) => Message.ChangedUi({ values }),
    runAction: (key, run, then) => Message.RanAction({ key, run, then }),
    author: (person) =>
      shownAuthor(
        authors,
        model.authors as Record<string, ArtifactsAuthor | null>,
        person,
      ),
    authorMount: (person) =>
      LoadAuthor({
        email: person.email,
        name: person.name,
        loader: authors.loadAuthors,
      }).pipe(
        Mount.map(({ email, author }) =>
          Message.AnsweredAuthor({ email: email.trim().toLowerCase(), author }),
        ),
      ),
    arrivalMount: (ready) =>
      FocusArrival({ ready, arrival: model.arrival !== false }).pipe(
        Mount.map(() => Message.Arrived()),
      ),
  };
}

export { isSizeLimitError };

const defined = <T extends object>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;

/** Browse repositories with a set of async loaders. Supply action callbacks to enable writes. */
export const Artifacts = <M>(h: Html.H<M>, props: ArtifactsBlockProps<M>) =>
  ArtifactsRoot(h, {
    key: props.key ?? "artifacts",
    props: { config: defined(props) },
    onEmit: {
      ChangedLocation: ({ location, replace }) =>
        props.onLocationChange?.(location, { replace }),
    },
  });

export type * from "./artifacts-types.ts";
export { formatLocation, parseLocation } from "./artifacts-utils.ts";
