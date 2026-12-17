import type { Html } from "effect/ui/html";

/** A highlighted `<pre>`: `[tag, attributes, ...children]`, or a text node. */
export type Tree =
  | string
  | readonly [string, Readonly<Record<string, string>>, ...Tree[]];

export type CodeLang = "tsx" | "ts" | "jsx" | "js" | "bash" | "css" | "json";

export interface Highlighted {
  readonly lang: string;
  readonly tree: Tree;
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

/** Renders a highlighted tree as Effect UI elements. */
export const renderTree = <M>(h: Html.H<M>, tree: Tree): any => {
  if (typeof tree === "string") return tree;
  const [tag, attributes, ...children] = tree;
  return (h.el as any)(tag)
    .attrs(attributes)
    .children(...children.map((child) => renderTree(h, child)));
};
