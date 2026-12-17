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
