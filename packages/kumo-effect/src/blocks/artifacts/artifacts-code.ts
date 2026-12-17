// Port of @cloudflare/kumo's artifacts-code.tsx. React's `CodeView` context
// becomes a render argument: views that show code take
// `renderCode?: ArtifactsRender<ArtifactsRenderCodeInput>`, `CodeView` by default.
import type { Html } from "effect/ui/html";
import { CodeHighlighted } from "../../code/code-highlighted.ts";
import { normalizeLanguage } from "../../code/highlighter.ts";
import { cn } from "../../utils/cn.ts";
import type {
  ArtifactsRender,
  ArtifactsRenderCodeInput,
} from "./artifacts-types.ts";

/** The viewer initially shows this many lines and highlights at most that many. */
export const MAX_LINES = 5000;

/** The fallback for unknown formats and the full view of very long files. */
export const ArtifactsPlainCode = <M>(
  h: Html.H<M>,
  {
    lines,
    className,
  }: { readonly lines: readonly string[]; readonly className?: string },
) =>
  h.table
    .class(
      cn("min-w-full border-collapse font-mono text-xs leading-5", className),
    )
    .children(
      h.tbody.children(
        ...lines.map((line, index) =>
          h.tr.children(
            h.td
              .class(
                "w-px py-0 pr-4 pl-4 text-right align-top text-kumo-subtle select-none",
              )
              .children(String(index + 1)),
            h.td
              .class("py-0 pr-4 align-top whitespace-pre text-kumo-default")
              // Inline too: Kumo's standalone CSS has no `whitespace-pre`.
              .style({ whiteSpace: "pre" })
              .children(line),
          ),
        ),
      ),
    );

// Kumo knows canonical language names and common aliases like ts, js and py.
const formats = new Map([
  ["svg", "html"],
  ["htm", "html"],
  ["geojson", "json"],
  ["webmanifest", "json"],
  ["tf", "hcl"],
  ["tfvars", "hcl"],
  ["patch", "diff"],
]);

/** The bundled Shiki language for a path's extension, or `null`. */
export function codeLanguage(path: string) {
  const extension = /\.([^./]+)$/.exec(path)?.[1]?.toLowerCase() ?? "";
  return normalizeLanguage(formats.get(extension) ?? extension);
}

/** The built-in code view: highlighted when the format is known and the file is short enough. */
export const ArtifactsCode: ArtifactsRender<ArtifactsRenderCodeInput> = (
  h,
  { path, contents, lines },
) => {
  const lang = codeLanguage(path);
  if (typeof lang !== "string" || lines.length > MAX_LINES) {
    return ArtifactsPlainCode(h, { lines });
  }
  // Match the file menu's line count by ignoring the final newline when
  // numbering the source.
  return CodeHighlighted(h, {
    key: `${lang}:${path}`,
    variant: "plain",
    lang,
    engine: "javascript",
    code: contents.replace(/\r?\n$/, ""),
    showLineNumbers: true,
    className:
      "pl-1 [&_.kumo-line-numbers]:text-xs [&_.kumo-line-numbers]:text-kumo-subtle [&_.kumo-line-numbers]:opacity-100 [&_.kumo-line-numbers>div]:leading-5 [&_pre]:text-xs! [&_pre]:leading-5!",
  });
};

/**
 * The default code renderer. Pass another as `renderCode` to override it
 * locally, including opting into plain text for all files.
 */
export const CodeView: ArtifactsRender<ArtifactsRenderCodeInput> =
  ArtifactsCode;
