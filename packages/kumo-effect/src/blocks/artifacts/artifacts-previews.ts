/**
 * Port of @cloudflare/kumo's artifacts-previews.tsx.
 *
 * React's `FilePreviews` context is the root's `previews` prop
 * (`view.previews`). A preview's `render(h, input)` gets the block's view as
 * `input.view` (see `ArtifactsPreviewRenderInput`), for links and labels.
 * React's Suspense and error boundary become a try/catch around `render`.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Command, Subscription, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "../../components/button/button.ts";
import { Link } from "../../components/link/link.ts";
import { cn } from "../../utils/cn.ts";
import { ArtifactsLink, type ArtifactsView } from "./artifacts-context.ts";
import {
  ArtifactsDiffList,
  formatUnifiedPatch,
  parseUnifiedPatch,
} from "./artifacts-diff.ts";
import { ArtifactsFileIcon } from "./artifacts-file-icon.ts";
import {
  ARTIFACTS_DEFAULT_LABELS,
  type ArtifactsLabels,
} from "./artifacts-labels.ts";
import {
  ArtifactsEmpty,
  ArtifactsLoading,
  FOOTER_CLASSES,
} from "./artifacts-shared.ts";
import type {
  ArtifactsDiffFile,
  ArtifactsFile,
  ArtifactsLocation,
  ArtifactsNode,
  ArtifactsPreview,
  ArtifactsPreviewInput,
  ArtifactsPreviewMatch,
} from "./artifacts-types.ts";
import {
  baseName,
  downloadFile,
  fileByteSize,
  formatBytes,
  parentPath,
  plainTextUrl,
} from "./artifacts-utils.ts";

export type { ArtifactsPreview, ArtifactsPreviewInput, ArtifactsPreviewMatch };

// =============================================================================
// Size limits and matching
// =============================================================================

/** The inline source limit and the default limit for text previews. */
export const MAX_PREVIEW_BYTES = 1024 * 1024;

export function previewByteLimit(
  preview: ArtifactsPreview | undefined,
): number {
  return (
    preview?.maxBytes ??
    (preview?.needs === "url" ? Infinity : MAX_PREVIEW_BYTES)
  );
}

/** The parts of `ArtifactsPreview` that choose it. */
interface PreviewRule {
  id: string;
  match: ArtifactsPreviewMatch;
  needs?: "text" | "url";
}

/** Score a preview's name or extension match against a lowercased basename. */
function pathMatchScore(
  match: ArtifactsPreviewMatch,
  name: string,
  extensions: readonly string[],
): number {
  const { names, extensions: wanted } = match;
  if (names?.some((n) => n.toLowerCase() === name)) return 1000;
  if (wanted) {
    const hit = extensions.find((ext) =>
      wanted.some((w) => w.toLowerCase() === ext),
    );
    if (hit) return hit.split(".").length;
  }
  return -1;
}

/**
 * The preview for a file: a name match beats the longest extension match,
 * which beats `test` alone; on a tie the later preview wins. A preview
 * that needs text skips binary files, and one that needs a URL skips files
 * without `url`. While loading, a path alone can predict the text tabs
 * from a name or extension without calling a consumer's file predicate.
 */
export function findPreview<P extends PreviewRule>(
  previews: readonly P[],
  file: ArtifactsFile | string,
): P | undefined {
  const name = baseName(
    typeof file === "string" ? file : file.path,
  ).toLowerCase();
  // "app.test.ts" → ["test.ts", "ts"], longest first, as Pierre Trees does.
  const segments = name.split(".");
  const extensions = segments
    .slice(1)
    .map((_, i) => segments.slice(i + 1).join("."));
  let best: P | undefined;
  let bestScore = -1;
  for (const preview of previews) {
    const { names, extensions: wanted, test } = preview.match;
    let score = 0;
    if (names || wanted) {
      score = pathMatchScore(preview.match, name, extensions);
      if (score < 0) continue;
    } else if (!test) continue;
    if (score < bestScore) continue;
    if (typeof file === "string") {
      if (preview.needs === "url" || test) continue;
    } else {
      if (preview.needs === "url" ? !file.url : file.isBinary) continue;
      if (test && !test(file)) continue;
    }
    best = preview;
    bestScore = score;
  }
  return best;
}

/**
 * Resolves a custom file icon from the preview matching `path` by name or
 * extension (without needing file bytes or `url`). Skips `test`-only previews.
 */
export function findPreviewIcon<M>(
  h: Html.H<M>,
  previews: readonly ArtifactsPreview[],
  path: string,
): ArtifactsNode {
  const name = baseName(path).toLowerCase();
  const segments = name.split(".");
  const extensions = segments
    .slice(1)
    .map((_, i) => segments.slice(i + 1).join("."));
  let best: ArtifactsPreview | undefined;
  let bestScore = -1;
  for (const preview of previews) {
    const score = pathMatchScore(preview.match, name, extensions);
    if (score < 0 || score < bestScore) continue;
    best = preview;
    bestScore = score;
  }
  const icon = best?.icon;
  return typeof icon === "function" && !View.isElementBuilder(icon)
    ? (icon as <N>(h: Html.H<N>, path: string) => ArtifactsNode)(h, path)
    : icon;
}

