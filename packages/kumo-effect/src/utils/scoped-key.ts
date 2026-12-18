import type { Html } from "effect/ui/html";

const scopes = new WeakMap<object, Map<string, number>>();

/**
 * `key`, or `key~2`, `key~3`… when an earlier call in the same render already
 * took it, so sibling instances built from the same hints (several "Copy"
 * icon buttons) never share an id or a child key. React's `useId` never
 * collides; this gives the same guarantee without a caller id.
 *
 * Each render gets a new `h`, so counts restart every render and follow call
 * order: the server and the client produce the same keys. Counts also reset
 * after the synchronous pass, for a view closure that runs again with an
 * earlier render's `h`.
 *
 * Call it once per instance and reuse the result: unlike `autoId`, a second
 * call with the same key returns a new one.
 */
export const scopedKey = <M>(
  h: Html.H<M>,
  scope: string,
  key: string,
): string => {
  let seen = scopes.get(h);
  if (seen === undefined) {
    seen = new Map();
    scopes.set(h, seen);
    queueMicrotask(() => scopes.delete(h));
  }
  const slot = `${scope}\u0000${key}`;
  const count = (seen.get(slot) ?? 0) + 1;
  seen.set(slot, count);
  return count === 1 ? key : `${key}~${count}`;
};

/**
 * Wraps a render closure that a component runs again on its own (a
 * provider's `view`), so a later run counts `scopedKey` from where the first
 * run started. Its keys then stay the same across runs, instead of a second
 * run in the same pass taking `key~2` and replacing the nodes of the first.
 * The first run counts on from the live counts, as an unwrapped closure
 * does: a kit can run it after siblings drawn later have taken their keys.
 */
export const restartScopedKeys = <M, A extends ReadonlyArray<unknown>, R>(
  h: Html.H<M>,
  view: (...args: A) => R,
): ((...args: A) => R) => {
  let start: Map<string, number> | undefined;
  return (...args) => {
    if (start === undefined) start = new Map(scopes.get(h));
    else {
      scopes.set(h, new Map(start));
      queueMicrotask(() => scopes.delete(h));
    }
    return view(...args);
  };
};

/**
 * The hint `autoId` would pick from `hints` (the first non-empty string or
 * number), made unique among the render's calls with `scope` by `scopedKey`:
 * the first instance keeps the hint (or `undefined`), later ones get `~2`,
 * `~3`… Pass it to `autoId` and as a child key, so two controls labelled
 * "Email" don't share an id.
 *
 * Call it once per instance, from the view function and not from a render
 * closure that can run again on its own: that run would count from 1.
 */
export const scopedHint = <M>(
  h: Html.H<M>,
  scope: string,
  ...hints: ReadonlyArray<unknown>
): string | number | undefined => {
  const hint = hints.find(
    (value): value is string | number =>
      (typeof value === "string" && value !== "") || typeof value === "number",
  );
  const key = hint === undefined ? "" : String(hint);
  const scoped = scopedKey(h, scope, key);
  return scoped === key ? hint : scoped;
};

/**
 * A kit instance key from a `scopedHint` result. The first unlabelled
 * instance gets `~1`, beside the `~2`, `~3`… of later ones, so siblings
 * always have distinct keys, as Effect UI requires.
 */
export const hintKey = (hint: string | number | undefined): string =>
  hint === undefined ? "~1" : String(hint);
