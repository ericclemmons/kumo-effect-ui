import GithubSlugger from "github-slugger";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { CodeBlock } from "../components/docs/CodeBlock.ts";
import { Heading } from "../components/docs/Heading.ts";
import type { TocHeading } from "../components/docs/TableOfContents.ts";
import { effectOnly, type Highlighted } from "./highlight.ts";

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
   * `true` for an `.astro` page that renders `DocLayout` directly. It passes
   * no headings, so its TableOfContents scrapes them after mount and the jump
   * menu's options carry no `selected` attribute.
   */
  readonly astro?: boolean | undefined;
  /** The page body, what the `.mdx` renders inside `MdxDocLayout`. */
  readonly content: <M>(d: Doc<M>) => View.Children<M>;
}

export const definePage = (page: DocPage): DocPage => page;

/**
 * Inline Markdown as MDX renders it: `code`, **strong**, *em* and
 * [text](href). A backslash escapes the next character.
 */
export const inline = <M>(h: Html.H<M>, text: string): Array<any> => {
  const out: Array<any> = [];
  let plain = "";
  const flush = () => {
    if (plain) out.push(plain);
    plain = "";
  };
  // Index of the `close` that ends the span opened at `from`, skipping escapes.
  const find = (close: string, from: number) => {
    for (let j = from; j < text.length; j++) {
      if (text[j] === "\\") j++;
      else if (text.startsWith(close, j)) return j;
    }
    return -1;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "\\" && i + 1 < text.length) {
      plain += text[++i];
      continue;
    }
    // An unclosed marker is plain text, as in Markdown.
    if (ch === "`" && text.indexOf("`", i + 1) !== -1) {
      const end = text.indexOf("`", i + 1);
      flush();
      out.push(h.code(text.slice(i + 1, end)));
      i = end;
      continue;
    }
    if (text.startsWith("**", i) && find("**", i + 2) !== -1) {
      const end = find("**", i + 2);
      flush();
      out.push(h.strong.children(...inline(h, text.slice(i + 2, end))));
      i = end + 1;
      continue;
    }
    if (ch === "*" && !text.startsWith("**", i) && find("*", i + 1) !== -1) {
      const end = find("*", i + 1);
      flush();
      out.push(h.em.children(...inline(h, text.slice(i + 1, end))));
      i = end;
      continue;
    }
    const close = ch === "[" ? find("](", i + 1) : -1;
    const end = close === -1 ? -1 : text.indexOf(")", close + 2);
    if (end !== -1) {
      flush();
      out.push(
        h.a
          .attr("href", text.slice(close + 2, end))
          .children(...inline(h, text.slice(i + 1, close))),
      );
      i = end;
      continue;
    }
    plain += ch;
  }
  flush();
  return out;
};

/**
 * Builds a page's content and collects its headings for the table of
 * contents, with the ids Astro gives MDX headings (github-slugger).
 */
export interface Doc<M> {
  readonly h: Html.H<M>;
  /**
   * `## text`, or `<Heading level={2} class={className} id={id}>` on an
   * `.astro` page, whose ids are written by hand rather than slugged.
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
  /**
   * `p` / `jsxP` for prose rewritten for Effect UI: its text differs from
   * kumo-ui.com on purpose, so the parity check blanks it (`effectOnly`).
   */
  readonly effectP: (text: string) => any;
  readonly effectJsxP: (text: string) => Array<any>;
  /** Lists a heading in the table of contents without rendering one. */
  readonly toc: (heading: TocHeading) => void;
}

export const makeDoc = <M>(
  h: Html.H<M>,
  options: { readonly astro?: boolean | undefined } = {},
): { readonly doc: Doc<M>; readonly headings: Array<TocHeading> } => {
  const slugger = new GithubSlugger();
  const headings: Array<TocHeading> = [];
  // `text` may hold inline code as `code`. Heading.astro reads its label
  // from the rendered slot, so the code's HTML escapes stay in it.
  const heading =
    (level: 2 | 3 | 4) =>
    (text: string, className?: string, given?: string) => {
      const plain = text.replace(/`/g, "");
      const id = given ?? slugger.slug(plain);
      headings.push({ depth: level, slug: id, text: plain });
      // An MDX heading reaches Heading.astro's slot with `&`, `<` and `>`
      // escaped into the anchor's label; an `.astro` page's literal text
      // doesn't. The visible heading text stays unescaped either way.
      const escaped = options.astro
        ? text
        : text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
      if (!text.includes("`"))
        return Heading(h, {
          level,
          id,
          text: escaped,
          children: [text],
          className,
        });
      const label = escaped.replace(/`([^`]*)`/g, (_, code: string) =>
        code.replace(/"/g, "&quot;"),
      );
      return Heading(h, {
        level,
        id,
        text: label,
        children: inline(h, text),
        className,
      });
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
      effectP: (text) => effectOnly(p(text)),
      effectJsxP: (text) => [h.p, effectOnly(p(text)), h.p],
      code: (code) => CodeBlock(h, { code, markdown: true }),
      toc: (heading) => {
        headings.push(heading);
      },
    },
  };
};