const defaultLabels = ARTIFACTS_DEFAULT_LABELS as ArtifactsLabels;

/**
 * What a preview's `render` gets inside the block: React's
 * `ArtifactsPreviewInput`, plus the block's view, so a preview can render
 * `ArtifactsLink(h, input.view, { to: input.linkTo(href) })`.
 */
export interface ArtifactsPreviewRenderInput extends ArtifactsPreviewInput {
  readonly view?: ArtifactsView<any> | undefined;
}

const viewOf = (input: ArtifactsPreviewInput) =>
  (input as ArtifactsPreviewRenderInput).view;

const labelsOf = (view: ArtifactsView<unknown> | undefined) =>
  view?.labels ?? defaultLabels;

const fileIcon = <M>(
  h: Html.H<M>,
  view: ArtifactsView<unknown> | undefined,
  path: string,
  className: string,
) =>
  ArtifactsFileIcon(h, {
    path,
    className,
    renderFileIcon: view?.renderFileIcon,
    previews: view?.previews,
  });

// =============================================================================
// File actions: Download and View raw, run from a click
// =============================================================================

function viewRaw(data: ArtifactsFile) {
  // A remote download URL may serve HTML or SVG as an active document.
  const url = plainTextUrl(data);
  window.open(url, "_blank", "noopener,noreferrer");
  // Let the new tab finish navigating before releasing the object URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Downloads a file, or opens it as plain text in a new tab. */
export const RunFileAction = Command.make(
  "kumo/ArtifactsRunFileAction",
  {
    args: {
      file: Schema.Any,
      action: Schema.Literals(["download", "raw"]),
    },
  },
  ({ file, action }) =>
    Effect.sync(() =>
      action === "raw"
        ? viewRaw(file as ArtifactsFile)
        : downloadFile(file as ArtifactsFile),
    ),
);

const FileActionMessage = UiSchema.TaggedEnum({ Clicked: {}, Ran: {} });

/** Runs a file action from a click. Use `ArtifactsFileAction(h, props)`. */
export const ArtifactsFileActionComponent = Html.component({
  name: "ArtifactsFileAction",
  props: Schema.Struct({
    file: Schema.Any,
    action: Schema.Literals(["download", "raw"]),
    render: Schema.Any,
  }),
  model: Schema.Struct({}),
  message: FileActionMessage,
  restore: false,
}).make({
  init: () => ({}),
  update: {
    Clicked: ($) =>
      $.run(
        Command.map(
          RunFileAction.make({ file: $.props.file, action: $.props.action }),
          () => FileActionMessage.Ran(),
        ),
      ),
    Ran: ($) => $,
  },
  view: (h) =>
    (h.props.render as <N>(h: Html.H<N>, run: N) => ArtifactsNode)(
      h,
      FileActionMessage.Clicked(),
    ) as any,
});

/**
 * React's `onClick={() => downloadFile(file)}` (or `viewRaw`): `render`
 * draws the control from the message that runs the action.
 */
export function ArtifactsFileAction<M>(
  h: Html.H<M>,
  {
    file,
    action = "download",
    render,
    key,
  }: {
    file: ArtifactsFile;
    action?: "download" | "raw" | undefined;
    render: <N>(h: Html.H<N>, run: N) => ArtifactsNode;
    key?: string | undefined;
  },
) {
  return ArtifactsFileActionComponent(h, {
    key: key ?? `${action}:${file.path}`,
    props: { file, action, render },
  });
}

const MAX_PDF_MIB = 50;
const MAX_PDF_BYTES = MAX_PDF_MIB * 1024 * 1024;

function PdfDownload<M>(
  h: Html.H<M>,
  view: ArtifactsView<unknown> | undefined,
  file: ArtifactsFile,
) {
  const labels = labelsOf(view);
  const size =
    file.size && file.size > MAX_PDF_BYTES ? formatBytes(file.size) : undefined;
  return ArtifactsEmpty(h, {
    icon: fileIcon(h, view, file.path, "size-8"),
    title: labels.pdfTooLarge,
    description: labels.pdfLimit(
      MAX_PDF_MIB,
      size === formatBytes(MAX_PDF_BYTES) ? undefined : size,
    ),
    contents: ArtifactsFileAction(h, {
      file,
      render: (h, run) =>
        Button(h, {
          size: "sm",
          variant: "secondary",
          onClick: run,
          children: labels.download,
        }),
    }) as any,
  });
}

function TooLargeToPreview<M>(
  h: Html.H<M>,
  view: ArtifactsView<unknown> | undefined,
  {
    path,
    size,
    onShowAnyway,
  }: { path: string; size: number; onShowAnyway: M | undefined },
) {
  const labels = labelsOf(view);
  return ArtifactsEmpty(h, {
    icon: fileIcon(h, view, path, "size-8"),
    title: labels.tooLargeToPreview(formatBytes(size)),
    contents: Button(h, {
      size: "sm",
      onClick: onShowAnyway,
      children: labels.showAnyway,
    }),
  });
}

// =============================================================================
// Markdown
// =============================================================================

export interface ArtifactsMarkdownProps {
  className?: string | undefined;
  source: string;
  /** Path of the file, to resolve relative links against. */
  path: string;
  /** Show as plain text (a README.txt). */
  plain?: boolean | undefined;
}

/** Resolves a relative link from the folder of `from`. `null` when it leaves the repository. */
function resolveRelative(from: string, href: string): string | null {
  const parts = href.startsWith("/") ? [] : parentPath(from).split("/");
  for (const part of href.replace(/^\//, "").split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.filter(Boolean).length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.filter(Boolean).join("/");
}

/** `linkTo` for a file at `path`: where its relative links point inside the repository. */
export function previewLinkTo(
  view: ArtifactsView<unknown> | undefined,
  path: string,
): ArtifactsPreviewInput["linkTo"] {
  const location = view?.location;
  const repo = location?.repo;
  const ref = location?.ref ?? "";
  const folder = location?.path;
  const tree = view?.queries.tree?.data;
  const paths = view?.queries.paths?.data;
  return (href: string): ArtifactsLocation | null => {
    if (!repo || /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("#"))
      return null;
    const clean = href.split(/[?#]/, 1)[0] ?? "";
    const target = resolveRelative(path, clean);
    if (target === null) return null;
    // Unknown links open as files. The loader can redirect to a folder.
    const known =
      parentPath(target) === folder
        ? tree?.find((entry) => entry.name === baseName(target))
        : undefined;
    const directory =
      clean.endsWith("/") ||
      (known
        ? known.type === "tree"
        : paths?.some((p) => p.startsWith(`${target}/`)));
    return directory
      ? { repo, ref, path: target }
      : { repo, ref, file: target };
  };
}

/**
 * The block's Markdown renderer, the built-in `markdown` preview. It never
 * renders raw HTML, fetches no images, and turns relative links into links
 * to the repository's own files. `view` is the block's view; without one,
 * relative links stay text.
 */
export function ArtifactsMarkdown<M>(
  h: Html.H<M>,
  view: ArtifactsView<M> | undefined,
  { className, source, path, plain }: ArtifactsMarkdownProps,
) {
  const labels = labelsOf(view as ArtifactsView<unknown> | undefined);
  if (plain) {
    return h.pre
      .class(
        cn(
          "m-0 px-4 py-3.5 font-sans text-sm text-pretty break-words whitespace-pre-wrap text-kumo-default",
          className,
        ),
      )
      .children(source);
  }
  const linkTo = previewLinkTo(
    view as ArtifactsView<unknown> | undefined,
    path,
  );
  const link: LinkRenderer = (href, children) => {
    if (/^(https?:|mailto:)/i.test(href)) {
      return Link(h, {
        href,
        variant: "inline",
        target: "_blank",
        rel: "noopener noreferrer",
        children: children as any,
      });
    }
    // Other schemes (javascript:, data:), anchors and links out of the repository stay text.
    const to = linkTo(href);
    if (!to || !view) return h.span.children(...(children as any[]));
    return ArtifactsLink(h, view, {
      to,
      className: "text-kumo-link underline",
      children: children as any,
    });
  };
  return h.article
    .class(
      cn(
        "min-w-0 px-6 py-5 text-sm leading-relaxed text-pretty wrap-anywhere text-kumo-default",
        className,
      ),
    )
    .children(...(renderBlocks(h, source, labels, link) as any[]));
}

type LinkRenderer = (href: string, children: unknown[]) => unknown;

/** Inline Markdown: code, bold, italic, links and images (shown as links, never fetched). */
function renderInline<M>(
  h: Html.H<M>,
  text: string,
  link: LinkRenderer,
  imageLabel: string,
): unknown[] {
  const out: unknown[] = [];
  const pattern =
    /(`[^`\n]{1,500}`)|(!?\[[^\][\n]{0,500}\]\([^)\s\n]{1,2000}(?:\s+"[^"\n]{0,500}")?\))|(\*\*[^*\n]{1,500}\*\*|(?<!\w)__[^_\n]{1,500}__(?!\w))|(\*[^*\s\n][^*\n]{0,500}\*|(?<!\w)_[^_\s\n][^_\n]{0,500}_(?!\w))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const token = match[0];
    if (match[1]) {
      out.push(
        h.code
          .class("rounded bg-kumo-recessed px-1 py-0.5 font-mono text-[0.9em]")
          .children(token.slice(1, -1)),
      );
    } else if (match[2]) {
      const image = token.startsWith("!");
      const [, label, href] = /^!?\[([^\][\n]*)\]\(([^)\s]+)/.exec(token) ?? [];
      const content = image
        ? [label || imageLabel]
        : renderInline(h, label ?? "", link, imageLabel);
      out.push(link(href ?? "", content));
    } else if (match[3]) {
      out.push(
        h.strong
          .class("font-semibold")
          .children(
            ...(renderInline(h, token.slice(2, -2), link, imageLabel) as any[]),
          ),
      );
    } else {
      out.push(
        h.em.children(
          ...(renderInline(h, token.slice(1, -1), link, imageLabel) as any[]),
        ),
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const HEADING_CLASSES: Record<number, string> = {
  1: "mt-1 mb-4 border-b border-kumo-hairline pb-2 text-lg font-semibold",
  2: "mt-6 mb-3 border-b border-kumo-hairline pb-1.5 text-base font-semibold",
  3: "mt-5 mb-2 text-sm font-semibold",
  4: "mt-4 mb-2 text-sm font-semibold",
  5: "mt-4 mb-2 text-sm font-semibold",
  6: "mt-4 mb-2 text-sm font-semibold text-kumo-subtle",
};

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

// Kumo's Table, as `@cloudflare/kumo` renders it with its defaults: there's
// no kumo-effect Table yet.
const TABLE_CLASSES = cn(
  "isolate w-full",
  "[&_td]:p-3",
  "[&_th]:border-b [&_th]:border-kumo-fill [&_th]:p-3 [&_th]:text-base [&_th]:font-semibold",
  "[&_th]:bg-kumo-base",
  "text-left text-base text-kumo-default",
);
const TABLE_ROW_CLASSES =
  "even:bg-kumo-elevated [--kumo-table-row-bg:var(--color-kumo-base)] even:[--kumo-table-row-bg:var(--color-kumo-elevated)]";

function KumoTable<M>(
  h: Html.H<M>,
  head: readonly unknown[],
  rows: readonly (readonly unknown[])[],
) {
  return h.table
    .class(TABLE_CLASSES)
    .children(
      h.thead
        .class("group/header")
        .children(
          h.tr
            .class(TABLE_ROW_CLASSES)
            .children(
              ...head.map((cell) =>
                h.th.class("group relative").children(cell as any),
              ),
            ),
        ),
      h.tbody.children(
        ...rows.map((row) =>
          h.tr
            .class(TABLE_ROW_CLASSES)
            .children(
              ...row.map((cell) =>
                h.td.attr("class", "").children(cell as any),
              ),
            ),
        ),
      ),
    );
}

/** Block Markdown: headings, paragraphs, lists, code fences, quotes, rules and tables. */
function renderBlocks<M>(
  h: Html.H<M>,
  source: string,
  labels: ArtifactsLabels,
  link: LinkRenderer,
): unknown[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: unknown[] = [];
  let i = 0;
  const inline = (text: string) =>
    renderInline(h, text, link, labels.image) as any[];

  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trim() === "") {
      i++;
      continue;
    }
    const fence = /^\s*(```|~~~)/.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith(fence[1]!)) {
        code.push(lines[i]!);
        i++;
      }
      i++;
      blocks.push(
        h.pre
          .attrs({ role: "group", "aria-label": labels.code, tabindex: "0" })
          .class(
            "my-4 overflow-auto rounded-md bg-kumo-recessed p-3 font-mono text-xs leading-5 wrap-normal ring ring-kumo-hairline focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset",
          )
          .children(h.code.children(code.join("\n"))),
      );
      continue;
    }
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      const tag = (h as any)[`h${level}`] as typeof h.h1;
      blocks.push(
        tag.class(HEADING_CLASSES[level]!).children(...inline(heading[2]!)),
      );
      i++;
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      blocks.push(h.hr.class("my-6 border-0 border-t border-kumo-hairline"));
      i++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i]!)) {
        quote.push(lines[i]!.replace(/^\s*>\s?/, ""));
        i++;
      }
      blocks.push(
        h.blockquote
          .class("my-4 border-l-2 border-kumo-line pl-4 text-kumo-subtle")
          .children(
            ...(renderBlocks(h, quote.join("\n"), labels, link) as any[]),
          ),
      );
      continue;
    }
    const listItem = /^\s*([-*+]|\d+[.)])\s+/;
    if (listItem.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && lines[i]!.trim() !== "") {
        if (listItem.test(lines[i]!))
          items.push(lines[i]!.replace(listItem, ""));
        else items[items.length - 1] += ` ${lines[i]!.trim()}`;
        i++;
      }
      const list = ordered ? h.ol : h.ul;
      blocks.push(
        list
          .class(
            cn(
              "my-3 flex flex-col gap-1 pl-5",
              ordered ? "list-decimal" : "list-disc",
            ),
          )
          .children(
            ...items.map((item) =>
              h.li.children(
                ...inline(
                  item.replace(/^\[( |x)\]\s+/i, (_, x: string) =>
                    x === " " ? "☐ " : "☑ ",
                  ),
                ),
              ),
            ),
          ),
      );
      continue;
    }
    if (
      line.trim().startsWith("|") &&
      /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1] ?? "")
    ) {
      const head = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.trim().startsWith("|")) {
        rows.push(splitRow(lines[i]!));
        i++;
      }
      blocks.push(
        h.div
          .attrs({ role: "group", "aria-label": labels.table, tabindex: "0" })
          .class(
            "my-4 overflow-x-auto rounded-md wrap-normal ring ring-kumo-hairline focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset",
          )
          .children(
            KumoTable(
              h,
              head.map((cell) => inline(cell)),
              rows.map((row) => head.map((_, n) => inline(row[n] ?? ""))),
            ),
          ),
      );
      continue;
    }
    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== "" &&
      !/^(\s*(#{1,6}\s|```|~~~|>|[-*+]\s|\d+[.)]\s))/.test(lines[i]!)
    ) {
      paragraph.push(lines[i]!.trim());
      i++;
    }
    if (paragraph.length === 0) {
      paragraph.push(line.trim());
      i++;
    }
    blocks.push(h.p.class("my-3").children(...inline(paragraph.join(" "))));
  }
  return blocks;
}

