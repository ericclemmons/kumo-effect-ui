/**
 * Port of @cloudflare/kumo's artifacts-data.ts.
 *
 * React keeps one `useRequest` per resource. Here the root's Model holds
 * every result in `results`, keyed by slot, and `requestSpecs` lists what
 * the current place needs. Each spec that wants a load becomes a
 * Subscription keyed by its arguments, mode and generation: moving away
 * closes it, which aborts the loader's `signal`, as React's cleanup does.
 */
import { Effect, Stream } from "effect";
import { Subscription } from "effect/ui";
import { indexFileTree, type FileTreeIndex } from "./file-tree-model.ts";
import type {
  ArtifactsLoadedList,
  ArtifactsResource,
} from "./artifacts-resource.ts";
import type { FolderWalkSnapshot } from "./artifacts-context.ts";
import type {
  ArtifactsError,
  ArtifactsFile,
  ArtifactsLoaders,
  ArtifactsRefArgs,
  ArtifactsPage,
  ArtifactsProps,
  ArtifactsRefs,
  ArtifactsRepo,
  ArtifactsRepoTarget,
  ArtifactsToken,
  ArtifactsTreeEntry,
} from "./artifacts-types.ts";
import {
  findReadme,
  isAccessDenied,
  isQuotaErrorCode,
  joinPath,
  type ArtifactsResolvedLocation,
} from "./artifacts-utils.ts";

