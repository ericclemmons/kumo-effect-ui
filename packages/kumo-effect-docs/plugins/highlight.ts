/**
 * Highlights code samples at build time with the same Shiki highlighter,
 * themes and options as kumo-docs-astro (`astro:components` `<Code>` and the
 * Markdown `shikiConfig`), so the highlighted DOM is identical.
 *
 * Effect UI views are synchronous and Shiki isn't, so this plugin rewrites
 * calls with literal arguments in `src/**` and appends the highlighted tree as
 * one more argument. Server and browser both import the rewritten module, so
 * hydration sees the same tree.
 *
 * - `highlight("tsx", `code`)` → `highlight("tsx", `code`, tree)`
 * - `demoCode("ButtonBasicDemo")` → `demoCode("ButtonBasicDemo", tree)`, where
 *   the code is the snippet kumo-docs-astro's `ComponentExample` extracts from
 *   `packages/kumo-docs-astro/src/components/demos/**`.
 * - `effectDemoCode("ButtonBasicDemo")` → the same, with the Effect UI source
 *   of this site's demo in `src/demos/**` (`effect-demo-snippet.ts`).
 * - `effectProps("Autocomplete")` → `effectProps("Autocomplete", rows)`, the
 *   props read from `@kumo-effect/kumo`'s source (`effect-props.ts`).
 */
import { createShikiHighlighter } from "@astrojs/internal-helpers/shiki";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import ts from "typescript";
import type { Plugin } from "vite";
import { extractDemoSnippet } from "../../kumo-docs-astro/src/lib/extract-demo-snippet.ts";
import {
  extractEffectDemoSnippet,
  publishedIn,
} from "./effect-demo-snippet.ts";
import { extractEffectProps, readFiles } from "./effect-props.ts";

type Tree = string | [string, Record<string, string>, ...Tree[]];

interface HastNode {
  readonly type: string;
  readonly value?: string;
  readonly tagName?: string;
  readonly properties?: Record<string, unknown>;
  readonly children?: ReadonlyArray<HastNode>;
}

const demosDir = resolve(
  import.meta.dirname,
  "../../kumo-docs-astro/src/components/demos",
);

const effectDemosDir = resolve(import.meta.dirname, "../src/demos");

const attributeName = (property: string) => {
  if (property === "className") return "class";
  if (property === "tabIndex") return "tabindex";
  if (property.startsWith("data")) {
    return `data-${property
      .slice(4)
      .replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
      .replace(/^-/, "")}`;
  }
  return property.toLowerCase();
};

const toTree = (node: HastNode): Tree => {
  if (node.type === "text") return node.value ?? "";
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(node.properties ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    attrs[attributeName(key)] = Array.isArray(value)
      ? value.join(" ")
      : String(value);
  }
  return [node.tagName!, attrs, ...(node.children ?? []).map(toTree)];
};

const highlighter = () =>
  createShikiHighlighter({ themes: { light: "github-light", dark: "vesper" } });

const highlightCode = async (lang: string, code: string): Promise<Tree> => {
  const shiki = await highlighter();
  const root = (await shiki.codeToHast(code, lang, {
    defaultColor: false,
    wrap: false,
  })) as HastNode;
  return toTree(root.children![0]!);
};

const listDemoFiles = async (
  dir: string,
  extension = ".tsx",
): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return listDemoFiles(path, extension);
      return Promise.resolve(entry.name.endsWith(extension) ? [path] : []);
    }),
  );
  return files.flat().sort();
};

// Read on every call: the demo is this package's own source, edited live.
const findEffectDemo = async (name: string) => {
  for (const path of await listDemoFiles(effectDemosDir, ".ts")) {
    const source = await readFile(path, "utf8");
    if (new RegExp(`export const ${name}\\b`).test(source))
      return { path, code: extractEffectDemoSnippet(source, name) };
  }
  return {
    path: undefined,
    code: `// Could not find demo "${name}" in src/demos`,
  };
};

let demoSources:
  | Promise<ReadonlyArray<{ path: string; source: string }>>
  | undefined;

const findDemo = async (name: string) => {
  demoSources ??= listDemoFiles(demosDir).then((paths) =>
    Promise.all(
      paths.map(async (path) => ({
        path,
        source: await readFile(path, "utf8"),
      })),
    ),
  );
  for (const demo of await demoSources) {
    if (demo.source.includes(`function ${name}`)) {
      return { path: demo.path, code: extractDemoSnippet(demo.source, name) };
    }
  }
  return {
    path: undefined,
    code: `// Could not find demo "${name}" in any demo file`,
  };
};

const literalText = (node: ts.Node | undefined) =>
  node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    ? node.text
    : undefined;

export const highlightPlugin = (): Plugin => ({
  name: "kumo-effect-docs:highlight",
  enforce: "pre",
  async transform(source, id) {
    if (!/\/src\/.*\.ts$/.test(id) || id.includes("node_modules")) return;
    if (
      !source.includes("highlight(") &&
      !source.includes("demoCode(") &&
      !source.includes("effectProps(")
    )
      return;

    const file = ts.createSourceFile(
      id,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );
    const edits: Array<{ at: number; text: Promise<string> }> = [];
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const name = node.expression.text;
        const [first, second] = node.arguments;
        if (name === "highlight" && node.arguments.length === 2) {
          const lang = literalText(first);
          const literal = literalText(second);
          // Inside `effectCode(…)`, the workspace package shows as its npm name.
          const code =
            literal !== undefined &&
            ts.isCallExpression(node.parent) &&
            ts.isIdentifier(node.parent.expression) &&
            node.parent.expression.text === "effectCode"
              ? publishedIn(literal)
              : literal;
          if (lang !== undefined && code !== undefined) {
            edits.push({
              at: second!.end,
              text: highlightCode(lang, code).then(
                (tree) => `, ${JSON.stringify(tree)}`,
              ),
            });
          }
        } else if (name === "effectDemoCode" && node.arguments.length === 1) {
          const demo = literalText(first);
          if (demo !== undefined) {
            edits.push({
              at: first!.end,
              text: findEffectDemo(demo).then(async ({ path, code }) => {
                if (path) this.addWatchFile(path);
                return `, ${JSON.stringify(await highlightCode("ts", code))}`;
              }),
            });
          }
        } else if (name === "effectProps" && node.arguments.length === 1) {
          const component = literalText(first);
          if (component !== undefined) {
            const rows = extractEffectProps(component);
            for (const path of readFiles()) this.addWatchFile(path);
            edits.push({
              at: first!.end,
              text: Promise.resolve(`, ${JSON.stringify(rows)}`),
            });
          }
        } else if (name === "demoCode" && node.arguments.length === 1) {
          const demo = literalText(first);
          if (demo !== undefined) {
            edits.push({
              at: first!.end,
              text: findDemo(demo).then(async ({ path, code }) => {
                if (path) this.addWatchFile(path);
                return `, ${JSON.stringify(await highlightCode("tsx", code))}`;
              }),
            });
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
    if (edits.length === 0) return;

    const texts = await Promise.all(edits.map((edit) => edit.text));
    let out = source;
    edits
      .map((edit, i) => ({ at: edit.at, text: texts[i]! }))
      .sort((a, b) => b.at - a.at)
      .forEach(({ at, text }) => {
        out = out.slice(0, at) + text + out.slice(at);
      });
    return { code: out, map: null };
  },
});