// =============================================================================
// Images, SVG, PDF, audio and video: the browser draws them
// =============================================================================

/** An image, centred on a recessed background. */
function ImagePreview<M>(h: Html.H<M>, src: string, name: string) {
  return h.div
    .class("grid place-items-center bg-kumo-recessed p-6")
    .children(
      h.img.attrs({ src, alt: name }).class("max-h-[480px] max-w-full"),
    );
}

// Size metadata can be absent or out of date. Stop reading as soon as
// the decoded response crosses the limit, even for chunked responses.
async function readPdf(response: Response) {
  if (!response.ok || !response.body) throw new Error("PDF unavailable");
  if (Number(response.headers.get("content-length")) > MAX_PDF_BYTES) {
    await response.body.cancel();
    return null;
  }
  const reader = response.body.getReader();
  const parts: BlobPart[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) return new Blob(parts, { type: "application/pdf" });
    size += value.byteLength;
    if (size > MAX_PDF_BYTES) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
}

const PdfMessage = UiSchema.TaggedEnum({
  Fetched: {
    src: Schema.NullOr(Schema.String),
    tooLarge: Schema.Boolean,
    failed: Schema.Boolean,
  },
});

/**
 * A PDF in the browser's own viewer. The bytes are fetched and re-typed as
 * `application/pdf`, so a URL served as HTML can never run as a page here.
 * React throws a failed fetch to the preview's error boundary; here the
 * component shows the same note itself.
 */
