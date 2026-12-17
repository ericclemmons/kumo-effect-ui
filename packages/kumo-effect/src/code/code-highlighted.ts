import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "../components/button/button.ts";
import { cn } from "../utils/cn.ts";
import { CopyText, Wait } from "../utils/copy.ts";
import { type HastNode, highlightToHast } from "./highlighter.ts";
import type {
  CodeHighlightedLabels,
  CodeHighlightedVariant,
  LanguageInput,
  ShikiEngine,
} from "./types.ts";

const Highlight = Command.make(
  "kumo/Highlight",
  {
    args: {
      code: Schema.String,
      lang: Schema.String,
      engine: Schema.Literals(["javascript", "wasm"]),
    },
  },
  ({ code, lang, engine }) =>
    Effect.tryPromise(() => highlightToHast(code, lang, engine)).pipe(
      Effect.catch((error) =>
        Effect.sync(() => {
          console.error(
            "[Kumo CodeHighlighted] Shiki initialization error:",
            error,
          );
          return null;
        }),
      ),
    ),
);

const Message = UiSchema.TaggedEnum({
  Highlighted: { hast: Schema.NullOr(Schema.Json) },
  ClickedCopy: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
  ChangedSource: {},
});

const Props = Schema.Struct({
  code: Schema.String,
  lang: Schema.String,
  engine: Schema.Literals(["javascript", "wasm"]),
  variant: Schema.Literals(["default", "plain"]),
  showLineNumbers: Schema.Boolean,
  highlightLines: Schema.Array(Schema.Number),
  showCopyButton: Schema.Boolean,
  copyLabel: Schema.String,
  copiedLabel: Schema.String,
  className: Schema.optional(Schema.String),
  hast: Schema.optional(Schema.NullOr(Schema.Json)),
});

const highlight = (props: typeof Props.Type) =>
  Command.map(
    Highlight.make({
      code: props.code,
      lang: props.lang,
      engine: props.engine,
    }),
    (hast) => Message.Highlighted({ hast }),
  );

// HAST property names that differ from their attribute.
const attributeName = (name: string) =>
  name === "className"
    ? "class"
    : name === "tabIndex"
      ? "tabindex"
      : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const toView = (
  h: Html.H<any>,
  node: HastNode,
  highlightSet: ReadonlySet<number>,
  line: { n: number },
): any => {
  if (node.type === "text") return node.value;
  if (node.type === "root")
    return node.children.map((child) => toView(h, child, highlightSet, line));
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(node.properties)) {
    if (value == null || value === false) continue;
    attrs[attributeName(key)] = Array.isArray(value)
      ? value.join(" ")
      : String(value);
  }
  // `processHighlightedHtml`: mark highlighted lines with a class.
  if (node.tagName === "span" && attrs.class === "line") {
    line.n++;
    if (highlightSet.has(line.n)) attrs.class = "line line-highlighted";
  }
  return (h as any)[node.tagName]
    .attrs(attrs)
    .children(
      ...node.children.map((child) => toView(h, child, highlightSet, line)),
    );
};

