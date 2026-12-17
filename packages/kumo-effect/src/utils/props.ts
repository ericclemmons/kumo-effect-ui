import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** `aria-*` and `data-*` attributes, passed through like React's rest props. */
export interface PassThroughAttributes {
  readonly [attribute: `aria-${string}`]: string | number | boolean | undefined;
  readonly [attribute: `data-${string}`]: string | number | boolean | undefined;
}

/** Props every Kumo view function accepts, mirroring the React DOM props. */
export interface CommonProps extends PassThroughAttributes {
  /** Additional CSS classes merged via `cn()`. */
  readonly className?: string | undefined;
  readonly id?: string | undefined;
  readonly style?: Html.Style | undefined;
  readonly tabIndex?: number | undefined;
  /** Any other attribute, as `h.attrs` takes them. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
}

/** React-style `children`, as Effect UI view children. */
export type Children<M> = View.Children<M> | View.Input<M, any>;

const isPassThrough = (key: string) =>
  key.startsWith("aria-") || key.startsWith("data-");

// React writes `aria-*` and `data-*` booleans as "true" and "false".
const toAttribute = (
  value: string | number | boolean | undefined,
): string | undefined => (value === undefined ? undefined : String(value));

/** The `aria-*`, `data-*`, `id`, `tabindex` and `attrs` of `props`, as attributes. */
export const passThrough = (
  props: object,
): Record<string, string | undefined> => {
  const out: Record<string, string | undefined> = {};
  const record = props as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    if (isPassThrough(key))
      out[key] = toAttribute(value as string | number | boolean | undefined);
  }
  if (typeof record.id === "string") out.id = record.id;
  if (typeof record.tabIndex === "number")
    out.tabindex = String(record.tabIndex);
  if (record.attrs) Object.assign(out, record.attrs);
  return out;
};

/** True when React would render no children for `children`. */
export const isEmptyChildren = (children: unknown): boolean =>
  children == null ||
  children === false ||
  (Array.isArray(children) && children.every(isEmptyChildren));

const textOf = (children: unknown): string =>
  typeof children === "string" || typeof children === "number"
    ? String(children)
    : Array.isArray(children)
      ? children.map(textOf).join("")
      : "";

/**
 * A key for `h.id(name, key)` that tells sibling instances apart, since
 * `h.id(name)` alone is the same for every call in one view: the explicit
 * `id` when given, else a stable hash (FNV-1a) of the title and text children.
 */
export const stableKey = (
  id: string | undefined,
  title: unknown,
  children: unknown,
): string => {
  if (id !== undefined) return id;
  let hash = 0x811c9dc5;
  for (const char of `${title ?? ""}\u0000${textOf(children)}`) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
};
