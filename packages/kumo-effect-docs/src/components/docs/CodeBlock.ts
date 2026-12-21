import type { Html } from "effect/ui/html";
import {
  effectOnly,
  type Highlighted,
  renderTree,
} from "../../lib/highlight.ts";

const CHECK_PATH =
  "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z";
const COPY_PATH =
  "M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z";

const copyIcon = <M>(h: Html.H<M>, kind: "check" | "copy", d: string) =>
  h.span
    .class(`code-block-copy-btn__icon code-block-copy-btn__icon--${kind}`)
    .attr("aria-hidden", "true")
    .children(
      h.svg
        .attrs({
          xmlns: "http://www.w3.org/2000/svg",
          width: "16",
          height: "16",
          fill: "currentColor",
          viewBox: "0 0 256 256",
        })
        .children(h.path.attr("d", d)),
    );

/**
 * The copy button kumo-docs-astro puts next to every `<pre>`. Clicks are
 * handled by `src/scripts/code-block-copy.ts`, as in BaseLayout.
 */
export const CodeBlockCopyButton = <M>(h: Html.H<M>) =>
  h.button
    .attrs({ type: "button", "aria-label": "Copy code to clipboard" })
    .class("code-block-copy-btn")
    .children(
      h.span
        .class("code-block-copy-btn__icons")
        .children(
          copyIcon(h, "check", CHECK_PATH),
          copyIcon(h, "copy", COPY_PATH),
        ),
    );

export interface CodeBlockProps {
  readonly code: Highlighted;
  /**
   * A fenced Markdown block: rendered as BaseLayout's script wraps it after
   * load (`div.code-block.relative`, without `not-prose`).
   */
  readonly markdown?: boolean | undefined;
}

/**
 * Port of `CodeBlock.astro`. Pass `highlight("tsx", `…`)` as `code`. Effect
 * UI code (`effectDemoCode`, `effectCode`) is marked `effectOnly`.
 */
export const CodeBlock = <M>(
  h: Html.H<M>,
  { code, markdown = false }: CodeBlockProps,
) => {
  const block = h.div
    .class(markdown ? "code-block relative" : "not-prose code-block relative")
    .children(renderTree(h, code.tree), CodeBlockCopyButton(h));
  return code.effect ? effectOnly(block) : block;
};
