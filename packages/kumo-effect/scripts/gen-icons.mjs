// Generates src/icons/phosphor/<Name>.ts from @phosphor-icons/react, the icon
// set @cloudflare/kumo uses, so icons render the same SVG markup.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../src/icons/phosphor");
const defs = join(dirname(require.resolve("@phosphor-icons/react")), "defs");

const toNode = (element) => {
  if (element == null || typeof element !== "object") return [];
  if (Array.isArray(element)) return element.flatMap(toNode);
  const { children, ...attrs } = element.props ?? {};
  if (typeof element.type !== "string") return toNode(children);
  return [[element.type, attrs, ...toNode(children)]];
};

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const names = [];
for (const file of readdirSync(defs).filter((f) => f.endsWith(".es.js"))) {
  const name = file.replace(/\.es\.js$/, "");
  const mod = await import(pathToFileURL(join(defs, file)).href);
  const weights = Object.fromEntries(
    [...mod.default.entries()].map(([weight, el]) => [weight, toNode(el)]),
  );
  names.push(name);
  writeFileSync(
    join(out, `${name}.ts`),
    `import type { IconData } from "../icon.ts";\n\nexport const ${name}Icon: IconData = ${JSON.stringify({ name, weights })};\n`,
  );
}
writeFileSync(
  join(out, "index.ts"),
  names.map((n) => `export { ${n}Icon } from "./${n}.ts";`).join("\n") + "\n",
);
console.log(`Generated ${names.length} icons in src/icons/phosphor`);
