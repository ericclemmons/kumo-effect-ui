import type { Html } from "effect/ui/html";

/** A highlighted `<pre>`: `[tag, attributes, ...children]`, or a text node. */
export type Tree =
  | string
  | readonly [string, Readonly<Record<string, string>>, ...Tree[]];

export type CodeLang = "tsx" | "ts" | "jsx" | "js" | "bash" | "css" | "json";

export interface Highlighted {
  readonly lang: string;
  readonly tree: Tree;
  /** Effect UI code that differs from kumo-ui.com's on purpose (see `effectOnly`). */
  readonly effect?: true | undefined;
}

export interface HighlightedDemo extends Highlighted {
  /** The demo function the snippet was extracted from, e.g. `"ButtonBasicDemo"`. */
  readonly demo: string;
}

const missing = (what: string): never => {
  throw new Error(
    `kumo-effect-docs: ${what} wasn't highlighted at build time. Pass string literals so plugins/highlight.ts can rewrite the call.`,
  );
};

/**
 * Shiki-highlighted code, identical to kumo-docs-astro's `<Code>`. Call it
 * with literal arguments; `plugins/highlight.ts` adds `tree` at build time.
 */
export const highlight = (
  lang: CodeLang,
  code: string,
  tree?: Tree,
): Highlighted =>
  tree === undefined
    ? missing(`highlight("${lang}", …${code.slice(0, 20)}…)`)
    : { lang, tree };

/**
 * The React source kumo-ui.com shows for a demo: kumo-docs-astro's
 * `ComponentExample demo="…"` snippet, highlighted at build time.
 */
export const demoCode = (demo: string, tree?: Tree): HighlightedDemo =>
  tree === undefined
    ? missing(`demoCode("${demo}")`)
    : { demo, lang: "tsx", tree };

/**
 * The Effect UI source of one of this site's demos in `src/demos/**`, the
 * demo drawn above it: `plugins/effect-demo-snippet.ts` extracts it at build
 * time. The parity check blanks it, since kumo-ui.com shows the React source.
 */
export const effectDemoCode = (demo: string, tree?: Tree): HighlightedDemo =>
  tree === undefined
    ? missing(`effectDemoCode("${demo}")`)
    : { demo, lang: "ts", tree, effect: true };

/** Marks a `highlight(…)` snippet as Effect UI code (see `effectOnly`). */
export const effectCode = (code: Highlighted): Highlighted => ({
  ...code,
  effect: true,
});

/**
 * Marks an element whose content is written for Effect UI and so differs from
 * kumo-ui.com on purpose. The docs parity check (`blankEffectOnly` in
 * scripts/page-parity-lib.ts) empties it, and the element at the same DOM
 * path on kumo-ui.com, before it compares DOM and pixels. Keep the marked
 * element where the original one is, with the same tag: change content, not
 * page structure.
 */
export const effectOnly = <E>(element: E): E =>
  (element as any).attr("data-parity-skip", "");

/** Renders a highlighted tree as Effect UI elements. */
export const renderTree = <M>(h: Html.H<M>, tree: Tree): any => {
  if (typeof tree === "string") return tree;
  const [tag, attributes, ...children] = tree;
  return (h.el as any)(tag)
    .attrs(attributes)
    .children(...children.map((child) => renderTree(h, child)));
};
