import { CodeHighlighted } from "@kumo-effect/kumo/code";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";

// React wraps every demo in a `ShikiProvider engine="javascript"`; here each
// CodeHighlighted takes the engine directly and loads its language on demand.

/** Basic syntax highlighting demo */
export const CodeHighlightedBasicDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `const greeting = "Hello, World!";
console.log(greeting);`,
    lang: "typescript",
  });

/** TypeScript with interface */
export const CodeHighlightedTypeScriptDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `interface User {
  id: string;
  name: string;
  email: string;
}

async function fetchUser(id: string): Promise<User> {
  const response = await fetch(\`/api/users/\${id}\`);
  return response.json();
}`,
    lang: "typescript",
  });

/** React/TSX code example */
export const CodeHighlightedReactDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  
  return (
    <button onClick={() => setCount(c => c + 1)}>
      Count: {count}
    </button>
  );
}`,
    lang: "tsx",
  });

/** Bash/shell commands */
export const CodeHighlightedBashDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `# Install Kumo
npm install @cloudflare/kumo

# Or with pnpm
pnpm add @cloudflare/kumo

# Start development server
pnpm dev`,
    lang: "bash",
  });

/** JSON configuration */
export const CodeHighlightedJsonDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `{
  "name": "@cloudflare/kumo",
  "version": "1.9.0",
  "dependencies": {
    "react": "^19.0.0",
    "shiki": "^4.0.0"
  }
}`,
    lang: "json",
  });

/** With highlighted lines */
export const CodeHighlightedHighlightLinesDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `function processData(items: string[]) {
  // Filter out empty items
  const filtered = items.filter(Boolean);
  
  // Transform to uppercase (highlighted)
  const transformed = filtered.map(item => item.toUpperCase());
  
  // Return sorted result
  return transformed.toSorted();
}`,
    lang: "typescript",
    highlightLines: [5, 6],
  });

/** With line numbers */
export const CodeHighlightedLineNumbersDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `import { useState, useEffect } from "react";