export const ArtifactsPdfPreview = Html.component({
  name: "ArtifactsPdfPreview",
  props: Schema.Struct({ input: Schema.Any }),
  model: Schema.Struct({
    src: Schema.NullOr(Schema.String),
    tooLarge: Schema.Boolean,
    failed: Schema.Boolean,
  }),
  message: PdfMessage,
  restore: false,
}).make({
  init: () => ({ src: null, tooLarge: false, failed: false }),
  update: {
    Fetched: ($, state) => $.set(state),
  },
  subscriptions: ($) => {
    const url = ($.props.input as ArtifactsPreviewInput).url ?? "";
    return [
      Subscription.make("pdf", url, (url) =>
        Stream.callback<typeof PdfMessage.Type>((queue) =>
          Effect.acquireRelease(
            Effect.sync(() => {
              const abort = new AbortController();
              const state: { src?: string } = {};
              const offer = (message: typeof PdfMessage.Type) =>
                Queue.offerUnsafe(queue, message);
              fetch(url, { signal: abort.signal })
                .then(readPdf)
                .then((blob) => {
                  if (abort.signal.aborted) return;
                  if (!blob) {
                    offer(
                      PdfMessage.Fetched({
                        src: null,
                        tooLarge: true,
                        failed: false,
                      }),
                    );
                    return;
                  }
                  state.src = URL.createObjectURL(blob);
                  offer(
                    PdfMessage.Fetched({
                      src: state.src,
                      tooLarge: false,
                      failed: false,
                    }),
                  );
                })
                .catch(() => {
                  if (!abort.signal.aborted)
                    offer(
                      PdfMessage.Fetched({
                        src: null,
                        tooLarge: false,
                        failed: true,
                      }),
                    );
                });
              return { abort, state };
            }),
            ({ abort, state }) =>
              Effect.sync(() => {
                abort.abort();
                if (state.src) URL.revokeObjectURL(state.src);
              }),
          ),
        ),
      ),
    ];
  },
  view: (h, model) => {
    const input = h.props.input as ArtifactsPreviewInput;
    const view = viewOf(input);
    const labels = labelsOf(view);
    if (model.tooLarge) return PdfDownload(h, view, input.file);
    if (model.failed) return PreviewFailed(h, view, input.path, undefined);
    if (!model.src)
      return ArtifactsLoading(h, { label: labels.loadingPreview, labels });
    return h.iframe
      .attrs({ src: model.src, title: baseName(input.path) })
      .class("block h-[75vh] min-h-96 w-full border-0 bg-kumo-recessed");
  },
});

