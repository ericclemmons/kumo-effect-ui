/**
 * Port of @cloudflare/kumo's artifacts-context.tsx.
 *
 * React keeps the block's state in `useArtifactsState` and hands it to the
 * parts through context. Here the root component (`artifacts.ts`) owns it
 * in its Model, and builds an `ArtifactsView<M>` each render: the same
 * fields, with callbacks turned into the root's messages. Parts are view
 * functions that take it as their first argument after `h`.
 *
 * Small per-part state that React keeps in `useState` lives in the root's
 * `ui` record (`view.ui(key, initial)` / `view.setUi(key, value)`). It's
 * scoped like React's `key={scopeKey}` remount: a new repository or ref
 * starts from the initial values.
 */
import { Effect, Schema, Stream } from "effect";
import { Mount, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import {
  Button,
  LinkButton,
  type ButtonProps,
} from "../../components/button/button.ts";
import { cn } from "../../utils/cn.ts";
import {
  fileIndex,
  type ArtifactsRepoState,
  type LoadMode,
  type RequestResults,
} from "./artifacts-data.ts";
import type { ArtifactsLabels } from "./artifacts-labels.ts";
import type {
  ArtifactsLoadedList,
  ArtifactsResource,
} from "./artifacts-resource.ts";
import type {
  ArtifactsAuthor,
  ArtifactsAuthorsArgs,
  ArtifactsCommit,
  ArtifactsCommitDetail,
  ArtifactsCommitDiff,
  ArtifactsCreateLocation,
  ArtifactsCompareDiff,
  ArtifactsError,
  ArtifactsFile,
  ArtifactsLoader,
  ArtifactsLocation,
  ArtifactsPerson,
  ArtifactsPreview,
  ArtifactsProps,
  ArtifactsRefs,
  ArtifactsRepo,
  ArtifactsRepoTarget,
  ArtifactsToken,
  ArtifactsTreeEntry,
} from "./artifacts-types.ts";
import {
  formatLocation,
  type ArtifactsResolvedLocation,
} from "./artifacts-utils.ts";
import type { FileTreeIndex } from "./file-tree-model.ts";

export type ToolbarMode = "wide" | "narrow" | "mobile";

export interface NavigateOptions {
  readonly replace?: boolean | undefined;
  readonly focus?: boolean | undefined;
}

/** The root's resources, as the parts read them. */
export interface ArtifactsQueries<M> {
  readonly repo?: ArtifactsResource<ArtifactsRepo, M> | undefined;
  readonly refs?: ArtifactsResource<ArtifactsRefs, M> | undefined;
  readonly commits?: ArtifactsLoadedList<ArtifactsCommit, M> | undefined;
  readonly commit?: ArtifactsResource<ArtifactsCommitDetail, M> | undefined;
  readonly commitDiff?: ArtifactsResource<ArtifactsCommitDiff, M> | undefined;
  readonly compare?: ArtifactsResource<ArtifactsCompareDiff, M> | undefined;
  readonly paths?: ArtifactsResource<readonly string[], M> | undefined;
  readonly tree?:
    | ArtifactsResource<readonly ArtifactsTreeEntry[], M>
    | undefined;
  readonly file?: ArtifactsResource<ArtifactsFile, M> | undefined;
  readonly tokens?:
    | (ArtifactsResource<readonly ArtifactsToken[], M> & {
        readonly revoking?: string | null | undefined;
      })
    | undefined;
}

/** A folder walk's progress, for search without a `paths` index. */
export interface FolderWalkSnapshot {
  readonly paths: readonly string[];
  readonly foldersRead: number;
  readonly complete: boolean;
  readonly walking: boolean;
  readonly error?: ArtifactsError | undefined;
}

/**
 * The block's state, for parts: React's `useArtifacts()` value. Callbacks
 * are the root's messages.
 */
export interface ArtifactsView<M> {
  readonly props: ArtifactsProps;
  readonly labels: ArtifactsLabels;
  readonly queries: ArtifactsQueries<M>;
  /** The open file's size in bytes. */
  readonly fileSize: number;
  readonly canClone: boolean;
  /** Every file path at this revision, once `paths` loaded. */
  readonly index: FileTreeIndex | undefined;
  readonly generation: number;
  readonly hasCommitDiff: boolean;
  readonly hasCompare: boolean;
  readonly renderDiff: ArtifactsProps["renderDiff"];
  readonly renderFileIcon: ArtifactsProps["renderFileIcon"];
  /** The file previews: the built-ins unless replaced. */
  readonly previews: readonly ArtifactsPreview[];
  readonly unavailable: boolean;
  readonly current: ArtifactsLocation | null;
  readonly place: string;
  readonly scopeKey: string;
  readonly location: ArtifactsResolvedLocation | null;
  readonly namespaces: readonly string[];
  readonly namespace: string | null;
  readonly target: ArtifactsRepoTarget | null;
  readonly creating: boolean;
  readonly createLocation: ArtifactsCreateLocation | null;
  readonly finderOpen: boolean;
  readonly finderQuery: string;
  readonly sidebarId: string;
  readonly treeRequest: {
    readonly path: string;
    readonly place: string;
  } | null;
  readonly toolbarMode: ToolbarMode;
  readonly sidebarOpen: boolean;
  readonly hasFileSidebar: boolean;
  readonly recentFiles: readonly string[];
  readonly repoState: ArtifactsRepoState;
  /** A move into the block is waiting to focus its view. */
  readonly arrival: false | true | "repository";
  /** Search without an index: the folder walk so far. */
  readonly walk: FolderWalkSnapshot;

  readonly navigate: (
    next: ArtifactsLocation | null,
    options?: NavigateOptions,
  ) => M;
  readonly hrefFor: (next: ArtifactsLocation | null) => string | undefined;
  readonly withNamespace: (
    next: ArtifactsLocation | null,
  ) => ArtifactsLocation | null;
  readonly setCreating: (mode: "import" | "empty" | null) => M;
  readonly setFinderOpen: (open: boolean) => M;
  readonly setFinderQuery: (query: string) => M;
  readonly setTreeRequest: (
    request: { readonly path: string; readonly place: string } | null,
  ) => M;
  readonly revealInTree: (path: string) => M;
  readonly setToolbarMode: (mode: ToolbarMode) => M;
  readonly setSidebarOpen: (open: boolean) => M;
  readonly refresh: M;
  /** Loads a root resource again, such as Load more or Try again. */
  readonly load: (slot: string, mode: LoadMode) => M;
  /** A folder's entries: from the index, the current folder or a read. */
  readonly directory: (
    path: string,
  ) => ArtifactsResource<readonly ArtifactsTreeEntry[], M> | undefined;
  /**
   * A repository list and its search, for `owner` (`"list"` on the list
   * view; others load once `ui("repos:<owner>")` is `true`, as the switcher
   * does on its first open). The query is `ui("repos.filter")` for `list`
   * and `ui("reposQuery:<owner>")` otherwise; the search starts 100 ms
   * after typing stops. `held` is the last result shown, for a search
   * still loading.
   */
  readonly repositories: (owner: string) => {
    readonly list: ArtifactsLoadedList<ArtifactsRepo, M> | undefined;
    readonly search: ArtifactsLoadedList<ArtifactsRepo, M> | undefined;
    readonly held: {
      readonly source: ArtifactsLoadedList<ArtifactsRepo, M>;
      readonly query: string;
    } | null;
  };
  /** Folders a part shows (an expanded tree, the phone sheet). */
  readonly showDirectories: (owner: string, paths: readonly string[]) => M;
  /** Walks another batch of folders, or retries a failed one. */
  readonly keepWalking: M;
  readonly ui: <T>(key: string, initial: T) => T;
  readonly setUi: (key: string, value: unknown) => M;
  /** Several `ui` writes in one message. */
  readonly setUis: (values: Readonly<Record<string, unknown>>) => M;
  /**
   * Runs an action callback (`onCreateRepo`, `onRevokeToken`…) and stores
   * its outcome in `ui(key)`: `{ pending }`, then `{ value }` or `{ error }`.
   * `then` patches more `ui` keys on success.
   */
  readonly runAction: (
    key: string,
    run: () => Promise<unknown>,
    then?: ActionThen,
  ) => M;
  /** How the block shows a commit's author. */
  readonly author: (person: ArtifactsPerson) => ArtifactsShownAuthor;
  /** Sent when an author's lookup answers. */
  readonly authorMount: (person: ArtifactsPerson) => View.Mount<M>;
  /** Focuses a view once it's `ready` after a move into the block. */
  readonly arrivalMount: (ready: boolean) => View.Mount<M>;
}

/** What to do after a successful action. */
export interface ActionThen {
  /** `ui` keys to set. */
  readonly set?: Readonly<Record<string, unknown>> | undefined;
  /** Where to go, from the action's result. */
  readonly navigate?:
    | ((value: unknown) => ArtifactsLocation | null | undefined)
    | undefined;
  readonly refresh?: boolean | undefined;
}

/** An action's state in `ui`. */
export type ActionState =
  | { readonly pending: true }
  | { readonly value: unknown }
  | { readonly error: ArtifactsError }
  | undefined;

// =============================================================================
// Authors
// =============================================================================

/** An author as the block shows them, every field filled in. */
export interface ArtifactsShownAuthor {
  readonly name: string;
  readonly avatarUrl?: string | undefined;
  readonly agent: boolean;
  readonly href?: string | undefined;
}

/**
 * Where avatars and agent flags come from. React reads it from the
 * `AuthorDirectory` context; here it's the root's `authors` prop.
 */
export interface ArtifactsAuthorDirectory {
  readonly getAuthor?:
    | ((person: ArtifactsPerson) => ArtifactsAuthor | undefined)
    | undefined;
  readonly loadAuthors?:
    | ArtifactsLoader<
        Record<string, ArtifactsAuthor | undefined>,
        ArtifactsAuthorsArgs
      >
    | undefined;
}

/** `dependabot[bot]`-style names and emails, the git convention for bots. */
const looksLikeBot = (person: ArtifactsPerson) =>
  /\[bot\]/i.test(person.name) || /\[bot\]@/i.test(person.email);

export const emailKey = (email: string) => email.trim().toLowerCase();

/** Whether the block asks `loadAuthors` about `person`. */
export const asksAuthor = (
  props: ArtifactsAuthorDirectory,
  person: ArtifactsPerson,
) => {
  const own = props.getAuthor?.(person);
  return Boolean(props.loadAuthors) && !own?.avatarUrl && !own?.agent;
};

/**
 * How the block shows `person`: `getAuthor` first, then what `loadAuthors`
 * answered, then the git name and the `[bot]` check.
 */
export function shownAuthor(
  props: ArtifactsAuthorDirectory,
  answers: Readonly<Record<string, ArtifactsAuthor | null>>,
  person: ArtifactsPerson,
): ArtifactsShownAuthor {
  const own = props.getAuthor?.(person);
  const loaded = asksAuthor(props, person)
    ? answers[emailKey(person.email)]
    : undefined;
  return {
    name: own?.name ?? loaded?.name ?? person.name,
    avatarUrl: own?.avatarUrl ?? loaded?.avatarUrl,
    agent: own?.agent ?? loaded?.agent ?? looksLikeBot(person),
    href: own?.href ?? loaded?.href,
  };
}

// People asked for in the same task go out in one `loadAuthors` call, and
// each answer is shared by every row that shows the person.
const authorBatches = new WeakMap<
  object,
  {
    queued: Map<string, ArtifactsPerson>;
    waiting: Map<string, Array<(author: ArtifactsAuthor | null) => void>>;
    scheduled: boolean;
  }
>();

const askAuthor = (
  loader: NonNullable<ArtifactsAuthorDirectory["loadAuthors"]>,
  person: ArtifactsPerson,
) =>
  new Promise<ArtifactsAuthor | null>((resolve) => {
    let batch = authorBatches.get(loader);
    if (!batch) {
      batch = { queued: new Map(), waiting: new Map(), scheduled: false };
      authorBatches.set(loader, batch);
    }
    const key = emailKey(person.email);
    batch.queued.set(key, person);
    batch.waiting.set(key, [...(batch.waiting.get(key) ?? []), resolve]);
    if (batch.scheduled) return;
    batch.scheduled = true;
    const current = batch;
    setTimeout(() => {
      current.scheduled = false;
      const people = [...current.queued.values()];
      const waiting = new Map(current.waiting);
      current.queued.clear();
      current.waiting.clear();
      const settle = (found: Record<string, ArtifactsAuthor | undefined>) => {
        for (const person of people) {
          const key = emailKey(person.email);
          const answer = found[person.email] ?? found[key] ?? null;
          for (const done of waiting.get(key) ?? []) done(answer);
        }
      };
      loader({ people }, { signal: new AbortController().signal }).then(
        (found: Record<string, ArtifactsAuthor | undefined> | undefined) =>
          settle(found ?? {}),
        // Avatars are decoration: a failed lookup keeps the initials.
        () => settle({}),
      );
    }, 0);
  });

/** Asks `loadAuthors` about one person, once the row is on screen. */
export const LoadAuthor = Mount.make(
  "kumo/ArtifactsLoadAuthor",
  {
    args: {
      email: Schema.String,
      name: Schema.String,
      loader: Schema.Any,
    },
  },
  (_node: Element, { email, name, loader }) =>
    Effect.promise(() =>
      askAuthor(
        loader as NonNullable<ArtifactsAuthorDirectory["loadAuthors"]>,
        {
          email,
          name,
        },
      ),
    ).pipe(Effect.map((author) => ({ email, author }))),
);

// =============================================================================
// Arrival focus
// =============================================================================

/**
 * Moves focus into a view once it is ready, when the user got there through
 * the block. Focus goes to `[data-artifacts-focus]` inside it, else its
 * first row, else the element. Reports when it moved focus.
 */
export const FocusArrival = Mount.makeStream(
  "kumo/ArtifactsFocusArrival",
  { args: { ready: Schema.Boolean, arrival: Schema.Boolean } },
  (node: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.filter(({ ready, arrival }) => ready && arrival),
      Stream.map(() => {
        const target =
          node.querySelector<HTMLElement>("[data-artifacts-focus]") ??
          node.querySelector<HTMLElement>("[data-artifacts-row]") ??
          node;
        target.focus({ preventScroll: true });
        target.scrollIntoView?.({ block: "nearest" });
        return true;
      }),
    ),
);

/** Spread on a view's element: React's `useArrivalFocus` attributes. */
export const arrivalAttrs = (id: string) =>
  ({ "data-artifacts-view": id, tabindex: "-1" }) as const;

// =============================================================================
// Link
// =============================================================================

const definedAttrs = (
  attrs: Readonly<Record<string, string | undefined>>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(attrs).filter(([, value]) => value !== undefined),
  ) as Record<string, string>;

/** The payload a click handler sees. */
type Click = Html.PointerPayload;

/** True when a click should be left to the browser (new tab, new window, download). */
export function isModifiedClick(event: Click) {
  return (
    event.button !== 0 || event.meta || event.ctrl || event.shift || event.alt
  );
}

export interface ArtifactsLinkProps<M> {
  /** Where the link goes: a location, or `null` for the repository list. */
  readonly to: ArtifactsLocation | null;
  /** Replace the history entry instead of adding one. */
  readonly replace?: boolean | undefined;
  /** Move focus into the view it opens. Default `true`; a file tree keeps focus with `false`. */
  readonly focus?: boolean | undefined;
  /** Render a Kumo action while retaining the same routing behavior. */
  readonly button?:
    | Pick<ButtonProps<M>, "variant" | "size" | "icon">
    | undefined;
  readonly className?: string | undefined;
  readonly download?: string | undefined;
  readonly target?: string | undefined;
  /** Other attributes, such as `aria-label` or `data-artifacts-row`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
  /** A message sent before navigating. */
  readonly onClick?: M | undefined;
  readonly children?: View.Input<M, any> | undefined;
}

/**
 * A link to a place in the block. With `getHref` on the root it renders a
 * real link; otherwise a button. A plain click navigates; a modified click
 * (new tab) is left to the browser.
 */
export function ArtifactsLink<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    to,
    replace,
    focus,
    button,
    className,
    attrs = {},
    onClick,
    children,
    ...rest
  }: ArtifactsLinkProps<M>,
) {
  const root = view.props;
  const href = view.hrefFor(to);
  const current = view.place === formatLocation(view.withNamespace(to));
  // A controlled root with no `onLocationChange` leaves links to the router.
  const routerOwnsClicks =
    href !== undefined &&
    root.location !== undefined &&
    root.onLocationChange === undefined;
  const go = view.navigate(to, { replace, focus });

  const handleClick = (event: Click): M | undefined => {
    if (
      href !== undefined &&
      (isModifiedClick(event) ||
        rest.download !== undefined ||
        (rest.target && rest.target !== "_self"))
    )
      return undefined;
    if (routerOwnsClicks && !current) return undefined;
    return onClick ?? go;
  };
  const clickMessages = (event: Click) => {
    const message = handleClick(event);
    // React calls `onClick` and then navigates.
    return message === onClick && onClick !== undefined ? onClick : message;
  };

  const common = definedAttrs({
    "data-current": current ? "" : undefined,
    "aria-current": current ? "page" : undefined,
    ...attrs,
  });
  if (button) {
    const built =
      href === undefined
        ? Button(h, {
            ...button,
            type: "button",
            className: cn(className),
            attrs: common,
            children,
          } as ButtonProps<M>)
        : LinkButton(h, {
            ...button,
            className: cn(className),
            href,
            download: rest.download,
            target: rest.target,
            attrs: common,
            children,
          } as never);
    return (built as typeof h.a).on("click", clickMessages, {
      preventDefault: true,
    });
  }
  if (href === undefined) {
    return h.button
      .attrs(common)
      .attr("type", "button")
      .class(cn("cursor-pointer text-left", className))
      .on("click", clickMessages, { preventDefault: true })
      .children(children ?? null);
  }
  return h.a
    .attrs(
      definedAttrs({
        ...common,
        download: rest.download,
        target: rest.target,
      }),
    )
    .class(className ?? "")
    .attr("href", href)
    .on("click", clickMessages, { preventDefault: true })
    .children(children ?? null);
}