/** A path from the repository root, without the leading `/` some APIs add. */
export const repoPath = (path: string) => path.replace(/^\//, "");

// =============================================================================
// Derived repository state
// =============================================================================

/** An unknown default branch stays unlabeled until confirmed. */
export function resolveDefaultBranch(
  refs?: ArtifactsRefs | null,
  repo?: Pick<ArtifactsRepo, "default_branch"> | null,
): string {
  return refs ? (refs.defaultBranch ?? "") : (repo?.default_branch ?? "");
}

/** The ref on screen by name; `""` or `undefined` means the default branch. */
export function resolveCurrentRef(
  ref: string | undefined,
  refs?: ArtifactsRefs | null,
  repo?: Pick<ArtifactsRepo, "default_branch"> | null,
): string {
  return ref || resolveDefaultBranch(refs, repo);
}

/** Derive display state from loaded values without depending on the request lifecycle. */
export function deriveRepoState(
  location: ArtifactsResolvedLocation | null,
  {
    refs,
    repo,
    readme,
    file,
  }: {
    refs?: ArtifactsRefs | undefined;
    repo?: ArtifactsRepo | undefined;
    readme?: ArtifactsTreeEntry | undefined;
    file?: ArtifactsFile | undefined;
    entries?: readonly ArtifactsTreeEntry[] | undefined;
  },
) {
  return {
    defaultBranch: resolveDefaultBranch(refs, repo),
    currentRef: resolveCurrentRef(location?.ref, refs, repo),
    isEmptyRepo: Boolean(
      location &&
      !location.ref &&
      !location.path &&
      !location.file &&
      refs?.defaultBranch === null,
    ),
    readme,
    readmePath:
      location && readme ? joinPath(location.path, readme.name) : undefined,
    openFile:
      location?.file && file && repoPath(file.path) === location.file
        ? file
        : undefined,
  };
}

export type ArtifactsRepoState = ReturnType<typeof deriveRepoState>;

export function toError(cause: unknown): ArtifactsError {
  if (
    cause &&
    typeof cause === "object" &&
    "message" in cause &&
    typeof cause.message === "string"
  ) {
    const name =
      "name" in cause && typeof cause.name === "string"
        ? cause.name
        : undefined;
    const status =
      "status" in cause && typeof cause.status === "number"
        ? cause.status
        : undefined;
    const rawCode = "code" in cause ? cause.code : undefined;
    const isQuota = isQuotaErrorCode(rawCode);
    const code =
      name === "ArtifactsRefNotFoundError"
        ? "REF_NOT_FOUND"
        : name === "ArtifactsIsDirectoryError"
          ? "IS_DIRECTORY"
          : name === "ArtifactsNotFoundError"
            ? "NOT_FOUND"
            : status === 403 && !isQuota
              ? "FORBIDDEN"
              : typeof rawCode === "string" || typeof rawCode === "number"
                ? rawCode
                : undefined;
    const message = isQuota ? cause.message.trim() : cause.message;
    const error: ArtifactsError =
      code !== undefined ? { message, code } : { message };
    return status === 413 || (isQuota && status !== undefined)
      ? { ...error, status }
      : error;
  }
  return { message: String(cause) };
}

/** `before`, then the items of `after` not already in it. */
function mergeItems<T>(
  before: readonly T[],
  after: readonly T[],
  getKey: (item: T) => string,
) {
  const seen = new Set(before.map(getKey));
  const merged = [...before];
  for (const item of after) {
    const key = getKey(item);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

// =============================================================================
// Folder reads
// =============================================================================

type Entries = readonly ArtifactsTreeEntry[];

// Walk folders in bounded batches when the full path index is unavailable.
// Matches appear as each wave completes; users can continue past each batch.
const SEARCH_BATCH_FOLDERS = 64;
const SEARCH_CONCURRENCY = 4;

/** Reuse successful reads across navigation, the sheet and search for this revision. */
export function createFolderReader(
  load: NonNullable<ArtifactsLoaders["tree"]>,
) {
  const cache = new Map<string, Entries>();
  // A search can reach a directory that's already opening in the sidebar.
  // Cancel the underlying request only when its last reader leaves.
  const pending = new Map<
    string,
    {
      controller: AbortController;
      readers: number;
      promise: Promise<Entries>;
    }
  >();
  const read: typeof load = async (args, { signal }) => {
    signal.throwIfAborted();
    const { path } = args;
    const known = cache.get(path);
    if (known) return known;
    let request = pending.get(path);
    if (!request) {
      const controller = new AbortController();
      const promise = load(args, { signal: controller.signal })
        .then((entries) => {
          if (!controller.signal.aborted) cache.set(path, entries);
          return entries;
        })
        .finally(() => {
          if (pending.get(path)?.controller === controller)
            pending.delete(path);
        });
      request = { controller, readers: 0, promise };
      pending.set(path, request);
    }
    request.readers++;
    const release = () => {
      if (--request.readers === 0 && pending.get(path) === request) {
        pending.delete(path);
        request.controller.abort();
      }
    };
    signal.addEventListener("abort", release, { once: true });
    try {
      return await request.promise;
    } finally {
      signal.removeEventListener("abort", release);
    }
  };

  const discoveredFiles: string[] = [];
  const seenFiles = new Set<string>();
  const queue: string[] = [""];
  const queued = new Set<string>([""]);
  const readFolders = new Set<string>();
  const failedFolders: string[] = [];
  let lastError: ArtifactsError | undefined;

  function processEntries(folderPath: string, entries: Entries) {
    if (readFolders.has(folderPath)) return;
    readFolders.add(folderPath);
    for (const { name, type } of entries) {
      if (
        !name ||
        name === "." ||
        name === ".." ||
        name.includes("/") ||
        type === "gitlink"
      )
        continue;
      const path = joinPath(folderPath, name);
      if (type !== "tree") {
        if (!seenFiles.has(path)) {
          seenFiles.add(path);
          discoveredFiles.push(path);
        }
      } else if (!queued.has(path)) {
        queued.add(path);
        queue.push(path);
      }
    }
  }

  function absorbCached() {
    let progress = true;
    while (progress) {
      progress = false;
      let i = 0;
      while (i < queue.length) {
        const folderPath = queue[i]!;
        if (readFolders.has(folderPath)) {
          queue.splice(i, 1);
          progress = true;
        } else {
          const cached = cache.get(folderPath);
          if (cached) {
            queue.splice(i, 1);
            processEntries(folderPath, cached);
            progress = true;
          } else {
            i++;
          }
        }
      }
    }
    for (const [folderPath, entries] of cache) {
      if (!readFolders.has(folderPath)) {
        queued.add(folderPath);
        processEntries(folderPath, entries);
      }
    }
  }

  const snapshot = (walking: boolean): FolderWalkSnapshot => ({
    paths: [...discoveredFiles],
    foldersRead: readFolders.size,
    complete: queue.length === 0 && failedFolders.length === 0,
    walking,
    ...(lastError && { error: lastError }),
  });

  function peekWalk(): FolderWalkSnapshot {
    absorbCached();
    return snapshot(false);
  }

  async function walk(
    revision: ArtifactsRefArgs,
    signal: AbortSignal,
    onUpdate: (state: FolderWalkSnapshot) => void,
    batchLimit = SEARCH_BATCH_FOLDERS,
  ) {
    absorbCached();
    if (failedFolders.length > 0) {
      queue.unshift(...failedFolders.splice(0));
      lastError = undefined;
    }
    if (queue.length === 0) {
      onUpdate(snapshot(false));
      return;
    }
    onUpdate(snapshot(true));
    let fetchedThisBatch = 0;
    while (
      !signal.aborted &&
      queue.length > 0 &&
      fetchedThisBatch < batchLimit
    ) {
      absorbCached();
      if (queue.length === 0) break;
      const count = Math.min(
        SEARCH_CONCURRENCY,
        batchLimit - fetchedThisBatch,
        queue.length,
      );
      const batch = queue.splice(0, count);
      const restore = () => {
        for (let i = batch.length - 1; i >= 0; i--) {
          const folderPath = batch[i]!;
          if (!readFolders.has(folderPath) && !queue.includes(folderPath)) {
            queue.unshift(folderPath);
          }
        }
      };
      signal.addEventListener("abort", restore, { once: true });
      const settled = await Promise.allSettled(
        batch.map((path) => read({ ...revision, path }, { signal })),
      );
      signal.removeEventListener("abort", restore);
      if (signal.aborted) return;

      let waveError: ArtifactsError | undefined;
      for (const [i, result] of settled.entries()) {
        const folderPath = batch[i]!;
        if (result.status === "fulfilled") {
          processEntries(folderPath, result.value);
          fetchedThisBatch++;
        } else {
          failedFolders.push(folderPath);
          waveError ??= toError(result.reason);
        }
      }
      if (waveError) {
        lastError = waveError;
        onUpdate(snapshot(false));
        return;
      }
      absorbCached();
      const done = queue.length === 0 && failedFolders.length === 0;
      const moreInBatch = !done && fetchedThisBatch < batchLimit;
      onUpdate(snapshot(moreInBatch));
    }
    if (!signal.aborted) onUpdate(snapshot(false));
  }

  return { read, peekWalk, walk, peek: (path: string) => cache.get(path) };
}

export type FolderReader = ReturnType<typeof createFolderReader>;

// One reader per block instance and revision, as React's `useMemo` keeps.
// The loader is read through `current`, since inline loaders change identity.
const readers = new Map<
  string,
  { reader: FolderReader; current: { load: ArtifactsLoaders["tree"] } }
>();

/** The instance's folder reader for `revisionKey` at `generation`. */
export function folderReader(
  instance: string,
  revisionKey: string,
  generation: number,
  load: ArtifactsLoaders["tree"],
): FolderReader {
  const key = JSON.stringify([instance, revisionKey, generation]);
  let entry = readers.get(key);
  if (!entry) {
    // Only the latest revision of each instance stays cached.
    for (const old of readers.keys())
      if (old.startsWith(JSON.stringify([instance]).slice(0, -1)))
        readers.delete(old);
    const current = { load };
    entry = {
      current,
      reader: createFolderReader((args, options) =>
        current.load(args, options),
      ),
    };
    readers.set(key, entry);
  }
  entry.current.load = load;
  return entry.reader;
}

// =============================================================================
// Requests
// =============================================================================

export type LoadMode = "first" | "refresh" | "more";

/** One slot's last result, as the Model keeps it. */
export interface RequestResult {
  readonly key: string | null;
  readonly data?: unknown;
  readonly error?: ArtifactsError | undefined;
  /** A load the user asked for (Load more, Try again). */
  readonly fetching?: LoadMode | undefined;
  readonly failed?: LoadMode | undefined;
  /** The generation the stored result was loaded at. */
  readonly generation?: number | undefined;
}

export type RequestResults = Readonly<Record<string, RequestResult>>;

/** What a slot needs now: `run` loads it for `mode`. */
export interface RequestSpec {
  readonly slot: string;
  readonly key: string | null;
  readonly paused: boolean;
  readonly run: (
    signal: AbortSignal,
    mode: LoadMode,
    previous: unknown,
  ) => Promise<unknown>;
}

/** The result for the spec's key: a new key renders as loading. */
const currentResult = (spec: RequestSpec, results: RequestResults) => {
  const stored = results[spec.slot];
  return stored?.key === spec.key
    ? stored
    : ({ key: spec.key, fetching: "first" } as RequestResult);
};

/** The load a spec wants: asked for, missing, or behind a refresh. */
export function wantedMode(
  spec: RequestSpec,
  results: RequestResults,
  generation: number,
): LoadMode | undefined {
  if (spec.key === null || spec.paused) return undefined;
  const current = currentResult(spec, results);
  if (current.fetching) return current.fetching;
  if (current.data === undefined && !current.error) return "first";
  return current.generation !== undefined && current.generation !== generation
    ? "refresh"
    : undefined;
}

/** A slot as the parts read it, React's `useRequest` return. */
export function resourceOf<T, M>(
  spec: RequestSpec,
  results: RequestResults,
  generation: number,
  refetch: M,
): ArtifactsResource<T, M> | undefined {
  if (spec.key === null) return undefined;
  const stored = currentResult(spec, results);
  const wanted = wantedMode(spec, results, generation);
  // A load that starts keeps the previous error and controls mounted only
  // when it retries the load that failed.
  const current: RequestResult =
    wanted && !stored.fetching
      ? stored.failed === wanted || isAccessDenied(stored.error)
        ? { ...stored, fetching: wanted }
        : { key: spec.key, data: stored.data, fetching: wanted }
      : stored;
  // Keep mounted rows (and the sidebar's scroll position) while paused.
  if (spec.paused && current.data === undefined) return undefined;
  return {
    data: current.data as T | undefined,
    ...(current.error && { error: current.error }),
    isLoading: current.data === undefined && !current.error,
    isFetching: Boolean(current.fetching) && !spec.paused,
    refetch,
  };
}

/** A paged slot, React's `usePage` return. */
export function listOf<T, M>(
  spec: RequestSpec,
  results: RequestResults,
  generation: number,
  messages: { readonly refetch: M; readonly loadMore: M; readonly retry: M },
): ArtifactsLoadedList<T, M> | undefined {
  const resource = resourceOf<ArtifactsPage<T>, M>(
    spec,
    results,
    generation,
    messages.refetch,
  );
  if (!resource) return undefined;
  const failed =
    results[spec.slot]?.key === spec.key
      ? results[spec.slot]?.failed
      : undefined;
  return {
    ...resource,
    loadMore: messages.loadMore,
    failed: failed && (failed === "more" ? "more" : "initial"),
    retry: messages.retry,
  };
}

/** The mode Try again uses for a slot: the load that failed. */
export const retryMode = (spec: RequestSpec, results: RequestResults) => {
  const stored = results[spec.slot];
  return (stored?.key === spec.key && stored?.failed) || "first";
};

/** A result arrived: the Model's next `results`, or `undefined` if stale. */
export function settleResult(
  results: RequestResults,
  slot: string,
  key: string,
  generation: number,
  outcome:
    | { readonly data: unknown }
    | { readonly cause: unknown; readonly mode: LoadMode },
): RequestResults {
  const previous = results[slot];
  const data = previous?.key === key ? previous.data : undefined;
  if ("data" in outcome) {
    return {
      ...results,
      [slot]: { key, data: outcome.data, generation },
    };
  }
  // A transient failure after denial cannot confirm restored access. Keep
  // dependent reads paused until this key succeeds or changes.
  const error =
    previous?.key === key && previous.error && isAccessDenied(previous.error)
      ? previous.error
      : toError(outcome.cause);
  return {
    ...results,
    [slot]: {
      key,
      data: isAccessDenied(error) ? undefined : data,
      failed: outcome.mode,
      error,
      generation,
    },
  };
}

/** Load more, Try again or Refetch: the Model's next `results`. */
export function requestLoad(
  results: RequestResults,
  spec: RequestSpec,
  mode: LoadMode,
): RequestResults {
  if (spec.key === null) return results;
  const previous = results[spec.slot];
  const stored = previous?.key === spec.key ? previous : undefined;
  if (stored?.fetching && (mode !== "first" || !stored.failed)) return results;
  if (mode === "more" && stored?.data === undefined) return results;
  return {
    ...results,
    [spec.slot]:
      stored && (stored.failed === mode || isAccessDenied(stored.error))
        ? { ...stored, fetching: mode }
        : { key: spec.key, data: stored?.data, fetching: mode },
  };
}

export interface LoadedMessage {
  readonly slot: string;
  readonly key: string;
  readonly generation: number;
  readonly mode: LoadMode;
  readonly ok: boolean;
  readonly value: unknown;
}

/**
 * One Subscription per spec that wants a load. Its key holds the request's
 * arguments, mode and generation, so a new place or a refresh replaces it
 * and the old loader's `signal` aborts.
 */
export function requestSubscriptions<Msg>(
  specs: ReadonlyArray<RequestSpec>,
  results: RequestResults,
  generation: number,
  toMessage: (loaded: LoadedMessage) => Msg,
): ReadonlyArray<Subscription.Subscription<Msg>> {
  const subscriptions: Array<Subscription.Subscription<Msg>> = [];
  for (const spec of specs) {
    const mode = wantedMode(spec, results, generation);
    if (!mode || spec.key === null) continue;
    const key = spec.key;
    const stored = results[spec.slot];
    const previous = stored?.key === key ? stored.data : undefined;
    subscriptions.push(
      Subscription.make(`artifacts:${spec.slot}`, [key, mode, generation], () =>
        Stream.fromEffect(
          Effect.tryPromise({
            try: (signal) => spec.run(signal, mode, previous),
            catch: (cause) => cause,
          }).pipe(
            Effect.match({
              onSuccess: (value) =>
                toMessage({
                  slot: spec.slot,
                  key,
                  generation,
                  mode,
                  ok: true,
                  value,
                }),
              onFailure: (value) =>
                toMessage({
                  slot: spec.slot,
                  key,
                  generation,
                  mode,
                  ok: false,
                  value,
                }),
            }),
          ),
        ),
      ),
    );
  }
  return subscriptions;
}

// =============================================================================
// Specs: what each resource loads
// =============================================================================

const noRequest = (slot: string): RequestSpec => ({
  slot,
  key: null,
  paused: false,
  run: () => Promise.resolve(undefined),
});

/** React's `useLoader`. */
export function loaderSpec<T, Args>(
  slot: string,
  loader: ((args: Args, o: { signal: AbortSignal }) => Promise<T>) | undefined,
  args: Args | null,
  paused = false,
): RequestSpec {
  if (!loader || !args) return noRequest(slot);
  return {
    slot,
    key: JSON.stringify(args),
    paused,
    run: (signal) => loader(args, { signal }),
  };
}

type Page<T> = ArtifactsPage<T> & {
  continuation?: { head: T | undefined; offset: number };
};

/** React's `usePage`: pages pinned to the first page's head. */
export function pageSpec<T, Args extends object>(
  slot: string,
  loader:
    | ((args: any, o: { signal: AbortSignal }) => Promise<ArtifactsPage<T>>)
    | undefined,
  args: Args | null,
  getKey: (item: T) => string,
  pin?: (head: T) => Partial<Args>,
  paused = false,
): RequestSpec {
  if (!loader || !args) return noRequest(slot);
  return {
    slot,
    key: JSON.stringify(args),
    paused,
    run: async (signal, mode, previous) => {
      const old = previous as Page<T> | undefined;
      // The pinned ref, raw offset and cursor describe the same server
      // snapshot. A newer first page can change both the head and the count.
      const more = mode === "more" && old;
      const head = more ? (old.continuation?.head ?? old.items[0]) : undefined;
      const offset = more ? (old.continuation?.offset ?? old.items.length) : 0;
      const page = await loader(
        {
          ...args,
          ...(head && pin?.(head)),
          offset,
          cursor: more ? old.cursor : undefined,
        },
        { signal },
      );
      if (more)
        return {
          ...page,
          continuation: { head, offset: offset + page.items.length },
          items: mergeItems(old.items, page.items, getKey),
        };
      if (mode === "refresh" && old?.continuation && page.hasMore) {
        // Only an incomplete first page needs the previously loaded tail.
        const items = mergeItems(page.items, old.items, getKey);
        return {
          ...old,
          ...(page.totalCount !== undefined && { totalCount: page.totalCount }),
          items,
          continuation:
            pin || old.cursor
              ? old.continuation
              : { head: items[0], offset: items.length },
        };
      }
      return page;
    },
  };
}

const repoKey = (repo: ArtifactsRepo) =>
  JSON.stringify([repo.namespace, repo.name]);

/** The list loads on mount. The switcher waits for its first open. */
export const repositoriesSpec = (
  slot: string,
  load: ArtifactsProps["repos"],
  namespaces: readonly string[],
  paused = false,
) =>
  pageSpec(slot, load, { namespaces, query: "" }, repoKey, undefined, paused);

/**
 * Keep the unfiltered list and its cursor intact while paging through
 * matches. `settled` is the query after typing stopped: the key follows the
 * text at once, so stale requests stop, and the load waits for `settled`.
 */
export const repositorySearchSpec = (
  slot: string,
  load: ArtifactsProps["repos"],
  namespaces: readonly string[],
  query: string,
  settled: string,
) =>
  pageSpec(
    slot,
    load,
    query ? { namespaces, query } : null,
    repoKey,
    undefined,
    settled !== query,
  );

/** Sort only after all pages arrive. Never expose incomplete history. */
export function tokensSpec(
  slot: string,
  loader: ArtifactsProps["tokens"],
  target: ArtifactsRepoTarget | null,
  visible: boolean,
): RequestSpec {
  if (!loader || !target || !visible) return noRequest(slot);
  return {
    slot,
    key: JSON.stringify(target),
    paused: false,
    run: async (signal) => {
      const tokens = new Map<string, ArtifactsToken>();
      const seen = new Set<string>();
      let cursor: string | undefined;
      let offset = 0;
      while (true) {
        signal.throwIfAborted();
        const page: ArtifactsPage<ArtifactsToken> = await loader(
          { ...target, offset, cursor },
          { signal },
        );
        const previousSize = tokens.size;
        for (const token of page.items) tokens.set(token.id, { ...token });
        if (!(page.hasMore ?? Boolean(page.cursor))) break;
        if (page.cursor) {
          if (seen.has(page.cursor)) throw new Error("Repeated token cursor");
          seen.add(page.cursor);
        } else if (tokens.size === previousSize || cursor) {
          throw new Error("Missing token continuation");
        }
        offset += page.items.length;
        cursor = page.cursor;
      }
      return [...tokens.values()];
    },
  };
}

export interface ArtifactsDataInput {
  readonly loaders: ArtifactsProps;
  readonly requested: ArtifactsRepoTarget | null;
  readonly location: ArtifactsResolvedLocation | null;
  readonly showIndex: boolean;
  /** A part on screen reads the open commit's full diff. */
  readonly showCommitDiff: boolean;
  /** Folders a part has open, beyond the current one. */
  readonly directories: readonly string[];
  readonly results: RequestResults;
  /** Reads folders for this instance and revision, with a shared cache. */
  readonly reader: FolderReader | null;
}

/** The root's slots, React's `useArtifactsData`. */
export function artifactsSpecs({
  loaders,
  requested,
  location,
  showIndex,
  showCommitDiff,
  directories,
  results,
  reader,
}: ArtifactsDataInput) {
  const repo = loaderSpec("repo", loaders.repo, requested);
  // Losing repository access invalidates every dependent request, including
  // paused tabs. Null keys abort pending reads.
  const repoError =
    results.repo?.key === repo.key ? results.repo?.error : undefined;
  const target = isAccessDenied(repoError) ? null : requested;
  const revision = target && location && { ...target, ref: location.ref };
  const files = location?.tab === "files";
  const refs = loaderSpec("refs", loaders.refs, target);
  const commits = pageSpec(
    "commits",
    loaders.commits,
    revision,
    (commit: { hash: string }) => commit.hash,
    (head) => ({ ref: head.hash }),
    location?.tab !== "commits" || Boolean(location.commit),
  );
  const commitArgs =
    target && location?.commit ? { ...target, hash: location.commit } : null;
  const commit = loaderSpec("commit", loaders.commit, commitArgs);
  // Diffs are heavy. Only load one while a part that shows it is mounted.
  const commitDiff = loaderSpec(
    "commitDiff",
    loaders.commitDiff,
    commitArgs,
    !showCommitDiff,
  );
  const base = location?.base ?? "";
  const head = location?.head ?? "";
  // The same revision on both sides has nothing to compare: skip the request.
  const compare = loaderSpec(
    "compare",
    loaders.compare,
    target && location?.tab === "compare" && base !== head
      ? { ...target, base, head, mode: "branch" as const }
      : null,
  );
  const tokens = tokensSpec(
    "tokens",
    loaders.tokens,
    target,
    location?.tab === "tokens",
  );
  // A tab change hides these resources. Keep the last exact key so returning
  // to the same revision can display it without another loading screen.
  const paths = loaderSpec(
    "paths",
    loaders.paths,
    revision,
    !files || !showIndex,
  );
  const folder = revision && location && { ...revision, path: location.path };
  const tree = loaderSpec(
    "tree",
    reader?.read,
    folder,
    !files || Boolean(location?.file),
  );
  const treeData =
    results.tree?.key === tree.key ? results.tree?.data : undefined;
  const readme = location?.file
    ? undefined
    : findReadme(treeData as readonly ArtifactsTreeEntry[] | undefined);
  const path =
    location?.file || (folder && readme && joinPath(folder.path, readme.name));
  // One request identity for the README preview and its Code tab.
  const file = loaderSpec(
    "file",
    loaders.file,
    revision && path ? { ...revision, path } : null,
    !files,
  );
  const folderSpecs = directories
    .filter((dir) => dir !== location?.path || Boolean(location?.file))
    .map((dir) =>
      loaderSpec(
        `dir:${dir}`,
        reader?.read,
        revision ? { ...revision, path: dir } : null,
      ),
    );
  return {
    repo,
    refs,
    commits,
    commit,
    commitDiff,
    compare,
    tokens,
    paths,
    tree,
    file,
    readme,
    folders: folderSpecs,
  };
}

export type ArtifactsSpecs = ReturnType<typeof artifactsSpecs>;

/** Every spec, for subscriptions. */
export const allSpecs = (specs: ArtifactsSpecs): ReadonlyArray<RequestSpec> => [
  specs.repo,
  specs.refs,
  specs.commits,
  specs.commit,
  specs.commitDiff,
  specs.compare,
  specs.tokens,
  specs.paths,
  specs.tree,
  specs.file,
  ...specs.folders,
];

/** The file index, built once per loaded `paths` list. */
const indexes = new WeakMap<readonly string[], FileTreeIndex>();
export function fileIndex(paths: readonly string[] | undefined) {
  if (!paths) return undefined;
  let index = indexes.get(paths);
  if (!index) {
    index = indexFileTree(paths);
    indexes.set(paths, index);
  }
  return index;
}