function AudioPreview<M>(h: Html.H<M>, { url, path }: ArtifactsPreviewInput) {
  return h.div
    .class("grid place-items-center bg-kumo-recessed px-6 py-10")
    .children(
      h.audio
        .attrs({
          controls: "",
          preload: "metadata",
          src: url,
          "aria-label": baseName(path),
        })
        .class("w-full max-w-xl"),
    );
}

function VideoPreview<M>(h: Html.H<M>, { url, path }: ArtifactsPreviewInput) {
  return h.div.class("grid place-items-center bg-kumo-recessed p-6").children(
    h.video
      .attrs({
        controls: "",
        playsinline: "",
        preload: "metadata",
        src: url,
        "aria-label": baseName(path),
      })
      .class("max-h-[70vh] w-full max-w-3xl"),
  );
}

/**
 * Blocks every request the page would make (scripts, styles, images and
 * fonts from other hosts), leaving inline styles and `data:` images.
 */
const HTML_POLICY = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:">`;

/**
 * An HTML file as a page, in an iframe with `sandbox=""` (no scripts,
 * forms, popups or same-origin access) and a policy that blocks requests.
 */
function HtmlPreview<M>(h: Html.H<M>, { text, path }: ArtifactsPreviewInput) {
  // After the doctype, so the page keeps its standards mode. Scripts are
  // dropped only so the browser doesn't log a blocked script for each
  // one; the sandbox is what stops them.
  const page = text
    .replace(/<script\b[\s\S]*?(<\/script\s*>|$)/gi, "")
    .replace(/^(\s*<!doctype[^>]*>)?/i, (doctype) => doctype + HTML_POLICY);
  return h.iframe
    .attrs({ sandbox: "", srcdoc: page, title: baseName(path) })
    .class("block h-[75vh] min-h-96 w-full border-0 bg-white");
}

