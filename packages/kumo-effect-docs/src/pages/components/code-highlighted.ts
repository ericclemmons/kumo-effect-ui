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
import { effectDemoCode, highlight } from "../../lib/highlight.ts";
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
            h.p.children(
              h.strong.children("New in v1.10:"),
              " Shiki-powered syntax highlighting with lazy\nloading. Import from ",
              h.code("@cloudflare/kumo/code"),
              " to use.",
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
        h.p.children(
          "A Shiki-powered syntax highlighter. Supports 200+ languages with TextMate\ngrammars, dual light/dark themes, and lazy loading. Exported from a separate\nentry point ( ",
          h.code("@cloudflare/kumo/code"),
          " ) to avoid bundling Shiki for apps\nthat don’t need it.",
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
          highlight(
            "tsx",
            `import { ShikiProvider, CodeHighlighted } from "@cloudflare/kumo/code";`,
          ),
        ),
        h.div
          .attrs({
            class:
              "mt-4 rounded-md border border-kumo-warning/20 bg-kumo-warning/5 p-4",
          })
          .children(
            h.p.attrs({ class: "text-sm text-kumo-strong" }),
            h.p.children(
              h.strong.children("Important:"),
              " Do NOT import from the main ",
              h.code("@cloudflare/kumo"),
              " entry.\nThat would pull Shiki into your bundle even if you don’t use it.",
            ),
            h.p,
          ),
      ]),
      ComponentSection(h, [
        d.h2("Basic Usage"),
        h.p,
        h.p.children(
          "Wrap your app with ",
          h.code("ShikiProvider"),
          " to configure Shiki once.\nAll ",
          h.code("CodeHighlighted"),
          " components inside share the same Shiki instance.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { ShikiProvider, CodeHighlighted } from "@cloudflare/kumo/code";

export function App() {
  return (
    <ShikiProvider
      engine="javascript"
      languages={["tsx", "typescript", "bash", "json"]}
    >
      {/* All CodeHighlighted components share the same Shiki instance */}
      <CodeHighlighted code="const x = 1;" lang="typescript" />
    </ShikiProvider>
  );
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Languages"),
        h.p,
        h.p.children(
          "CodeHighlighted supports 200+ languages through Shiki. Only load the languages\nyou need.",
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
        h.p.children(
          "Multiple code blocks can share a single ",
          h.code("ShikiProvider"),
          ".\nShiki loads once and is reused for all blocks.",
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
        h.p.children(
          "For SSR frameworks (Next.js RSC, Astro, Remix), use the server utilities to highlight at build time.",
        ),
        h.p,
        d.h4("One-off highlighting"),
        d.code(
          highlight(
            "tsx",
            `// Next.js RSC or Astro
import { highlightCode } from "@cloudflare/kumo/code/server";

export default async function Page() {
  const html = await highlightCode(\`const x = 1;\`, "typescript");

  return <pre dangerouslySetInnerHTML={{ __html: html }} />;
}`,
          ),
        ),
        d.h4("Reusable highlighter"),
        d.code(
          highlight(
            "tsx",
            `// For multiple highlights, reuse the highlighter
import { createServerHighlighter } from "@cloudflare/kumo/code/server";

const highlighter = await createServerHighlighter({
  languages: ["tsx", "bash", "json"],
});

const html1 = highlighter.highlight(code1, "tsx");
const html2 = highlighter.highlight(code2, "bash");

highlighter.dispose(); // Clean up when done`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Custom Hook"),
        h.p,
        h.p.children(
          "Use ",
          h.code("useShikiHighlighter"),
          " for custom implementations.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { useShikiHighlighter } from "@cloudflare/kumo/code";

function CustomCodeBlock({ code, lang }) {
  const { highlight, isLoading, isReady, error } = useShikiHighlighter();

  if (error) {
    return <div className="text-red-500">Failed to load highlighter</div>;
  }

  if (isLoading) {
    return (
      <pre className="animate-pulse">
        <code>{code}</code>
      </pre>
    );
  }

  const html = highlight(code, lang);

  // null means highlighting failed — render plain text
  if (html === null) {
    return (
      <pre>
        <code>{code}</code>
      </pre>
    );
  }

  return <pre dangerouslySetInnerHTML={{ __html: html }} />;
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Internationalization"),
        h.p,
        h.p.children(
          "Customize button labels at the provider level for all code blocks, or override per-component.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// Set labels at the provider level for all code blocks
<ShikiProvider
  engine="javascript"
  languages={["tsx", "bash"]}
  labels={{ copy: "Copier", copied: "Copié!" }}
>
  <App />
</ShikiProvider>

// Or override at the component level
<CodeHighlighted
  code={code}
  lang="tsx"
  showCopyButton
  labels={{ copy: "Copy code", copied: "Done!" }}
/>`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Framework Integration"),
        d.h3("Next.js App Router"),
        d.code(
          highlight(
            "tsx",
            `// app/providers.tsx
"use client";

import { ShikiProvider } from "@cloudflare/kumo/code";

export function Providers({ children }) {
  return (
    <ShikiProvider engine="javascript" languages={["tsx", "bash", "json"]}>
      {children}
    </ShikiProvider>
  );
}

// app/layout.tsx
import { Providers } from "./providers";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}`,
          ),
        ),
        d.h3("Astro (Static)"),
        h.p,
        h.p.children(
          "For static sites, use server-side highlighting for zero client-side\nJavaScript.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `---
// src/components/CodeBlock.astro
import { highlightCode } from "@cloudflare/kumo/code/server";

const { code, lang } = Astro.props;
const html = await highlightCode(code, lang);
---

<div class="code-block" set:html={html} />`,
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
        h.p.children(
          "Teams that don’t import from ",
          h.code("@cloudflare/kumo/code"),
          " pay 0 KB.",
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
          highlight(
            "tsx",
            `// Before (deprecated)
import { Code, CodeBlock } from "@cloudflare/kumo";
<CodeBlock code="const x = 1;" lang="ts" />

// After
import { ShikiProvider, CodeHighlighted } from "@cloudflare/kumo/code";

// Once at app root
<ShikiProvider engine="javascript" languages={["tsx"]}>
  <App />
</ShikiProvider>

// In components
<CodeHighlighted code="const x = 1;" lang="tsx" />`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("ShikiProvider Props"),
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
                        .children(h.code.children("”javascript” | “wasm”")),
                      h.td.attrs({ class: "py-2 pr-4" }).children("Yes"),
                      h.td
                        .attrs({ class: "py-2" })
                        .children(
                          h.p.children(
                            "JS is smaller (~50KB), WASM is more accurate (~180KB)",
                          ),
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
                      h.td.attrs({ class: "py-2 pr-4" }).children("Yes"),
                      h.td
                        .attrs({ class: "py-2" })
                        .children(
                          "Languages to support (e.g., [“tsx”, “bash”])",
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
                          h.code.children("{ copy?: string, copied?: string }"),
                        ),
                      h.td.attrs({ class: "py-2 pr-4" }).children("No"),
                      h.td
                        .attrs({ class: "py-2" })
                        .children("Localized labels for copy button"),
                    ),
                  h.tr.children(
                    h.td
                      .attrs({ class: "py-2 pr-4" })
                      .children(h.code.children("children")),
                    h.td
                      .attrs({ class: "py-2 pr-4" })
                      .children(h.code.children("ReactNode")),
                    h.td.attrs({ class: "py-2 pr-4" }).children("Yes"),
                    h.td.attrs({ class: "py-2" }).children("App content"),
                  ),
                ),
              ),
          ),
        d.h3("CodeHighlighted Props"),
        PropsTable(h, {
          documentedProps: {
            code: {
              type: "string",
              description: "Source code to display",
              required: true,
            },
            lang: {
              type: "string",
              description:
                "Language identifier (must be in provider's languages)",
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
              type: "number[]",
              description: "Lines to emphasize (1-indexed)",
            },
            showCopyButton: {
              type: "boolean",
              default: "false",
              description: "Show copy-to-clipboard button",
            },
            labels: {
              type: "{ copy?: string, copied?: string }",
              description: "Override provider labels for this instance",
            },
            className: {
              type: "string",
              description: "Additional CSS classes",
            },
          },
        }),
        d.h3("useShikiHighlighter Return Value"),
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
                        .children(h.code.children("highlight")),
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(
                          h.code.children(
                            "(code, lang, options?) => string | null",
                          ),
                        ),
                      h.td
                        .attrs({ class: "py-2" })
                        .children(
                          "Returns highlighted HTML, or null if not ready",
                        ),
                    ),
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline/50" })
                    .children(
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(h.code.children("isLoading")),
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(h.code.children("boolean")),
                      h.td
                        .attrs({ class: "py-2" })
                        .children("True while Shiki is loading"),
                    ),
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline/50" })
                    .children(
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(h.code.children("isReady")),
                      h.td
                        .attrs({ class: "py-2 pr-4" })
                        .children(h.code.children("boolean")),
                      h.td
                        .attrs({ class: "py-2" })
                        .children("True when highlight() is safe to call"),
                    ),
                  h.tr.children(
                    h.td
                      .attrs({ class: "py-2 pr-4" })
                      .children(h.code.children("error")),
                    h.td
                      .attrs({ class: "py-2 pr-4" })
                      .children(h.code.children("Error | null")),
                    h.td
                      .attrs({ class: "py-2" })
                      .children("Error if Shiki initialization failed"),
                  ),
                ),
              ),
          ),
      ]),
    ];
  },
});
