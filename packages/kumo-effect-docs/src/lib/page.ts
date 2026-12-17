import GithubSlugger from "github-slugger";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { CodeBlock } from "../components/docs/CodeBlock.ts";
import { Heading } from "../components/docs/Heading.ts";
import type { TocHeading } from "../components/docs/TableOfContents.ts";
import type { Highlighted } from "./highlight.ts";

/**
 * What an `.mdx` page under kumo-docs-astro's `src/pages/components` becomes:
 * its frontmatter and a `content` view. See PAGES.md.
 */
export interface DocPage {
  /** The URL segment: `"button"` serves `/components/button`. */
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  /** e.g. `"components/button"`; links to the file on GitHub. */
  readonly sourceFile?: string | undefined;
  /** e.g. `"dialog"`; links to base-ui.com. */
  readonly baseUIComponent?: string | undefined;
  /**
   * The page is an `.astro` page, whose table of contents scrapes its
   * headings after hydration, so React selects the jump menu's option as a
   * property and writes no `selected` attribute.
   */
  readonly scrapedHeadings?: boolean | undefined;
  /** The page body, what the `.mdx` renders inside `MdxDocLayout`. */
  readonly content: <M>(d: Doc<M>) => View.Children<M>;
}

export const definePage = (page: DocPage): DocPage => page;

/** Inline Markdown as MDX renders it: `code` and **strong**. */
export const inline = <M>(h: Html.H<M>, text: string): Array<any> =>
  text
    .split(/(`[^`]+`|\*\*[^*]+\*\*)/)
    .filter((part) => part !== "")
    .map((part) => {
      if (part.startsWith("`")) return h.code(part.slice(1, -1));
      if (part.startsWith("**"))
        return h.strong.children(...inline(h, part.slice(2, -2)));
      return part;
    });

/**
 * Builds a page's content and collects its headings for the table of
 * contents, with the ids Astro gives MDX headings (github-slugger).
 */
export interface Doc<M> {
  readonly h: Html.H<M>;
  /**
   * `## text`; `className` and `id` are an `.astro` page's `<Heading class
   * id>`, where the id is written by hand rather than slugged.
   */
  readonly h2: (text: string, className?: string, id?: string) => any;
  /** `### text` */
  readonly h3: (text: string, className?: string, id?: string) => any;
  /** `#### text` */
  readonly h4: (text: string, className?: string, id?: string) => any;
  /** A Markdown paragraph, with inline `code` and **strong**. */
  readonly p: (text: string) => any;
  /**
   * An MDX `<p>` wrapping a Markdown paragraph. MDX emits `<p><p>…</p></p>`
   * and the browser parses it into an empty `<p>`, the paragraph, and another
   * empty `<p>`, whose margins show. This renders that DOM.
   */
  readonly jsxP: (text: string) => Array<any>;
  /** A fenced Markdown code block. */
  readonly code: (code: Highlighted) => any;
}

export const makeDoc = <M>(
  h: Html.H<M>,
): { readonly doc: Doc<M>; readonly headings: Array<TocHeading> } => {
  const slugger = new GithubSlugger();
  const headings: Array<TocHeading> = [];
  const heading =
    (level: 2 | 3 | 4) =>
    (text: string, className?: string, given?: string) => {
      const id = given ?? slugger.slug(text);
      headings.push({ depth: level, slug: id, text });
      return Heading(h, { level, id, text, className });
    };
  const p = (text: string) => h.p.children(...inline(h, text));
  return {
    headings,
    doc: {
      h,
      h2: heading(2),
      h3: heading(3),
      h4: heading(4),
      p,
      jsxP: (text) => [h.p, p(text), h.p],
      code: (code) => CodeBlock(h, { code, markdown: true }),
    },
  };
};
