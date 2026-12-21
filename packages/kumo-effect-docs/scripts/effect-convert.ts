// The mechanical half of EFFECT_DOCS.md for one page:
//   tsx scripts/effect-convert.ts src/pages/components/badge.ts [--write]
// demoCode → effectDemoCode (when src/demos has the demo), PropsTable gets
// `effect: effectProps(…)` (when the component's props can be read), and the
// Barrel/Granular install imports become Effect UI imports. Prints what's left
// for a person: snippets still in React, demos or props it couldn't convert.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { extractEffectProps } from "../plugins/effect-props.ts";

const [path, flag] = process.argv.slice(2);
if (!path) throw new Error("usage: effect-convert.ts <page.ts> [--write]");
let src = readFileSync(path, "utf8");
const left: string[] = [];

const demosDir = resolve(import.meta.dirname, "../src/demos");
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? walk(join(dir, e.name))
      : e.name.endsWith(".ts")
        ? [join(dir, e.name)]
        : [],
  );
const demoSource = walk(demosDir)
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

src = src.replace(/(?<![\w.])demoCode\("(\w+)"\)/g, (all, name: string) => {
  if (new RegExp(`export const ${name}\\b`).test(demoSource))
    return `effectDemoCode("${name}")`;
  left.push(`demo ${name}: no export const in src/demos`);
  return all;
});

src = src.replace(
  /PropsTable\(h, \{(\s*)component: "([\w.]+)",?/g,
  (all, space: string, name: string) => {
    try {
      const rows = extractEffectProps(name);
      return `PropsTable(h, {${space}component: "${name}",${space}effect: effectProps("${name}"),`;
    } catch (error) {
      left.push(`props ${name}: ${(error as Error).message}`);
      return all;
    }
  },
);

// Install imports: `import { X } from "@cloudflare/kumo";` and its granular path.
src = src.replace(
  /highlight\(\s*"tsx",\s*`import \{ ([\w, ]+) \} from "@cloudflare\/kumo(\/components\/[\w-]+)?";`,?\s*\)/g,
  (_, names: string, granular?: string) =>
    granular
      ? `effectCode(highlight("ts", \`// @ericclemmons/kumo-effect-ui has one entry point for components.\nimport { ${names} } from "@kumo-effect/kumo";\`))`
      : `effectCode(highlight("ts", \`import { ${names} } from "@kumo-effect/kumo";\`))`,
);

const uses = (name: string) => new RegExp(`(?<![\\w.])${name}\\(`).test(src);
const need = ["effectDemoCode", "effectCode"].filter(uses);
if (need.length) {
  src = src.replace(
    /import \{([^}]*)\} from "\.\.\/\.\.\/lib\/highlight\.ts";/,
    (_, names: string) => {
      const all = new Set(
        names
          .split(",")
          .map((n) => n.trim())
          .filter(Boolean),
      );
      for (const n of need) all.add(n);
      if (!uses("demoCode")) all.delete("demoCode");
      return `import { ${[...all].sort().join(", ")} } from "../../lib/highlight.ts";`;
    },
  );
}
if (uses("effectProps") && !src.includes("effectProps }"))
  src = src.replace(
    /(import [^;]*from "\.\.\/\.\.\/lib\/highlight\.ts";)/,
    `import { effectProps } from "../../lib/component-registry.ts";\n$1`,
  );

for (const m of src.matchAll(
  /(?<!effectCode\(\s*)highlight\(\s*"(tsx|jsx|ts|js)"/g,
)) {
  const line = src.slice(0, m.index).split("\n").length;
  left.push(
    `snippet line ${line}: still React (wrap in effectCode and rewrite)`,
  );
}
for (const m of src.matchAll(/(?<![\w.])demoCode\("(\w+)"/g))
  left.push(`demo ${m[1]} still React`);

if (flag === "--write") writeFileSync(path, src);
console.log(`${path}\n${left.map((l) => `  ${l}`).join("\n") || "  done"}`);
