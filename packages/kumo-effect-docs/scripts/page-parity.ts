// Compares docs routes against kumo-docs-astro, after hydration, in a real
// browser: canonical DOM of <body> and full-page screenshots.
//
//   pnpm --filter @cloudflare/kumo-docs-astro dev        # :4321
//   pnpm --filter @kumo-effect/docs dev                  # :4400
//   pnpm --filter @kumo-effect/docs page-parity [route…] [--astro URL] [--effect URL] [--dom-only]
//
// Diff images and DOM diffs go to packages/kumo-effect-docs/.parity/.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import { chromium, type Page } from "playwright";
import {
  blankEffectOnlyPages,
  canonicalBody,
  diffLines,
  open,
} from "./page-parity-lib.ts";
import { PNG } from "pngjs";

const args = process.argv.slice(2);
const flag = (name: string, fallback: string) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args.splice(i, 2)[1]!;
};
const astro = flag("--astro", "http://localhost:4321");
const effect = flag("--effect", "http://localhost:4400");
const domOnly = args.includes("--dom-only");
const routes = args.filter((a) => !a.startsWith("--"));
if (routes.length === 0) routes.push("/", "/components/button", "/404");

const out = join(import.meta.dirname, "../.parity");
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const summary: string[] = [];
for (const route of routes) {
  const slug =
    route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "_");
  for (const theme of ["light", "dark"] as const) {
    for (const width of domOnly ? [1440] : [1440, 390]) {
      const pages = await Promise.all(
        [astro, effect].map(async (base) => {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            deviceScaleFactor: 1,
          });
          const page = await context.newPage();
          await open(page, base + route, theme);
          return page;
        }),
      );
      const [a, b] = pages as [Page, Page];
      const name = `${slug}-${theme}-${width}`;
      // Effect UI code samples, props tables and prose differ on purpose.
      const unmatched = await blankEffectOnlyPages(a, b);
      if (unmatched.length > 0)
        summary.push(
          `${route} ${theme} ${width}: no kumo-ui.com match for Effect-only ${unmatched.map((u) => `${u.signature} #${u.nth} after #${u.heading}`).join(", ")}`,
        );
      if (theme === "light" && width === 1440) {
        const [domA, domB] = await Promise.all([
          a.evaluate(canonicalBody),
          b.evaluate(canonicalBody),
        ]);
        const diff = diffLines(domA, domB);
        await writeFile(join(out, `${slug}.dom.diff`), diff.join("\n"));
        await writeFile(join(out, `${slug}.astro.dom`), domA);
        await writeFile(join(out, `${slug}.effect.dom`), domB);
        summary.push(
          `${route} DOM: ${diff.length === 0 ? "identical" : `${diff.length} differing lines (.parity/${slug}.dom.diff)`}`,
        );
      }
      if (!domOnly) {
        const [shotA, shotB] = await Promise.all([
          a.screenshot({
            fullPage: true,
            animations: "disabled",
            caret: "hide",
          }),
          b.screenshot({
            fullPage: true,
            animations: "disabled",
            caret: "hide",
          }),
        ]);
        const imgA = PNG.sync.read(shotA);
        const imgB = PNG.sync.read(shotB);
        const w = Math.max(imgA.width, imgB.width);
        const h = Math.max(imgA.height, imgB.height);
        const pad = (img: PNG) => {
          const padded = new PNG({ width: w, height: h });
          PNG.bitblt(img, padded, 0, 0, img.width, img.height, 0, 0);
          return padded;
        };
        const diff = new PNG({ width: w, height: h });
        const changed = pixelmatch(
          pad(imgA).data,
          pad(imgB).data,
          diff.data,
          w,
          h,
          { threshold: 0.1 },
        );
        await writeFile(join(out, `${name}.astro.png`), shotA);
        await writeFile(join(out, `${name}.effect.png`), shotB);
        await writeFile(join(out, `${name}.diff.png`), PNG.sync.write(diff));
        const size =
          imgA.height === imgB.height
            ? ""
            : ` (heights ${imgA.height} vs ${imgB.height})`;
        summary.push(
          `${route} ${theme} ${width}: ${changed} px differ (${((changed / (w * h)) * 100).toFixed(3)}%)${size}`,
        );
      }
      await Promise.all(pages.map((p) => p.context().close()));
    }
  }
}
await browser.close();
console.log(summary.join("\n"));