export function useWindowSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  
  useEffect(() => {
    function handleResize() {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }
    
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  
  return size;
}`,
    lang: "typescript",
    showLineNumbers: true,
  });

/** With copy button */
export const CodeHighlightedCopyButtonDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `npm install @cloudflare/kumo`,
    lang: "bash",
    showCopyButton: true,
  });

/** Frameless code block for embedding in another surface */
export const CodeHighlightedPlainDemo = <M>(h: Html.H<M>) =>
  h.div
    .class(
      "grid divide-x divide-kumo-line rounded border border-kumo-line md:grid-cols-2",
    )
    .children(
      h.div.class("p-2").children(
        CodeHighlighted(h, {
          engine: "javascript",
          showLineNumbers: true,
          code: `type EmbeddedOptions = {
  enabled: boolean;
  target: string;
};

const options = {
  enabled: true,
  target: "#preview",
} satisfies EmbeddedOptions;

console.log(options);`,
          lang: "typescript",
          variant: "plain",
          key: "line-numbers",
        }),
      ),
      h.div.class("p-2").children(
        CodeHighlighted(h, {
          engine: "javascript",
          showCopyButton: true,
          code: `type EmbeddedOptions = {
  enabled: boolean;
  target: string;
};

const options = {
  enabled: true,
  target: "#preview",
} satisfies EmbeddedOptions;

console.log(options);`,
          lang: "typescript",
          variant: "plain",
          highlightLines: [6, 7, 8, 9],
          key: "copy-button",
        }),
      ),
    );

/** Full featured example */
export const CodeHighlightedFullFeaturedDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `import { ShikiProvider, CodeHighlighted } from "@cloudflare/kumo/code";

export function CodeExample({ code, language }: Props) {
  return (
    <ShikiProvider
      engine="javascript"
      languages={["tsx", "typescript", "bash", "json"]}
    >
      <CodeHighlighted
        code={code}
        lang={language}
        showCopyButton
      />
    </ShikiProvider>
  );
}`,
    lang: "tsx",
    showCopyButton: true,
    highlightLines: [6, 7, 8, 9],
  });

/** Multiple code blocks sharing a provider */
export const CodeHighlightedSharedProviderDemo = <M>(h: Html.H<M>) =>
  h.div.class("space-y-4").children(
    CodeHighlighted(h, {
      engine: "javascript",
      code: `const config = { theme: "dark" };`,
      lang: "typescript",
    }),
    CodeHighlighted(h, {
      engine: "javascript",
      code: `npm run build`,
      lang: "bash",
    }),
    CodeHighlighted(h, {
      engine: "javascript",
      code: `{ "success": true }`,
      lang: "json",
    }),
  );

/** CSS code example */
export const CodeHighlightedCssDemo = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    code: `.button {
  background: var(--color-brand);
  border-radius: 0.5rem;
  padding: 0.5rem 1rem;
  
  &:hover {
    background: var(--color-brand-hover);
  }
}`,
    lang: "css",
  });

const CustomHighlightMessage = UiSchema.TaggedEnum({
  ChangedHue: { hue: Schema.Number },
  ChangedOpacity: { opacity: Schema.Number },
});

// Generate a unique ID to scope the styles
const styleId = "custom-highlight-demo";

const highlightColors = ({
  hue,
  opacity,
}: {
  readonly hue: number;
  readonly opacity: number;
}) => ({
  lightBg: `hsla(${hue}, 80%, 50%, ${opacity / 100})`,
  darkBg: `hsla(${hue}, 60%, 70%, ${(opacity + 5) / 100})`,
});

const CodeHighlightedCustomHighlight = Html.component({
  name: "CodeHighlightedCustomHighlightDemo",
  model: Schema.Struct({ hue: Schema.Number, opacity: Schema.Number }),
  message: CustomHighlightMessage,
}).make({
  init: () => ({ hue: 220, opacity: 10 }),
  update: {
    ChangedHue: ($, { hue }) => $.evolve({ hue }),
    ChangedOpacity: ($, { opacity }) => $.evolve({ opacity }),
  },
  // React renders an inline <style>; `h` has no `style` element, so the
  // scoped rules go in the head instead.
  head: ($) => {
    const { lightBg, darkBg } = highlightColors($.model);
    return [
      HtmlHead.style(
        `
          #${styleId} .kumo-shiki {
            --kumo-code-highlight-bg: ${lightBg};
          }
          [data-mode="dark"] #${styleId} .kumo-shiki {
            --kumo-code-highlight-bg: ${darkBg};
          }
        `,
        { key: styleId },
      ),
    ];
  },
  view: (h, { hue, opacity }) => {
    const { lightBg } = highlightColors({ hue, opacity });

    return h.div.class("space-y-4").children(
      h.div.id(styleId).children(
        CodeHighlighted(h, {
          engine: "javascript",
          code: `function greet(name: string) {
  // This line is highlighted
  console.log(\`Hello, \${name}!\`);
  
  return name.toUpperCase();
}`,
          lang: "typescript",
          highlightLines: [2, 3],
        }),
      ),
      h.div
        .class(
          "flex flex-wrap gap-6 rounded-md border border-kumo-hairline bg-kumo-elevated p-4",
        )
        .children(
          h.label.class("flex flex-col gap-2").children(
            h.span.class("text-sm text-kumo-subtle").children(`Hue: ${hue}°`),
            h.input
              .attrs({ type: "range", min: "0", max: "360" })
              .value(String(hue))
              .on("input", ({ value }) =>
                CustomHighlightMessage.ChangedHue({ hue: Number(value) }),
              )
              .class("w-32"),
          ),
          h.label.class("flex flex-col gap-2").children(
            h.span
              .class("text-sm text-kumo-subtle")
              .children(`Opacity: ${opacity}%`),
            h.input
              .attrs({ type: "range", min: "2", max: "30" })
              .value(String(opacity))
              .on("input", ({ value }) =>
                CustomHighlightMessage.ChangedOpacity({
                  opacity: Number(value),
                }),
              )
              .class("w-32"),
          ),
          h.div
            .class("flex flex-col gap-2")
            .children(
              h.span.class("text-sm text-kumo-subtle").children("CSS Variable"),
              h.code
                .class("rounded bg-kumo-control px-2 py-1 font-mono text-xs")
                .children(`--kumo-code-highlight-bg: ${lightBg}`),
            ),
        ),
    );
  },
});

/** Interactive highlight color customization demo */
export const CodeHighlightedCustomHighlightDemo = <M>(h: Html.H<M>) =>
  CodeHighlightedCustomHighlight(h, {});