// =============================================================================
// Directory model
// =============================================================================

/** React's `useDirectory`: a folder from the index, the open folder or a read. */
export function directoryOf<M>(
  path: string,
  {
    index,
    location,
    queries,
    results,
    revisionKey,
    refetch,
  }: {
    readonly index: FileTreeIndex | undefined;
    readonly location: ArtifactsResolvedLocation | null;
    readonly queries: ArtifactsQueries<M>;
    readonly results: RequestResults;
    readonly revisionKey: string | null;
    readonly refetch: M;
  },
): ArtifactsResource<readonly ArtifactsTreeEntry[], M> | undefined {
  const current = !location?.file && path === location?.path;
  const waiting = !index && !queries.paths?.error;
  if (index) return { data: index.get(path) ?? [] };
  if (waiting) return undefined;
  if (current && (queries.tree?.data || queries.tree?.error))
    return queries.tree;
  const stored = results[`dir:${path}`];
  const key = revisionKey
    ? JSON.stringify({ ...JSON.parse(revisionKey), path })
    : null;
  if (stored && stored.key === key) {
    if (stored.data !== undefined || stored.error)
      return {
        data: stored.data as readonly ArtifactsTreeEntry[] | undefined,
        ...(stored.error && { error: stored.error }),
        isLoading: false,
        isFetching: Boolean(stored.fetching),
        refetch,
      };
  }
  // Reuse what any part already read for this revision.
  for (const result of Object.values(results)) {
    if (result.key === key && result.data !== undefined)
      return { data: result.data as readonly ArtifactsTreeEntry[] };
  }
  return current
    ? queries.tree
    : { isLoading: true, isFetching: true, refetch };
}

export { fileIndex };
