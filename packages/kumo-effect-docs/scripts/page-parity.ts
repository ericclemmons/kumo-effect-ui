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

// Unwraps framework containers and drops what isn't rendered content.
const canonicalBody = () => {
  const ids = new Map<string, string>();
  const idLike = new Set([
    "id",
    "aria-describedby",
    "aria-labelledby",
    "aria-controls",
    "for",
    "data-id",
  ]);
  const unwrap = new Set(["ASTRO-ISLAND", "ASTRO-SLOT"]);
  // Attributes Effect UI and its kit write to find their own elements, as in dom-parity.
  const kitWiring = new Set([
    "data-eui",
    "data-tooltip-trigger",
    "data-dialog-trigger",
    "data-menu-trigger",
  ]);
  const lines: string[] = [];
  const walk = (node: Node, depth: number) => {
    if (node.nodeType === 3) {
      // React keeps adjacent strings as separate text nodes (with a comment
      // between them on the server); Effect UI joins them. Read a run as one.
      const isText = (n: Node | null) => n?.nodeType === 3 || n?.nodeType === 8;
      let before = node.previousSibling;
      while (before?.nodeType === 8) before = before.previousSibling;
      if (before?.nodeType === 3) return;
      let run = "";
      for (let n: Node | null = node; isText(n); n = n!.nextSibling)
        if (n!.nodeType === 3) run += n!.textContent;
      const text = run.replace(/\s+/g, " ");
      if (text.trim()) lines.push(`${"  ".repeat(depth)}"${text.trim()}"`);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (["SCRIPT", "STYLE", "LINK", "TEMPLATE"].includes(el.tagName)) return;
    // BrowserRouter's route announcer; Astro's ClientRouter adds its own only after a navigation.
    if (
      el.parentElement === document.body &&
      el.getAttribute("aria-live") === "polite"
    )
      return;
    if (
      unwrap.has(el.tagName) ||
      // Overlays wrap trigger and portal in a `display: contents` span,
      // which kumo-effect's dom-parity unwraps too.
      el.hasAttribute("data-kumo-fragment") ||
      (el.id === "app" && el.getAttribute("style") === "display: contents")
    ) {
      el.childNodes.forEach((c) => walk(c, depth));
      return;
    }
    const attrs = [...el.attributes]
      .filter(
        (a) =>
          !a.name.startsWith("data-astro") &&
          !a.name.startsWith("data-scroll-area-") &&
          !kitWiring.has(a.name),
      )
      .map((a) => {
        let value = a.value;
        if (a.name === "style")
          value = value
            .replace(/\s*([:;,])\s*/g, "$1")
            .replace(/;$/, "")
            // SkeletonLine draws these at random, on both sides.
            .replace(
              /(--skeleton-width|--shimmer-duration|--shimmer-delay):[^;]*/g,
              "$1:*",
            )
            // The kit hides ScrollArea's native scrollbar inline, Base UI
            // with a class, and writes its measurements in another order.
            .split(";")
            .filter((d) => d !== "scrollbar-width:none")
            // Float noise: ScrollArea's thumb maths, and React writes styles
            // through the CSSOM, which rounds `11.200000000000001px`.
            .map((d) =>
              d.replace(/\d+\.\d{6,}/g, (n) => String(+Number(n).toFixed(4))),
            )
            .map((d) =>
              d.replace(/var\((--scroll-area-[a-z-]+),0px\)/g, "var($1)"),
            )
            .sort()
            .join(";");
        if (a.name === "class")
          value = value
            .trim()
            .replace(/\s+/g, " ")
            .replace(/\s*\bbase-ui-disable-scrollbar\b/, "");
        // Base UI's ScrollArea suffixes its id.
        if (a.name === "data-id")
          value = value.replace(/-(viewport|scrollbar)$/, "");
        if (
          (idLike.has(a.name) && value.startsWith("base-ui-")) ||
          (idLike.has(a.name) && /[:_]/.test(value))
        )
          value = value
            .split(" ")
            .map(
              (v) =>
                ids.get(v) ??
                (ids.set(v, `id${ids.size}`), `id${ids.size - 1}`),
            )
            .join(" ");
        return `${a.name}="${value}"`;
      })
      .sort();
    lines.push(
      `${"  ".repeat(depth)}<${el.tagName.toLowerCase()} ${attrs.join(" ")}>`,
    );
    el.childNodes.forEach((c) => walk(c, depth + 1));
  };
  walk(document.body, 0);
  return lines.join("\n");
};

const settle = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  // Astro hydrates `client:visible` demos once they scroll into view; the
  // Effect UI docs hydrate the whole page. Scroll through so both have.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
      scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    // Astro removes `ssr` from an island once it has hydrated.
    for (let i = 0; i < 200 && document.querySelector("astro-island[ssr]"); i++)
      await new Promise((resolve) => setTimeout(resolve, 100));
    // Let the table of contents' scroll spy settle on both sides.
    await new Promise((resolve) => setTimeout(resolve, 500));
    scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);
  // Playwright's `animations: "disabled"` skips SMIL, so Loader spinners
  // would differ by load time.
  await page.evaluate(() =>
    document.querySelectorAll("svg").forEach((svg) => {
      svg.pauseAnimations();
      svg.setCurrentTime(0);
    }),
  );
};

const open = async (page: Page, url: string, theme: string) => {
  await page.addInitScript(
    (theme) => localStorage.setItem("theme", theme),
    theme,
  );
  // tsx (esbuild keepNames) wraps functions passed to `evaluate` in `__name`.
  await page.addInitScript("window.__name = (f) => f");
  await page.goto(url, { waitUntil: "load", timeout: 180_000 });
  await settle(page);
};

const diffLines = (a: string, b: string) => {
  const al = a.split("\n");
  const bl = b.split("\n");
  const lines: string[] = [];
  for (let i = 0; i < Math.max(al.length, bl.length); i++) {
    if (al[i] !== bl[i])
      lines.push(
        `${i}\n  - astro:  ${al[i] ?? ""}\n  + effect: ${bl[i] ?? ""}`,
      );
  }
  return lines;
};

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
      if (theme === "light" && width === 1440) {
        const [domA, domB] = await Promise.all([
          a.evaluate(canonicalBody),
          b.evaluate(canonicalBody),
        ]);
        const diff = diffLines(domA, domB);
        await writeFile(join(out, `${slug}.dom.diff`), diff.join("\n"));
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