/** The stateful CodeHighlighted: Shiki loading, highlighted output and copy feedback. */
export const CodeHighlightedComponent = Html.component({
  name: "CodeHighlighted",
  props: Props,
  model: Schema.Struct({
    hast: Schema.NullOr(Schema.Json),
    copied: Schema.Boolean,
    attempt: Schema.Number,
  }),
  message: Message,
}).make({
  init: ($) => {
    const model = { hast: $.props.hast ?? null, copied: false, attempt: 0 };
    return $.props.hast === undefined
      ? $.set(model).run(highlight($.props))
      : $.set(model);
  },
  onPropsChange: (props, previous) =>
    props.code !== previous.code ||
    props.lang !== previous.lang ||
    props.hast !== previous.hast
      ? Message.ChangedSource()
      : undefined,
  update: {
    ChangedSource: ($) =>
      $.props.hast !== undefined
        ? $.evolve({ hast: $.props.hast })
        : $.run(highlight($.props)),
    Highlighted: ($, { hast }) => $.evolve({ hast }),
    ClickedCopy: ($) => {
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(
        Command.map(CopyText.make({ text: $.props.code }), (ok) =>
          Message.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    CompletedCopy: ($, { ok, attempt }) => {
      if (attempt !== $.model.attempt) return $;
      if (!ok) return $.evolve({ copied: false });
      return $.evolve({ copied: true }).run(
        Command.map(Wait.make({ ms: 2000 }), () =>
          Message.ElapsedFeedback({ attempt }),
        ),
      );
    },
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $,
  },
  view: (h, model) => {
    const p = h.props;
    const { variant, code, showCopyButton, copied } = {
      ...p,
      copied: model.copied,
    };
    const lineCount = code.split("\n").length;
    const isSingleLine = lineCount === 1;

    const containerClasses = cn(
      "group relative m-0 w-full min-w-0 p-0",
      variant === "plain"
        ? "rounded-none border-0 bg-transparent"
        : "rounded-md border border-kumo-fill bg-kumo-base",
      showCopyButton && isSingleLine && "flex items-center",
      p.className,
    );
    const fallbackCodeClasses = cn(
      "!m-0 min-w-0 flex-1 overflow-x-auto !rounded-none !border-0 !bg-transparent",
      "font-mono text-sm leading-relaxed text-kumo-subtle",
      variant === "plain" ? "!p-0" : "!p-4",
    );
    const highlightedCodeClasses = cn(
      "kumo-shiki",
      "[&_code]:!m-0 [&_code]:!border-0 [&_code]:!bg-transparent [&_code]:!p-0",
      "[&>pre]:!m-0 [&>pre]:!rounded-none [&>pre]:!border-0 [&>pre]:!bg-transparent",
      "[&>pre]:font-mono [&>pre]:text-sm [&>pre]:leading-relaxed",
      variant === "plain" ? "[&>pre]:!p-0" : "[&>pre]:!p-4",
      variant === "plain" &&
        "[&_.line-highlighted]:!m-0 [&_.line-highlighted]:!w-full [&_.line-highlighted]:!px-0",
    );

    const copyButton = showCopyButton
      ? h.div
          .class(
            cn(
              isSingleLine
                ? "shrink-0 px-2"
                : variant === "plain"
                  ? "absolute top-0 right-0"
                  : "absolute top-2 right-2",
              !copied && "opacity-0 transition-opacity group-hover:opacity-100",
            ),
          )
          .children(
            Button(h, {
              variant: "secondary",
              size: "sm",
              onClick: Message.ClickedCopy(),
              "aria-label": copied ? p.copiedLabel : p.copyLabel,
              children: copied ? p.copiedLabel : p.copyLabel,
            }),
          )
      : null;

    const lineNumbers =
      p.showLineNumbers && !isSingleLine
        ? h.div
            .class(
              cn(
                "kumo-line-numbers shrink-0 pr-4 text-right font-mono text-sm opacity-40 select-none",
                variant === "plain" ? "py-0" : "py-4",
              ),
            )
            .attr("aria-hidden", "true")
            .children(
              ...Array.from({ length: lineCount }, (_, i) =>
                h.div.class("leading-relaxed").children(String(i + 1)),
              ),
            )
        : null;

    const hast = model.hast as HastNode | null;
    if (hast === null) {
      const fallback = h.pre
        .class(fallbackCodeClasses)
        .children(
          h.code.class("!m-0 !border-0 !bg-transparent !p-0").children(code),
        );
      return h.div
        .class(containerClasses)
        .children(
          lineNumbers
            ? h.div.class("flex").children(lineNumbers, fallback)
            : fallback,
          copyButton,
        );
    }

    const highlighted = h.div
      .class(highlightedCodeClasses)
      .children(toView(h, hast, new Set(p.highlightLines), { n: 0 }));
    return h.div
      .class(containerClasses)
      .children(
        lineNumbers
          ? h.div
              .class("flex w-full")
              .children(
                lineNumbers,
                h.div
                  .class("min-w-0 flex-1 overflow-x-auto")
                  .children(highlighted),
              )
          : h.div.class("overflow-x-auto").children(highlighted),
        copyButton,
      );
  },
});

/** CodeHighlighted props. Mirrors `@cloudflare/kumo/code`'s `CodeHighlightedProps`. */
export interface CodeHighlightedProps {
  readonly code: string;
  readonly lang: LanguageInput | (string & {});
  /** @default "default" */
  readonly variant?: CodeHighlightedVariant | undefined;
  readonly showLineNumbers?: boolean | undefined;
  /** 1-based line numbers to highlight. */
  readonly highlightLines?: ReadonlyArray<number> | undefined;
  readonly showCopyButton?: boolean | undefined;
  readonly labels?: CodeHighlightedLabels | undefined;
  readonly className?: string | undefined;
  /** Shiki engine (React's `ShikiProvider` `engine`). @default "javascript" */
  readonly engine?: ShikiEngine | undefined;
  /**
   * Pre-highlighted HAST from `highlightToHast`, for highlighted server
   * markup. Without it, the code shows as plain text until Shiki loads in
   * the browser, as with React's `ShikiProvider`.
   */
  readonly hast?: HastNode | null | undefined;
  /** Identity among sibling CodeHighlighteds. Defaults to the code. */
  readonly key?: string | undefined;
}

/** Syntax-highlighted code block powered by Shiki (`github-light`, `vesper` in dark mode). */
export const CodeHighlighted = <M>(h: Html.H<M>, props: CodeHighlightedProps) =>
  CodeHighlightedComponent(h, {
    key: props.key ?? props.code,
    props: {
      code: props.code,
      lang: props.lang,
      engine: props.engine ?? "javascript",
      variant: props.variant ?? "default",
      showLineNumbers: props.showLineNumbers ?? false,
      highlightLines: props.highlightLines ?? [],
      showCopyButton: props.showCopyButton ?? false,
      copyLabel: props.labels?.copy ?? "Copy",
      copiedLabel: props.labels?.copied ?? "Copied!",
      ...(props.className !== undefined ? { className: props.className } : {}),
      ...(props.hast !== undefined ? { hast: props.hast } : {}),
    },
  });