// =============================================================================
// CSV and TSV: a table
// =============================================================================

/** Rows a table shows before "Showing the first N". */
const MAX_TABLE_ROWS = 1000;

/** Splits CSV or TSV into rows, with quoted cells (`"a, b"`, `""` for a quote). */
function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell || row.length > 0) rows.push([...row, cell]);
  return rows;
}

function PreviewLimit<M>(
  h: Html.H<M>,
  view: ArtifactsView<unknown> | undefined,
  file: ArtifactsFile,
  children: string,
) {
  const labels = labelsOf(view);
  return h.div
    .class(
      cn(
        FOOTER_CLASSES,
        "sticky bottom-0 flex-wrap items-center gap-x-3 gap-y-1 bg-kumo-base text-center text-xs",
      ),
    )
    .children(
      h.span
        .attr("role", "status")
        .class("text-kumo-subtle")
        .children(children),
      ArtifactsFileAction(h, {
        file,
        render: (h, run) =>
          Button(h, {
            size: "sm",
            variant: "secondary",
            onClick: run,
            children: labels.download,
          }),
      }) as any,
    );
}

function DelimitedTable<M>(h: Html.H<M>, input: ArtifactsPreviewInput) {
  const { text, path, file } = input;
  const view = viewOf(input);
  const labels = labelsOf(view);
  const [head = [], ...rows] = parseDelimited(
    text,
    /\.tsv$/i.test(path) ? "\t" : ",",
  );
  const shown = rows.slice(0, MAX_TABLE_ROWS);
  const columns = Math.max(head.length, ...shown.map((row) => row.length));
  const cells = (row: readonly string[]) =>
    Array.from({ length: columns }, (_, n) => row[n] ?? null);
  return [
    h.div
      .attrs({ role: "group", "aria-label": labels.table, tabindex: "0" })
      .class(
        "overflow-x-auto focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset",
      )
      .children(KumoTable(h, cells(head), shown.map(cells))),
    shown.length < rows.length
      ? PreviewLimit(
          h,
          view,
          file,
          labels.showingRows(shown.length, rows.length),
        )
      : null,
  ];
}

// =============================================================================
// JSON: a tree that folds
// =============================================================================

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Entries one object or array shows before "N more". */
const MAX_JSON_ENTRIES = 1000;

/**
 * Drops `//` and `/* *\/` comments and trailing commas outside strings, so
 * `.jsonc` files (tsconfig, wrangler) parse too.
 */
function stripJsonComments(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      const start = i;
      for (i++; i < text.length && text[i] !== '"'; i++)
        if (text[i] === "\\") i++;
      out += text.slice(start, i + 1);
    } else if (char === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (char === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end < 0 ? text.length : end + 1;
    } else if (char === ",") {
      const next = text
        .slice(i + 1)
        .match(/^\s*(\/\/[^\n]*\s*|\/\*[\s\S]*?\*\/\s*)*([}\]])?/);
      if (!next?.[2]) out += char;
    } else out += char;
  }
  return out;
}

/** One JSON value; objects and arrays fold with a native `<details>`. */
function JsonNode<M>(
  h: Html.H<M>,
  labels: ArtifactsLabels,
  name: string | undefined,
  value: Json,
  depth: number,
): unknown {
  const label =
    name !== undefined
      ? h.span.class("text-kumo-link").children(JSON.stringify(name), ": ")
      : null;
  if (value === null || typeof value !== "object") {
    return h.div.children(
      label,
      h.span
        .class(
          typeof value === "string" ? "text-kumo-success" : "text-kumo-warning",
        )
        .children(JSON.stringify(value)),
    );
  }
  const list = Array.isArray(value);
  const entries: [string, Json][] = list
    ? value.map((item, index) => [String(index), item])
    : Object.entries(value);
  const shown = entries.slice(0, MAX_JSON_ENTRIES);
  return h.details
    .attrs(depth < 2 ? { open: "" } : {})
    .children(
      h.summary
        .class("cursor-pointer marker:text-kumo-subtle")
        .children(
          label,
          list ? "[" : "{",
          h.span
            .class("text-kumo-subtle")
            .children(" ", labels.jsonEntries(entries.length, list), " "),
        ),
      h.div
        .class("ml-1.5 border-l border-kumo-hairline pl-4")
        .children(
          ...(shown.map(([key, item]) =>
            JsonNode(h, labels, list ? undefined : key, item, depth + 1),
          ) as any[]),
          depth > 0 && shown.length < entries.length
            ? h.div
                .class("text-kumo-subtle")
                .children(labels.moreJsonEntries(entries.length - shown.length))
            : null,
        ),
      list ? "]" : "}",
    );
}

