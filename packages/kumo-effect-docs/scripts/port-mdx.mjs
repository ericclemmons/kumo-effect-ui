// Drafts src/pages/components/<slug>.ts from kumo-docs-astro's <slug>.mdx,
// or src/pages/guides/<name>.ts from a top-level page with `guides/<name>`,
// with Astro's own remark pipeline (MDX, GFM, smartypants), so prose matches
// the rendered page. JSX it can't translate becomes a `TODO(port)` comment;
// finish those by hand and check with `page-parity`.
//
//   node scripts/port-mdx.mjs badge banner …   # writes the pages, lists TODOs
import { execSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const docsDir = join(import.meta.dirname, "..");
const astroDir = join(docsDir, "../kumo-docs-astro");
const require = createRequire(
  createRequire(join(astroDir, "package.json")).resolve(
    "@astrojs/mdx/package.json",
  ),
);
const load = async (id) => import(require.resolve(id));
const { unified } = await load("unified");
const remarkParse = (await load("remark-parse")).default;
const remarkMdx = (await load("remark-mdx")).default;
const remarkGfm = (await load("remark-gfm")).default;
const remarkSmartypants = (await load("remark-smartypants")).default;
// @mdx-js/mdx runs this before remark plugins; it drops paragraphs that hold
// only JSX, which shifts smartypants' quote pairing across the document.
const { remarkMarkAndUnravel } = await import(
  join(
    require.resolve("@mdx-js/mdx").replace(/index\.js$/, ""),
    "lib/plugin/remark-mark-and-unravel.js",
  )
);

const q = (s) => JSON.stringify(s);
const tpl = (s) =>
  "`" + s.replace(/[`\\]/g, "\\$&").replace(/\$\{/g, "\\${") + "`";
// Evaluates a JSX attribute or text expression that is a plain literal.
const literal = (src) => {
  try {
    return new Function(`return (${src});`)();
  } catch {
    return undefined;
  }
};

const toText = (n) => n.value ?? (n.children ?? []).map(toText).join("");
const BLOCK = new Set(["p", "div", "section", "table", "ul", "ol", "pre"]);

const port = async (arg) => {
  const guide = arg.startsWith("guides/");
  const slug = guide ? arg.slice("guides/".length) : arg;
  const sourcePath = guide
    ? `src/pages/${slug}.mdx`
    : `src/pages/components/${slug}.mdx`;
  const outDir = guide ? "guides" : "components";
  const source = await readFile(join(astroDir, sourcePath), "utf8");
  const front = Object.fromEntries(
    [
      ...source
        .match(/^---\n([\s\S]*?)\n---/)[1]
        .matchAll(/^(\w+):\s*"?(.*?)"?\s*$/gm),
    ].map((m) => [m[1], m[2]]),
  );
  const processor = unified()
    .use(remarkParse)
    .use(remarkMdx)
    .use(remarkMarkAndUnravel)
    .use(remarkGfm)
    .use(remarkSmartypants);
  const tree = processor.runSync(
    processor.parse(source.replace(/^---\n[\s\S]*?\n---\n/, "")),
  );
  const todos = [];
  const demos = new Set();
  const shown = new Map();
  const used = new Set();
  const todo = (what, n) => {
    todos.push(`${what} (line ${n.position?.start.line})`);
    return `/* TODO(port): ${what} (${slug}.mdx:${n.position?.start.line}) */ null`;
  };

  const attrs = (n) => {
    const out = {};
    let style;
    for (const a of n.attributes ?? []) {
      if (a.type !== "mdxJsxAttribute") return { bad: true };
      const name = a.name === "className" ? "class" : a.name;
      if (a.value === null || a.value === undefined) out[name] = "";
      else if (typeof a.value === "string") out[name] = a.value;
      else {
        const v = literal(a.value.value);
        if (name === "style" && v && typeof v === "object") style = v;
        else if (typeof v === "string" || typeof v === "number")
          out[name] = String(v);
        else return { bad: true };
      }
    }
    return { out, style };
  };

  /** An HTML element written in JSX, as an `h.el` builder. */
  const element = (n, children) => {
    const { out, style, bad } = attrs(n);
    if (bad) return todo(`<${n.name}> with expression attributes`, n);
    let e = /^[a-z][a-z0-9]*$/.test(n.name)
      ? `h.${n.name}`
      : `h.el(${q(n.name)})`;
    if (Object.keys(out).length) e += `.attrs(${JSON.stringify(out)})`;
    if (style) e += `.style(${JSON.stringify(style)})`;
    if (children.length) e += `.children(${children.join(", ")})`;
    return e;
  };

  // Kumo components used directly in the MDX, such as `<Text>`.
  const kumo = new Set();
  const component = (n, children) => {
    const props = [];
    for (const a of n.attributes ?? []) {
      if (a.type !== "mdxJsxAttribute") return todo(`<${n.name}> spread`, n);
      const value =
        a.value === null || a.value === undefined
          ? true
          : typeof a.value === "string"
            ? a.value
            : literal(a.value.value);
      if (value === undefined) return todo(`<${n.name} ${a.name}={…}>`, n);
      props.push(
        `${JSON.stringify(a.name === "class" ? "className" : a.name)}: ${JSON.stringify(value)}`,
      );
    }
    if (children.length) props.push(`children: [${children.join(", ")}]`);
    kumo.add(n.name.split(".")[0]);
    return `${n.name}(h, { ${props.join(", ")} })`;
  };
  const KUMO = new Set([
    "Text",
    "Link",
    "Badge",
    "Banner",
    "Code",
    "Meter",
    "Empty",
    "LayerCard",
    "Flow",
    "Collapsible",
    "ClipboardText",
    "InlineCopyText",
    "CloudflareLogo",
    "SkeletonLine",
    "ButtonGroup",
    "Toolbar",
    "Button",
    "LinkButton",
    "Loader",
  ]);
  const isKumo = (name) => KUMO.has((name ?? "").split(".")[0]);

  const inline = (nodes) =>
    nodes
      .map((n) => {
        switch (n.type) {
          case "text":
            return q(n.value);
          case "inlineCode":
            return `h.code(${q(n.value)})`;
          case "strong":
            return `h.strong.children(${inline(n.children).join(", ")})`;
          case "emphasis":
            return `h.em.children(${inline(n.children).join(", ")})`;
          case "link":
            return `h.a.attr("href", ${q(n.url)}).children(${inline(n.children).join(", ")})`;
          case "break":
            return `h.br`;
          case "mdxTextExpression": {
            if (n.value.trim().startsWith("/*")) return null;
            const v = literal(n.value);
            return typeof v === "string" ? q(v) : todo(`{${n.value}}`, n);
          }
          case "mdxJsxTextElement":
            if (/^[a-z]/.test(n.name ?? ""))
              return element(n, inline(n.children));
            if (isKumo(n.name)) return component(n, inline(n.children));
            return todo(`inline <${n.name}>`, n);
          default:
            return todo(`inline ${n.type}`, n);
        }
      })
      .filter((x) => x !== null);

  const flow = (nodes) =>
    nodes.flatMap((n) => {
      switch (n.type) {
        case "yaml":
        case "mdxjsEsm":
          return [];
        case "thematicBreak":
          return ["h.hr"];
        case "mdxFlowExpression": {
          if (n.value.trim().startsWith("/*")) return [];
          const v = literal(n.value);
          return [typeof v === "string" ? q(v) : todo(`{${n.value}}`, n)];
        }
        case "heading":
          if (n.depth >= 2 && n.depth <= 4)
            return [
              `d.h${n.depth}(${q(n.children.map((c) => (c.type === "inlineCode" ? "`" + c.value + "`" : toText(c))).join(""))})`,
            ];
          return [todo(`h${n.depth}`, n)];
        case "paragraph": {
          // MDX unravels a paragraph that holds only JSX and whitespace.
          const unravel = n.children.every(
            (c) =>
              c.type === "mdxJsxTextElement" ||
              c.type === "mdxTextExpression" ||
              (c.type === "text" && !c.value.trim()),
          );
          if (unravel)
            return inline(n.children.filter((c) => c.type !== "text"));
          return [`h.p.children(${inline(n.children).join(", ")})`];
        }
        case "blockquote":
          return [`h.blockquote.children(${flow(n.children).join(", ")})`];
        case "code":
          return [`d.code(highlight(${q(n.lang ?? "txt")}, ${tpl(n.value)}))`];
        case "list": {
          const tag = n.ordered ? "h.ol" : "h.ul";
          const items = n.children.map((li) => {
            const kids = li.spread
              ? flow(li.children)
              : li.children.flatMap((c) =>
                  c.type === "paragraph" ? inline(c.children) : flow([c]),
                );
            return `h.li.children(${kids.join(", ")})`;
          });
          return [`${tag}.children(${items.join(", ")})`];
        }
        case "table": {
          const cell = (tag, align) => (c) =>
            `h.${tag}${align ? `.attr("align", ${q(align)})` : ""}.children(${inline(c.children).join(", ")})`;
          const [head, ...rows] = n.children;
          const row = (tag) => (r) =>
            `h.tr.children(${r.children.map((c, i) => cell(tag, n.align?.[i])(c)).join(", ")})`;
          return [
            `h.table.children(h.thead.children(${row("th")(head)}), h.tbody.children(${rows.map(row("td")).join(", ")}))`,
          ];
        }
        case "mdxJsxFlowElement":
          return jsxFlow(n);
        // Unraveled phrasing directly inside a JSX element, such as `<td>`.
        case "text":
        case "inlineCode":
        case "strong":
        case "emphasis":
        case "link":
        case "break":
        case "mdxJsxTextElement":
        case "mdxTextExpression":
          return inline([n]);
        default:
          return [todo(n.type, n)];
      }
    });

  const jsxFlow = (n) => {
    const attr = (name) => n.attributes?.find((a) => a.name === name)?.value;
    switch (n.name) {
      case "ComponentSection":
        used.add("ComponentSection");
        return [`ComponentSection(h, [${flow(n.children).join(", ")}])`];
      case "ComponentExample": {
        used.add("ComponentExample");
        const demo = attr("demo");
        const child = n.children.find((c) => c.type === "mdxJsxFlowElement");
        if (child?.name !== demo)
          return [todo(`ComponentExample ${demo} renders <${child?.name}>`, n)];
        const seen = (shown.get(demo) ?? 0) + 1;
        shown.set(demo, seen);
        demos.add(demo);
        const vr = ["vrSection", "vrTitle"]
          .filter((a) => attr(a))
          .map((a) => `${a}: ${q(attr(a))}, `)
          .join("");
        const key = seen > 1 ? `key: ${q(`${demo}-${seen}`)}, ` : "";
        return [
          `ComponentExample(h, { code: demoCode(${q(demo)}), ${vr}${key}children: [${demo}(h)] })`,
        ];
      }
      case "PropsTable": {
        used.add("PropsTable");
        const props = [];
        for (const a of n.attributes ?? []) {
          const value =
            a.value === null
              ? true
              : typeof a.value === "string"
                ? a.value
                : literal(a.value.value);
          if (value === undefined) return [todo(`PropsTable ${a.name}`, n)];
          props.push(`${a.name}: ${JSON.stringify(value)}`);
        }
        return [`PropsTable(h, { ${props.join(", ")} })`];
      }
      case "KeyboardShortcuts": {
        used.add("KeyboardShortcuts");
        const v = literal(attr("shortcuts")?.value ?? "");
        if (!Array.isArray(v)) return [todo("KeyboardShortcuts shortcuts", n)];
        return [`KeyboardShortcuts(h, { shortcuts: ${JSON.stringify(v)} })`];
      }
      case "CodeBlock": {
        used.add("CodeBlock");
        const code = attr("code");
        const value =
          typeof code === "string" ? code : literal(code?.value ?? "");
        if (typeof value !== "string") return [todo("CodeBlock code", n)];
        return [
          `CodeBlock(h, { code: highlight(${q(attr("lang") ?? "tsx")}, ${tpl(value)}) })`,
        ];
      }
      case "p": {
        // `<p>` around a Markdown paragraph renders `<p><p>…</p></p>`, which
        // the browser splits; on one line MDX keeps the text inline.
        const oneLine = n.position.start.line === n.position.end.line;
        if (oneLine || !n.children.some((c) => c.type === "paragraph"))
          return [
            element(
              n,
              inline(
                n.children.flatMap((c) =>
                  c.type === "paragraph" ? c.children : [c],
                ),
              ),
            ),
          ];
        return [element(n, []), ...flow(n.children), "h.p"];
      }
    }
    if (/^[a-z]/.test(n.name ?? "")) return [element(n, flow(n.children))];
    // `<Text>` renders a `<p>`; a Markdown paragraph inside it makes the
    // browser close that `<p>` early and leave an empty one after.
    if (
      n.name === "Text" &&
      !n.attributes?.some((a) => a.name === "as") &&
      n.children.some((c) => c.type === "paragraph")
    )
      return [
        component({ ...n, children: [] }, []),
        ...flow(n.children),
        "h.p",
      ];
    if (isKumo(n.name)) return [component(n, flow(n.children))];
    if (n.name === "Callout") {
      used.add("Callout");
      const out = component(n, flow(n.children));
      kumo.delete("Callout");
      return [out];
    }
    // A demo rendered without ComponentExample.
    if (/Demo$/.test(n.name ?? "")) {
      demos.add(n.name);
      return [`${n.name}(h)`];
    }
    return [todo(`<${n.name}>`, n)];
  };

  let body = flow(tree.children);
  // A demo exported as an `Html.component` takes props.
  for (const demo of demos) {
    const isComponent = execSync(
      `grep -l "export const ${demo} = Html.component" src/demos/*.ts || true`,
      { cwd: docsDir },
    )
      .toString()
      .trim();
    if (isComponent)
      body = body.map((line) =>
        line.replaceAll(`${demo}(h)`, `${demo}(h, {})`),
      );
  }
  const demoFiles = new Map();
  for (const demo of demos) {
    const file = execSync(
      `grep -l "export const ${demo} " src/demos/*.ts || true`,
      { cwd: docsDir },
    )
      .toString()
      .trim()
      .split("\n")[0];
    if (!file) todos.push(`demo ${demo} not ported`);
    const key = file ? file.replace("src/demos/", "") : "MISSING.ts";
    demoFiles.set(key, [...(demoFiles.get(key) ?? []), demo]);
  }
  const fromExample = ["ComponentExample", "ComponentSection"].filter((x) =>
    used.has(x),
  );
  const imports = [
    kumo.size
      ? `import { ${[...kumo].sort().join(", ")} } from "@kumo-effect/kumo";`
      : null,
    used.has("Callout")
      ? `import { Callout } from "../../components/docs/Callout.ts";`
      : null,
    used.has("CodeBlock")
      ? `import { CodeBlock } from "../../components/docs/CodeBlock.ts";`
      : null,
    fromExample.length
      ? `import { ${fromExample.join(", ")} } from "../../components/docs/ComponentExample.ts";`
      : null,
    used.has("KeyboardShortcuts")
      ? `import { KeyboardShortcuts } from "../../components/docs/KeyboardShortcuts.ts";`
      : null,
    used.has("PropsTable")
      ? `import { PropsTable } from "../../components/docs/PropsTable.ts";`
      : null,
    ...[...demoFiles].map(
      ([file, names]) =>
        `import { ${names.sort().join(", ")} } from "../../demos/${file}";`,
    ),
    (() => {
      const text = body.join(" ");
      const names = ["demoCode", "highlight"].filter((x) =>
        text.includes(`${x}(`),
      );
      return names.length
        ? `import { ${names.join(", ")} } from "../../lib/highlight.ts";`
        : null;
    })(),
    `import { definePage } from "../../lib/page.ts";`,
  ].filter(Boolean);
  const out = `// Port of kumo-docs-astro/${sourcePath} (drafted by scripts/port-mdx.mjs).
${imports.join("\n")}

export default definePage({
  slug: ${q(slug)},
  title: ${q(front.title)},
  description: ${q(front.description)},
${front.sourceFile ? `  sourceFile: ${q(front.sourceFile)},\n` : ""}${front.baseUIComponent ? `  baseUIComponent: ${q(front.baseUIComponent)},\n` : ""}  content: (d) => {
    const { h } = d;
    return [${body.join(", ")}];
  },
});
`;
  await mkdir(join(docsDir, `src/pages/${outDir}`), { recursive: true });
  await writeFile(join(docsDir, `src/pages/${outDir}/${slug}.ts`), out);
  console.log(`${slug}: ${todos.length ? todos.join("; ") : "ok"}`);
};

for (const slug of process.argv.slice(2)) await port(slug);
