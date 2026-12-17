// React compound components read their parent through context, which a view
// function can't: its children are built before it runs. So a compound
// child (`Checkbox.Item`, `Radio.Item`, …) returns its builder tagged with
// its kind and props, and the parent draws it again with its context.

const tag = Symbol.for("kumo-effect/compound");

interface Tagged {
  readonly [tag]: { readonly kind: string; readonly props: unknown };
}

/** Tags `builder` as a compound child of `kind` drawn from `props`. */
export const tagCompound = <B>(builder: B, kind: string, props: unknown): B => {
  // A bare tag builder such as `h.div` is a shared function: tag a fresh copy.
  const target =
    typeof builder === "function" && "attrs" in builder
      ? (builder as unknown as { attrs: (attrs: object) => B }).attrs({})
      : builder;
  if (
    (typeof target === "object" || typeof target === "function") &&
    target !== null
  ) {
    Object.defineProperty(target, tag, {
      value: { kind, props },
      enumerable: false,
    });
  }
  return target;
};

/** The kind and props of a tagged compound child, if `node` is one. */
export const compoundOf = (
  node: unknown,
): { readonly kind: string; readonly props: any } | undefined =>
  typeof node === "object" && node !== null && tag in node
    ? (node as Tagged)[tag]
    : undefined;

/** Flattens nested children arrays and drops what React renders as nothing. */
export const flattenChildren = (children: unknown): ReadonlyArray<unknown> => {
  if (Array.isArray(children)) return children.flatMap(flattenChildren);
  if (children == null || typeof children === "boolean") return [];
  return [children];
};
