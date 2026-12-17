import type { Html } from "effect/ui/html";

/**
 * An element id for React's `useId`. `h.id(name)` is the same for every call
 * with one name in one instance, so the first string or number among `hints`
 * (a name, value, label…) tells calls apart and stays stable across renders.
 * Two calls with the same hints in one instance share an id.
 */
export const autoId = <M>(
  h: Html.H<M>,
  name: string,
  ...hints: ReadonlyArray<unknown>
): string => {
  const hint = hints.find(
    (value) =>
      (typeof value === "string" && value !== "") || typeof value === "number",
  );
  return hint === undefined ? h.id(name) : h.id(name, hint as string | number);
};
