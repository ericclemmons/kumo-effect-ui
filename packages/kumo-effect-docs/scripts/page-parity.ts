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
    // Flow's generated node ids.
    "data-node-id",
    "data-testid",
    "data-id",
  ]);
  const generated = (value: string) =>
    value.startsWith("base-ui-") || /[:_]/.test(value);
  const mapId = (v: string) =>
    ids.get(v) ?? (ids.set(v, `id${ids.size}`), `id${ids.size - 1}`);
  const unwrap = new Set(["ASTRO-ISLAND", "ASTRO-SLOT"]);
  // Attributes Effect UI and its kit write to find their own elements, as in dom-parity.
  const kitWiring = new Set([
    "data-eui",
    "data-tooltip-trigger",
    "data-dialog-trigger",
    "data-menu-trigger",
    "data-select-value",
  ]);
  const lines: string[] = [];
  // Adjacent text nodes read as one, since React splits text at each JSX
  // expression and Effect UI joins it.
  const walkChildren = (node: Node, depth: number) => {
    let text = "";
    const flush = () => {
      const trimmed = text.replace(/\s+/g, " ").trim();
      if (trimmed) lines.push(`${"  ".repeat(depth)}"${trimmed}"`);
      text = "";
    };
    node.childNodes.forEach((c) => {
      if (c.nodeType === 3) text += c.textContent;
      // React's SSR separates text with `<!-- -->`.
      else if (c.nodeType === 8) return;
      else {
        flush();
        walk(c, depth);
      }
    });
    flush();
  };
  const walk = (node: Node, depth: number) => {
    if (node.nodeType === 3) {
      // Effect UI merges adjacent text, React SSR splits it with `<!-- -->`: read a run as one node.
      let prev = node.previousSibling;
      while (prev?.nodeType === 8) prev = prev.previousSibling;
      if (prev?.nodeType === 3) return;
      let run = "";
      for (let n: Node | null = node; n && n.nodeType !== 1; n = n.nextSibling)
        if (n.nodeType === 3) run += n.textContent;
      const text = run.replace(/\s+/g, " ");
      if (text.trim()) lines.push(`${"  ".repeat(depth)}"${text.trim()}"`);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (
      ["SCRIPT", "STYLE", "LINK", "TEMPLATE", "ASTRO-DEV-TOOLBAR"].includes(
        el.tagName,
      )
    )
      return;
    // An empty toast viewport: Base UI mounts it on <body> once per provider
    // that hydrated, Effect UI in place for every provider. Shown toasts
    // still compare.
    if (
      el.hasAttribute("data-base-ui-portal") &&
      el.querySelector('[role="region"][aria-label="Notifications"]') &&
      !el.querySelector('[role="region"] > :not([aria-live])')
    )
      return;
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
      walkChildren(el, depth);
      return;
    }
    const attrs = [...el.attributes]
      .filter(
        (a) =>
          !a.name.startsWith("data-astro") &&
          !a.name.startsWith("data-combobox-") &&
          !a.name.startsWith("data-scroll-area-") &&
          !kitWiring.has(a.name),
      )
      .map((a) => {
        let value = a.value;
        if (a.name === "style")
          value = value.replace(/\s*([:;,])\s*/g, "$1").replace(/;$/, "");
        // SkeletonLine picks a random width and timing on each render.
        if (a.name === "style")
          value = value.replace(
            /(--skeleton-width|--shimmer-duration|--shimmer-delay):[^;]*/g,
            "$1:*",
          );
        // ScrollArea: the kit hides the native scrollbar inline, Base UI with
        // a class; both write their measurements in their own order. React
        // writes styles through the CSSOM, which rounds float noise.
        if (a.name === "style")
          value = value
            .split(";")
            .filter((d) => d !== "scrollbar-width:none")
            .map((d) =>
              d
                .replace(/\d+\.\d{6,}/g, (n) => String(+Number(n).toFixed(4)))
                .replace(/var\((--scroll-area-[a-z-]+),0px\)/g, "var($1)"),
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
        // SVG references (`clip-path="url(#id)"`) point at generated ids too, as in dom-parity.
        value = value.replace(/url\(#([^)]+)\)/g, (ref, id: string) =>
          generated(id) ? `url(#${mapId(id)})` : ref,
        );
        if (idLike.has(a.name) && generated(value))
          value = value.split(" ").map(mapId).join(" ");
        return `${a.name}="${value}"`;
      })
      .sort();
    lines.push(
      `${"  ".repeat(depth)}<${el.tagName.toLowerCase()} ${attrs.join(" ")}>`,
    );
    walkChildren(el, depth + 1);
  };
  walk(document.body, 0);
  return lines.join("\n");
};

const settle = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  // Hydrated: the theme toggle has left its "Select theme" placeholder.
  await page
    .waitForFunction(
      () => !document.querySelector('button[aria-label="Select theme"]'),
      undefined,
      { timeout: 60_000 },
    )
    .catch(() => undefined);
  // Astro hydrates `client:visible` demos as they scroll into view, and
  // some (CodeHighlighted) render differently once hydrated.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);
  // Scrolling lays out text that may start a font load after the first
  // `fonts.ready`; Flow re-measures its nodes in a frame once it lands.
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 2; i++)
      await new Promise((resolve) => requestAnimationFrame(resolve));
  });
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
  // Astro hydrates `client:visible` demos once they scroll into view.
  await page.evaluate(async () => {
    for (const island of document.querySelectorAll(
      "astro-island[client='visible']",
    )) {
      (island.firstElementChild ?? island).scrollIntoView();
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    scrollTo(0, 0);
  });
  // On a loaded machine an island scrolled past too fast can miss its
  // IntersectionObserver, so park on each one still unhydrated.
  const hydrated = await page.evaluate(async () => {
    const deadline = Date.now() + 60_000;
    for (;;) {
      const pending = document.querySelector<HTMLElement>(
        "astro-island[client='visible'][ssr]",
      );
      if (!pending) return true;
      if (Date.now() > deadline) return false;
      (pending.firstElementChild ?? pending).scrollIntoView({
        block: "center",
      });
      const start = Date.now();
      while (pending.hasAttribute("ssr") && Date.now() - start < 5_000)
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  await page.evaluate(() => scrollTo(0, 0));
  if (!hydrated)
    console.warn(`${url}: some client:visible demos never hydrated`);
  await settle(page);
};

/** Line diff on the longest common subsequence, so one extra line doesn't shift the rest. */
const diffLines = (a: string, b: string) => {
  const al = a.split("\n");
  const bl = b.split("\n");
  const n = al.length;
  const m = bl.length;
  const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i]![j] =
        al[i] === bl[j]
          ? lcs[i + 1]![j + 1]! + 1
          : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  const lines: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && al[i] === bl[j]) {
      i++;
      j++;
    } else if (j < m && (i === n || lcs[i]![j + 1]! >= lcs[i + 1]![j]!)) {
      lines.push(`${j}\n  + effect: ${bl[j++]}`);
    } else {
      lines.push(`${i}\n  - astro:  ${al[i++]}`);
    }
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