// Count only clipped groups. A nested list can be the only thing cut off.
function jsonLimit(value: Json) {
  const pending = [value];
  let hidden = 0;
  let groups = 0;
  let total = 0;
  let list = false;
  while (pending.length) {
    const group = pending.pop();
    if (!group || typeof group !== "object") continue;
    const entries = Array.isArray(group) ? group : Object.values(group);
    if (entries.length > MAX_JSON_ENTRIES) {
      groups++;
      total = entries.length;
      list = Array.isArray(group);
      hidden += total - MAX_JSON_ENTRIES;
    }
    for (let i = 0; i < Math.min(entries.length, MAX_JSON_ENTRIES); i++) {
      const child = entries[i];
      if (child && typeof child === "object") pending.push(child);
    }
  }
  return { hidden, total, list, groups };
}

function JsonTree<M>(h: Html.H<M>, input: ArtifactsPreviewInput) {
  const { text, path, file } = input;
  const view = viewOf(input);
  const labels = labelsOf(view);
  // Invalid JSON throws here: the block says it can't be previewed, with Show code.
  const value = JSON.parse(
    /\.jsonc$/i.test(path) ? stripJsonComments(text) : text,
  ) as Json;
  const limit = jsonLimit(value);
  return [
    h.div
      .attrs({ role: "group", "aria-label": labels.preview, tabindex: "0" })
      .class(
        "overflow-x-auto px-4 py-3 font-mono text-xs leading-5 focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset",
      )
      .children(JsonNode(h, labels, undefined, value, 0) as any),
    limit.hidden > 0
      ? PreviewLimit(
          h,
          view,
          file,
          limit.groups === 1
            ? labels.showingJsonEntries(
                MAX_JSON_ENTRIES,
                limit.total,
                limit.list,
              )
            : labels.hiddenEntries(limit.hidden),
        )
      : null,
  ];
}

// =============================================================================
// Diffs and patches: every file's changes, as in a commit
// =============================================================================

const DIFF_SNIFF_BYTES = 16 * 1024;
const DIFF_HEADER_RE = /^(?:diff --git |--- .+\r?\n\+\+\+ )/m;
const DIFF_HUNK_RE = /^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/m;
const DIFF_CHANGE_RE = /^(?:\+(?!\+\+)|-(?!--))/m;

/** Cheap sniff before the size gate; full parsing runs only in PatchPreview. */
function looksLikeUnifiedPatch(file: ArtifactsFile): boolean {
  const contents = file.file.contents;
  const sample =
    fileByteSize(file) > MAX_PREVIEW_BYTES
      ? contents.slice(0, DIFF_SNIFF_BYTES)
      : contents;
  return (
    DIFF_HEADER_RE.test(sample) &&
    DIFF_HUNK_RE.test(sample) &&
    DIFF_CHANGE_RE.test(sample)
  );
}

/** A `.diff` or `.patch` file's changed files, in the shape the diff list takes. */
function patchFiles(text: string): ArtifactsDiffFile[] {
  const seen = new Map<string, number>();
  return parseUnifiedPatch(text).map((diff): ArtifactsDiffFile => {
    // A patch series can change one file twice; the list needs unique paths.
    const name = diff.path || "patch";
    const times = (seen.get(name) ?? 0) + 1;
    seen.set(name, times);
    return {
      path: times > 1 ? `${name} (${times})` : name,
      ...(diff.status === "renamed" &&
        diff.oldPath !== null && { oldPath: diff.oldPath }),
      status: diff.status,
      kind: diff.binary ? "binary" : "text",
      additions: diff.additions,
      deletions: diff.deletions,
      patch: formatUnifiedPatch(diff),
      oldMode: diff.oldMode,
      newMode: diff.newMode,
    };
  });
}

// One parse per text, as React's `useMemo`: the list keeps its state across renders.
const patchCache = new Map<string, ArtifactsDiffFile[]>();
const patchFilesOf = (text: string) => {
  let files = patchCache.get(text);
  if (!files) {
    if (patchCache.size > 8) patchCache.clear();
    files = patchFiles(text);
    patchCache.set(text, files);
  }
  return files;
};

function PatchPreview<M>(h: Html.H<M>, input: ArtifactsPreviewInput) {
  const view = viewOf(input);
  return ArtifactsDiffList(h, {
    key: `patch:${input.path}`,
    files: patchFilesOf(input.text),
    labels: view?.labels,
    renderDiff: view?.renderDiff,
    renderFileIcon: view?.renderFileIcon,
    previews: view?.previews,
  });
}

// =============================================================================
// The built-ins, and merging `previews` over them
// =============================================================================

