// Port of kumo-docs-astro/src/pages/components/code-highlighted.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  CodeHighlightedBashDemo,
  CodeHighlightedBasicDemo,
  CodeHighlightedCopyButtonDemo,
  CodeHighlightedCssDemo,
  CodeHighlightedCustomHighlightDemo,
  CodeHighlightedFullFeaturedDemo,
  CodeHighlightedHighlightLinesDemo,
  CodeHighlightedJsonDemo,
  CodeHighlightedLineNumbersDemo,
  CodeHighlightedPlainDemo,
  CodeHighlightedReactDemo,
  CodeHighlightedSharedProviderDemo,
  CodeHighlightedTypeScriptDemo,
} from "../../demos/CodeHighlightedDemo.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "code-highlighted",
  title: "CodeHighlighted",
  description:
    "Shiki-powered syntax highlighting with VS Code-quality highlighting, theming, and lazy loading.",
  sourceFile: "code",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        h.div
          .attrs({
            class:
              "mb-4 rounded-md border border-kumo-brand/20 bg-kumo-brand/5 p-4",
          })
          .children(
            h.p.attrs({ class: "text-sm text-kumo-strong" }),
            effectOnly(
              h.p.children(
                h.strong.children("Separate entry point:"),
                " Shiki-powered syntax highlighting with lazy loading. Import from ",
                h.code("@ericclemmons/kumo-effect-ui/code"),
                " to use.",
              ),
            ),
            h.p,
          ),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedBasicDemo"),
          children: [CodeHighlightedBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Overview"),
        h.p,
        effectOnly(
          h.p.children(
            "A Shiki-powered syntax highlighter. Supports 18 languages and their aliases, dual light/dark themes, and lazy loading. Exported from a separate entry point ( ",
            h.code("@ericclemmons/kumo-effect-ui/code"),
            " ) to avoid bundling Shiki for apps that don’t need it.",
          ),
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        h.p,
        h.p.children(
          "CodeHighlighted is exported from a separate entry point to avoid bundling Shiki for apps that don’t need it.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { CodeHighlighted } from "@kumo-effect/kumo/code";`,
            ),
          ),
        ),
        h.div
          .attrs({
            class:
              "mt-4 rounded-md border border-kumo-warning/20 bg-kumo-warning/5 p-4",
          })
          .children(
            h.p.attrs({ class: "text-sm text-kumo-strong" }),
            effectOnly(
              h.p.children(
                h.strong.children("Important:"),
                " The main ",
                h.code("@ericclemmons/kumo-effect-ui"),
                " entry doesn’t export CodeHighlighted, so Shiki stays out of your bundle until you import the code entry.",
              ),
            ),
            h.p,
          ),
      ]),
      ComponentSection(h, [
        d.h2("Basic Usage"),
        h.p,
        effectOnly(
          h.p.children(
            "There’s no ",
            h.code("ShikiProvider"),
            ": each ",
            h.code("CodeHighlighted"),
            " takes the Shiki engine and loads its language the first time it’s used. All of them share one Shiki instance per engine.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { CodeHighlighted } from "@kumo-effect/kumo/code";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  // All CodeHighlighted blocks share the same Shiki instance
  CodeHighlighted(h, {
    engine: "javascript", // the default
    code: "const x = 1;",
    lang: "typescript",
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Languages"),
        h.p,
        effectOnly(
          h.p.children(
            "CodeHighlighted supports 18 languages through Shiki. Each one loads the first time a block uses it.",
          ),
        ),
        h.p,
        d.h4("TypeScript"),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedTypeScriptDemo"),
          children: [CodeHighlightedTypeScriptDemo(h)],
        }),
        d.h4("React / TSX"),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedReactDemo"),
          children: [CodeHighlightedReactDemo(h)],
        }),
        d.h4("Bash / Shell"),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedBashDemo"),
          children: [CodeHighlightedBashDemo(h)],
        }),
        d.h4("JSON"),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedJsonDemo"),
          children: [CodeHighlightedJsonDemo(h)],
        }),
        d.h4("CSS"),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedCssDemo"),
          children: [CodeHighlightedCssDemo(h)],
        }),
        d.h3("Highlight Lines"),
        h.p.children(
          "Emphasize specific lines with ",
          h.code("highlightLines"),
          " (1-indexed).",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedHighlightLinesDemo"),
          children: [CodeHighlightedHighlightLinesDemo(h)],
        }),
        d.h3("Custom Highlight Color"),
        h.p,
        h.p.children(
          "Customize the highlight color with the ",
          h.code("--kumo-code-highlight-bg"),
          " CSS\nvariable.",
        ),
        h.p,
        CodeHighlightedCustomHighlightDemo(h),
        d.h3("Line Numbers"),
        h.p.children(
          "Display line numbers with ",
          h.code("showLineNumbers"),
          " .",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedLineNumbersDemo"),
          children: [CodeHighlightedLineNumbersDemo(h)],
        }),
        d.h3("Copy Button"),
        h.p.children(
          "Add a copy-to-clipboard button with ",
          h.code("showCopyButton"),
          " .",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedCopyButtonDemo"),
          children: [CodeHighlightedCopyButtonDemo(h)],
        }),
        d.h3("Plain"),
        h.p,
        h.p.children(
          "Use ",
          h.code('variant="plain"'),
          " to remove the outer surface, border, and rounded corners\nwhen embedding highlighted code inside another container.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedPlainDemo"),
          children: [CodeHighlightedPlainDemo(h)],
        }),
        d.h3("Full Featured"),
        h.p.children(
          "Combine all features for a complete code display experience.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedFullFeaturedDemo"),
          children: [CodeHighlightedFullFeaturedDemo(h)],
        }),
        d.h3("Shared Provider"),
        h.p,
        effectOnly(
          h.p.children(
            "Multiple code blocks share one Shiki instance per ",
            h.code("engine"),
            ". Shiki loads once and is reused for all blocks.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("CodeHighlightedSharedProviderDemo"),
          children: [CodeHighlightedSharedProviderDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Themes"),
        h.p,
        h.p.children(
          "CodeHighlighted uses hardcoded themes for consistent styling across all Kumo\napplications:",
        ),
        h.p,
        h.ul
          .attrs({ class: "mb-4 list-disc pl-6" })
          .children(
            h.li.children(
              h.p.children(
                h.strong.children("Light mode:"),
                "\n",
                h.code("github-light"),
              ),
            ),
            h.li.children(
              h.p.children(
                h.strong.children("Dark mode:"),
                "\n",
                h.code("vesper"),
              ),
            ),
          ),
        h.p.attrs({ class: "text-sm text-kumo-subtle" }),
        h.p.children(
          "Theme customization is not supported. This ensures visual consistency across\nall code blocks in your application.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Server-Side Usage"),
        h.p,
        effectOnly(
          h.p.children(
            "To highlight on the server or at build time, pass the result of ",
            h.code("highlightToHast"),
            " to CodeHighlighted as ",
            h.code("hast"),
            ", or use ",
            h.code("highlightCode"),
            " for an HTML string.",
          ),
        ),
        h.p,
        d.h4("One-off highlighting"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { CodeHighlighted, highlightToHast } from "@kumo-effect/kumo/code";

const code = \`const x = 1;\`;
const hast = await highlightToHast(code, "typescript");

// Highlighted in the server markup; this block doesn't run Shiki in the browser.
CodeHighlighted(h, { code, lang: "typescript", hast });`,
            ),
          ),
        ),
        d.h4("Reusable highlighter"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// createServerHighlighter isn't ported. highlightCode keeps one
// highlighter per engine, so repeated calls reuse it.
import { highlightCode } from "@kumo-effect/kumo/code";

const html1 = await highlightCode(code1, "tsx");
const html2 = await highlightCode(code2, "bash");`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Custom Hook"),
        h.p,
        effectOnly(
          h.p.children(
            h.code("useShikiHighlighter"),
            " isn’t ported. For a custom block, run ",
            h.code("highlightToHast"),
            " from a Command and keep the result in your model.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import {
  CodeHighlighted,
  highlightToHast,
  type HastNode,
} from "@kumo-effect/kumo/code";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Highlight = Command.make(
  "app/Highlight",
  { args: { code: Schema.String, lang: Schema.String } },
  ({ code, lang }) =>
    Effect.tryPromise(() => highlightToHast(code, lang)).pipe(
      Effect.catch(() => Effect.succeed(null)),
    ),
);

const Message = UiSchema.TaggedEnum({
  Highlighted: { hast: Schema.NullOr(Schema.Json) },
});

export const CustomCodeBlock = Html.component({
  name: "CustomCodeBlock",
  props: Schema.Struct({ code: Schema.String, lang: Schema.String }),
  model: Schema.Struct({
    loading: Schema.Boolean,
    hast: Schema.NullOr(Schema.Json),
  }),
  message: Message,
}).make({
  init: ($) =>
    $.set({ loading: true, hast: null }).run(
      Command.map(Highlight.make($.props), (hast) =>
        Message.Highlighted({ hast }),
      ),
    ),
  update: {
    Highlighted: ($, { hast }) => $.evolve({ loading: false, hast }),
  },
  view: (h, { loading, hast }) =>
    loading
      ? h.pre.class("animate-pulse").children(h.code.children(h.props.code))
      : // null means highlighting failed: CodeHighlighted shows plain text
        CodeHighlighted(h, { ...h.props, hast: hast as HastNode | null }),
});`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Internationalization"),
        h.p,
        effectOnly(
          h.p.children(
            "There’s no provider, so set the copy button labels on each block with ",
            h.code("labels"),
            ".",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `CodeHighlighted(h, {
  code,
  lang: "tsx",
  showCopyButton: true,
  labels: { copy: "Copier", copied: "Copié!" },
});`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Framework Integration"),
        d.h3("Next.js App Router"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Next.js and React providers don't apply to Effect UI, and there's
// no provider to set up: import CodeHighlighted where you use it.
import { CodeHighlighted } from "@kumo-effect/kumo/code";
import type { Html } from "effect/ui/html";

export const Snippet = <M>(h: Html.H<M>, code: string) =>
  CodeHighlighted(h, { code, lang: "tsx" });`,
            ),
          ),
        ),
        d.h3("Astro (Static)"),
        h.p,
        h.p.children(
          "For static sites, use server-side highlighting for zero client-side\nJavaScript.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "tsx",
              `---
// src/components/CodeBlock.astro
import { highlightCode } from "@kumo-effect/kumo/code";

const { code, lang } = Astro.props;
const html = await highlightCode(code, lang);
---

<div class="code-block" set:html={html} />`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Bundle Size"),
        h.p,
        h.p.children(
          "Shiki is lazy-loaded on first render. The size depends on your\nconfiguration:",
        ),
        h.p,
        h.div
          .attrs({ class: "overflow-x-auto" })
          .children(
            h.table
              .attrs({ class: "w-full text-sm" })
              .children(
                h.thead.children(
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline" })
                    .children(
                      h.th
                        .attrs({ class: "py-2 pr-4 text-left font-medium" })
                        .children("Scenario"),
                      h.th
                        .attrs({ class: "py-2 pr-4 text-left font-medium" })
                        .children("Languages"),
                      h.th
                        .attrs({ class: "py-2 pr-4 text-left font-medium" })
                        .children("Engine"),
                      h.th
                        .attrs({ class: "py-2 text-left font-medium" })
                        .children("Lazy Load Size"),
                    ),
                ),
                h.tbody.children(
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline/50" })
                    .children(
                      h.td.attrs({ class: "py-2 pr-4" }).children("Minimal"),
                      h.td.attrs({ class: "py-2 pr-4" }).children("tsx, json"),
                      h.td.attrs({ class: "py-2 pr-4" }).children("JS"),
                      h.td.attrs({ class: "py-2" }).children("~75 KB"),
                    ),
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline/50" })
                    .children(
                      h.td.attrs({ class: "py-2 pr-4" }).children("Standard"),
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children("tsx, ts, bash, json, css, yaml"),
                      h.td.attrs({ class: "py-2 pr-4" }).children("JS"),
                      h.td.attrs({ class: "py-2" }).children("~95 KB"),
                    ),
                  h.tr.children(
                    h.td.attrs({ class: "py-2 pr-4" }).children("Full"),
                    h.td
                      .attrs({ class: "py-2 pr-4" })
                      .children("15+ languages"),
                    h.td.attrs({ class: "py-2 pr-4" }).children("WASM"),
                    h.td.attrs({ class: "py-2" }).children("~250 KB"),
                  ),
                ),
              ),
          ),
        h.p.attrs({ class: "mt-4 text-sm text-kumo-subtle" }),
        effectOnly(
          h.p.children(
            "Teams that don’t import from ",
            h.code("@ericclemmons/kumo-effect-ui/code"),
            " pay 0 KB.",
          ),
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Migration from Code/CodeBlock"),
        h.p,
        h.p.children(
          "The legacy ",
          h.code("Code"),
          " and ",
          h.code("CodeBlock"),
          " components are deprecated.\nThey will be removed in v2.0.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Before (deprecated)
import { Code, CodeBlock } from "@kumo-effect/kumo";
CodeBlock(h, { code: "const x = 1;", lang: "ts" });

// After: no provider to set up
import { CodeHighlighted } from "@kumo-effect/kumo/code";
CodeHighlighted(h, { code: "const x = 1;", lang: "tsx" });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("ShikiProvider Props"),
        effectOnly(
          h.div
            .attrs({ class: "overflow-x-auto" })
            .children(
              h.table
                .attrs({ class: "w-full text-sm" })
                .children(
                  h.thead.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.th
                          .attrs({ class: "py-2 pr-4 text-left font-medium" })
                          .children("Prop"),
                        h.th
                          .attrs({ class: "py-2 pr-4 text-left font-medium" })
                          .children("Type"),
                        h.th
                          .attrs({ class: "py-2 pr-4 text-left font-medium" })
                          .children("Required"),
                        h.th
                          .attrs({ class: "py-2 text-left font-medium" })
                          .children("Description"),
                      ),
                  ),
                  h.tbody.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline/50" })
                      .children(
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children("engine")),
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children('"javascript" | "wasm"')),
                        h.td.attrs({ class: "py-2 pr-4" }).children("No"),
                        h.td
                          .attrs({ class: "py-2" })
                          .children(
                            "Not a provider prop: set engine on each CodeHighlighted. JS is smaller (~50KB), WASM is more accurate (~180KB)",
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline/50" })
                      .children(
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children("languages")),
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children("string[]")),
                        h.td.attrs({ class: "py-2 pr-4" }).children("No"),
                        h.td
                          .attrs({ class: "py-2" })
                          .children(
                            "Not needed: each language loads the first time a block uses it",
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline/50" })
                      .children(
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children("labels")),
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(
                            h.code.children(
                              "{ copy?: string, copied?: string }",
                            ),
                          ),
                        h.td.attrs({ class: "py-2 pr-4" }).children("No"),
                        h.td
                          .attrs({ class: "py-2" })
                          .children(
                            "Not a provider prop: set labels on each CodeHighlighted",
                          ),
                      ),
                    h.tr.children(
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(h.code.children("children")),
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(h.code.children("ReactNode")),
                      h.td.attrs({ class: "py-2 pr-4" }).children("No"),
                      h.td
                        .attrs({ class: "py-2" })
                        .children(
                          "Not needed: there’s no ShikiProvider in Effect UI",
                        ),
                    ),
                  ),
                ),
            ),
        ),
        d.h3("CodeHighlighted Props"),
        effectOnly(
          PropsTable(h, {
            documentedProps: {
              code: {
                type: "string",
                description: "Source code to display",
                required: true,
              },
              lang: {
                type: "LanguageInput | string",
                description:
                  "Language name or alias; unsupported languages show as plain text",
                required: true,
              },
              variant: {
                type: '"default" | "plain"',
                default: '"default"',
                description: "Visual style of the code block",
              },
              showLineNumbers: {
                type: "boolean",
                default: "false",
                description: "Display line numbers",
              },
              highlightLines: {
                type: "ReadonlyArray<number>",
                description: "Lines to emphasize (1-indexed)",
              },
              showCopyButton: {
                type: "boolean",
                default: "false",
                description: "Show copy-to-clipboard button",
              },
              labels: {
                type: "{ copy?: string, copied?: string }",
                description: "Copy button labels for this block",
              },
              className: {
                type: "string",
                description: "Additional CSS classes",
              },
              engine: {
                type: '"javascript" | "wasm"',
                default: '"javascript"',
                description: "Shiki engine (React's ShikiProvider engine)",
              },
              hast: {
                type: "HastNode | null",
                description:
                  "Pre-highlighted HAST from highlightToHast, for highlighted server markup",
              },
              key: {
                type: "string",
                description:
                  "Identity among sibling CodeHighlighteds. Defaults to the code",
              },
            },
          }),
        ),
        d.h3("useShikiHighlighter Return Value"),
        effectOnly(
          h.div
            .attrs({ class: "overflow-x-auto" })
            .children(
              h.table
                .attrs({ class: "w-full text-sm" })
                .children(
                  h.thead.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.th
                          .attrs({ class: "py-2 pr-4 text-left font-medium" })
                          .children("Property"),
                        h.th
                          .attrs({ class: "py-2 pr-4 text-left font-medium" })
                          .children("Type"),
                        h.th
                          .attrs({ class: "py-2 text-left font-medium" })
                          .children("Description"),
                      ),
                  ),
                  h.tbody.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline/50" })
                      .children(
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children("highlightToHast")),
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(
                            h.code.children(
                              "(code, lang, engine?) => Promise<HastNode | null>",
                            ),
                          ),
                        h.td
                          .attrs({ class: "py-2" })
                          .children(
                            "useShikiHighlighter isn’t ported. Returns HAST for CodeHighlighted’s hast prop, or null for an unsupported language",
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline/50" })
                      .children(
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children("highlightCode")),
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(
                            h.code.children(
                              "(code, lang, { engine? }) => Promise<string>",
                            ),
                          ),
                        h.td
                          .attrs({ class: "py-2" })
                          .children("Returns Shiki’s highlighted HTML"),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline/50" })
                      .children(
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(h.code.children("normalizeLanguage")),
                        h.td
                          .attrs({ class: "py-2 pr-4" })
                          .children(
                            h.code.children(
                              "(lang) => SupportedLanguage | null",
                            ),
                          ),
                        h.td
                          .attrs({ class: "py-2" })
                          .children(
                            "Canonical language name for a name or alias, or null",
                          ),
                      ),
                    h.tr.children(
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(h.code.children("LANGUAGE_ALIASES")),
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(
                          h.code.children(
                            "Record<LanguageAlias, SupportedLanguage>",
                          ),
                        ),
                      h.td
                        .attrs({ class: "py-2" })
                        .children("Aliases such as ts, sh and yml"),
                    ),
                  ),
                ),
            ),
        ),
      ]),
    ];
  },
});