/** The local preview implementations. URL previews require a raw file URL. */
export const builtins = {
  markdown: {
    id: "markdown",
    match: { extensions: ["md", "markdown", "mdx"] },
    render: (h, input) =>
      ArtifactsMarkdown(h, viewOf(input), {
        source: input.text,
        path: input.path,
      }),
  },
  svg: {
    id: "svg",
    match: { extensions: ["svg"] },
    render: (h, { text, path }) =>
      ImagePreview(
        h,
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`,
        baseName(path),
      ),
  },
  image: {
    id: "image",
    match: {
      extensions: [
        "png",
        "jpg",
        "jpeg",
        "gif",
        "webp",
        "avif",
        "ico",
        "bmp",
        "apng",
      ],
    },
    needs: "url",
    render: (h, { url, path }) => ImagePreview(h, url ?? "", baseName(path)),
  },
  csv: {
    id: "csv",
    match: { extensions: ["csv", "tsv"] },
    maxBytes: 2 * 1024 * 1024,
    render: (h, input) => DelimitedTable(h, input),
  },
  json: {
    id: "json",
    match: { extensions: ["json", "jsonc", "geojson", "webmanifest"] },
    render: (h, input) => JsonTree(h, input),
  },
  diff: {
    id: "diff",
    // A file with no hunks, such as headers only, shows as code instead.
    match: {
      extensions: ["diff", "patch"],
      test: looksLikeUnifiedPatch,
    },
    render: (h, input) => PatchPreview(h, input),
  },
  pdf: {
    id: "pdf",
    match: { extensions: ["pdf"] },
    needs: "url",
    // This is a hard memory limit, independent of the optional consent gate.
    render: (h, input) =>
      input.size > MAX_PDF_BYTES
        ? PdfDownload(h, viewOf(input), input.file)
        : ArtifactsPdfPreview(h, {
            key: `pdf:${input.url ?? ""}`,
            props: { input },
          }),
  },
  audio: {
    id: "audio",
    match: {
      extensions: ["mp3", "wav", "ogg", "oga", "m4a", "flac", "aac", "opus"],
    },
    needs: "url",
    render: (h, input) => AudioPreview(h, input),
  },
  video: {
    id: "video",
    match: { extensions: ["mp4", "webm", "mov", "m4v", "ogv"] },
    needs: "url",
    render: (h, input) => VideoPreview(h, input),
  },
  html: {
    id: "html",
    match: { extensions: ["html", "htm"] },
    render: (h, input) => HtmlPreview(h, input),
  },
} satisfies Record<string, ArtifactsPreview>;

// Add, remove or reorder renderers here. HTML stays opt-in.
export const previews: readonly ArtifactsPreview[] = [
  builtins.markdown,
  builtins.svg,
  builtins.image,
  builtins.csv,
  builtins.json,
  builtins.diff,
  builtins.pdf,
  builtins.audio,
  builtins.video,
];

/** React's `usePreviews()`: the root's `previews` prop, the built-ins by default. */
export function usePreviews<M>(view: ArtifactsView<M>) {
  return view.previews;
}

// =============================================================================
// Preview execution: size gate and error fallback
// =============================================================================

function PreviewFailed<M>(
  h: Html.H<M>,
  view: ArtifactsView<unknown> | undefined,
  path: string,
  onShowCode: M | undefined,
) {
  const labels = labelsOf(view);
  return ArtifactsEmpty(h, {
    icon: fileIcon(h, view, path, "size-8"),
    title: labels.previewFailed,
    description: labels.somethingWentWrong,
    contents:
      onShowCode !== undefined
        ? Button(h, {
            size: "sm",
            onClick: onShowCode,
            children: labels.showCode,
          })
        : undefined,
  });
}

export interface PreviewSlotProps<M> {
  preview?: ArtifactsPreview | undefined;
  file: ArtifactsFile;
  size?: number | undefined;
  onShowCode?: M | undefined;
  fallback?: View.Input<M, any> | undefined;
}

/**
 * One preview, with its `maxBytes` consent gate, and a note if it throws.
 * When `preview` is omitted, `fallback` still passes through the same size
 * gate.
 */
export function PreviewSlot<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { preview, file, size: knownSize, onShowCode, fallback }: PreviewSlotProps<M>,
) {
  const shared = view as ArtifactsView<unknown>;
  const location = view.location;
  const size = knownSize ?? fileByteSize(file);
  const consentKey = `${location?.namespace ?? ""}/${location?.repo ?? ""}@${location?.ref ?? ""}:${preview?.id ?? ""}:${file.path}`;
  if (
    size > previewByteLimit(preview) &&
    view.ui<string | null>("preview:shown", null) !== consentKey
  ) {
    return TooLargeToPreview(h, shared, {
      path: file.path,
      size,
      onShowAnyway: view.setUi("preview:shown", consentKey),
    });
  }
  if (!preview) return fallback ?? null;
  const input: ArtifactsPreviewRenderInput = {
    path: file.path,
    text: file.file.contents,
    url: file.url,
    size,
    file,
    linkTo: previewLinkTo(shared, file.path),
    view,
  };
  try {
    return preview.render(h, input) as View.Input<M, any>;
  } catch {
    return PreviewFailed(h, shared, file.path, onShowCode);
  }
}
