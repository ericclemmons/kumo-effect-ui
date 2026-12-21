// Docs-page parity for the Vitest suite (test/docs.ts): kumo-docs-astro against
// the Effect UI docs site, with page-parity's own checks. Runs in Node: the
// global setup starts both docs servers from this checkout, and the commands
// open each route in fresh browser contexts of the Vitest browser.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import pixelmatch from "pixelmatch";
import type { Page } from "playwright";
import { PNG } from "pngjs";
import type { BrowserCommand } from "vite-plus/test/node";
import {
  blankEffectOnlyPages,
  canonicalBody,
  diffLines,
  open,
  PARITY_NOW,
} from "../../kumo-effect-docs/scripts/page-parity-lib.ts";
import { PACKAGE_DIR } from "./paths.ts";

const PACKAGES = path.join(PACKAGE_DIR, "..");
const PAGES = path.join(PACKAGES, "kumo-docs-astro", "src", "pages");

/** Every kumo-docs-astro page route, from its pages directory. */
export function docsRoutes(): string[] {
  const routes: string[] = [];
  const walk = (dir: string, prefix: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!["api", "tests"].includes(entry.name))
          walk(path.join(dir, entry.name), `${prefix}/${entry.name}`);
        continue;
      }
      const match = /^(.+)\.(astro|mdx|md)$/.exec(entry.name);
      if (!match) continue;
      const name = match[1]!;
      if (name === "index" || name.startsWith("[..."))
        routes.push(prefix || "/");
      else routes.push(`${prefix}/${name}`);
    }
  };
  walk(PAGES, "");
  return routes.sort();
}

/** Whether this run includes docs: no filter, or `docs` / a `/route` in it. */
export function docsWanted(filter = process.env.PARITY_COMPONENTS ?? "") {
  const wanted = filter
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  return (
    !wanted.length || wanted.some((w) => w === "docs" || w.startsWith("/"))
  );
}

const SITES = {
  astro: {
    env: "PARITY_DOCS_ASTRO",
    port: 51321,
    cwd: path.join(PACKAGES, "kumo-docs-astro"),
    args: (port: number) => [
      "exec",
      "astro",
      "dev",
      // Astro 7 backgrounds itself when it detects an agent, out of reach of
      // teardown; --ignore-lock keeps it a foreground child.
      "--ignore-lock",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
    ],
  },
  effect: {
    env: "PARITY_DOCS_EFFECT",
    port: 51400,
    cwd: path.join(PACKAGES, "kumo-effect-docs"),
    args: (port: number) => [
      "exec",
      "vp",
      "dev",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
    ],
  },
} as const;

async function up(url: string) {
  try {
    // A real docs page, not just an answering port: astro can 404 every route.
    const res = await fetch(`${url}/components/button`, {
      signal: AbortSignal.timeout(30_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * The servers must not inherit Vitest's environment: Astro and Vite change
 * behaviour under VITEST / NODE_ENV=test (the first runner pass got an astro
 * that answered every route with "Cannot GET").
 */
const serverEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) =>
        !/^(VITEST|VITE_|__VITEST|TEST$|NODE_ENV$|NODE_OPTIONS$|PARITY_)/.test(
          key,
        ),
    ),
  );

/**
 * Vitest global setup: start both docs dev servers from this checkout (so the
 * pages match the commit under test), unless PARITY_DOCS_ASTRO / PARITY_DOCS_EFFECT
 * point at running ones. Skipped when the run filters to components only.
 */
export default async function setup() {
  // Results of shards that no longer exist (`Button.2.json`, `docs.2.json`
  // after going from 3 to 2 shards) would read as current to agents.
  const tests = fs.readdirSync(path.join(PACKAGE_DIR, "test"));
  const shards = (kind: string) =>
    tests.filter((f) => f.startsWith(`${kind}.shard-`)).length;
  const counts = { parity: shards("parity"), docs: shards("docs") };
  const results = path.join(PACKAGE_DIR, ".vitest-parity");
  if (fs.existsSync(results))
    for (const f of fs.readdirSync(results)) {
      // <Component>.<n>.json from component shards, docs.<n>.json from docs shards.
      const match = /^(?:([A-Z]\w*)|docs)\.(\d+)\.json$/.exec(f);
      if (!match) continue;
      const count = match[1] ? counts.parity : counts.docs;
      if (Number(match[2]) >= count)
        fs.rmSync(path.join(results, f), { force: true });
    }
  if (!docsWanted()) return;
  // kumo-docs-astro imports this generated, gitignored file: without it every
  // page fails with FailedToLoadModuleSSR. A fresh checkout doesn't have it.
  if (
    !fs.existsSync(path.join(PACKAGES, "kumo", "ai", "component-registry.json"))
  ) {
    const { status } = spawnSync(
      "pnpm",
      ["--filter", "@cloudflare/kumo", "codegen:registry"],
      { cwd: PACKAGES, stdio: "inherit", env: serverEnv() },
    );
    if (status)
      throw new Error("pnpm --filter @cloudflare/kumo codegen:registry failed");
  }
  const children: ChildProcess[] = [];
  await Promise.all(
    Object.values(SITES).map(async (site) => {
      if (process.env[site.env]) return;
      const url = `http://127.0.0.1:${site.port}`;
      if (!(await up(url))) {
        // Server output, for when a docs server misbehaves.
        fs.mkdirSync(path.join(PACKAGE_DIR, ".cache"), { recursive: true });
        const log = fs.openSync(
          path.join(PACKAGE_DIR, ".cache", `docs-server-${site.port}.log`),
          "w",
        );
        const child = spawn("pnpm", site.args(site.port), {
          cwd: site.cwd,
          stdio: ["ignore", log, log],
          detached: true,
          env: {
            ...serverEnv(),
            KUMO_DOCS_NOW: PARITY_NOW,
            // Server-rendered randoms from one seeded sequence per page request.
            // Not Vitest's own NODE_OPTIONS: serverEnv() drops them on purpose.
            NODE_OPTIONS: `--import=${pathToFileURL(path.join(PACKAGES, "kumo-effect-docs/scripts/seeded-random.mjs")).href}`,
          },
        });
        children.push(child);
        const deadline = Date.now() + 300_000;
        while (!(await up(url))) {
          if (child.exitCode !== null || Date.now() > deadline)
            throw new Error(
              `docs server in ${site.cwd} didn't serve ${url}/components/button (log: .cache/docs-server-${site.port}.log)`,
            );
          await new Promise((resolve) => setTimeout(resolve, 1_000));
        }
      }
      process.env[site.env] = url;
    }),
  );
  return () => {
    for (const child of children)
      try {
        process.kill(-child.pid!);
      } catch {
        // already gone
      }
  };
}

export interface DocsPageResult {
  /** Canonical-DOM line diff (light, 1440 px only, as page-parity does). */
  domDiff?: string[];
  diffPixels: number;
  heights: [number, number];
  /** Per side [astro, effect]: what was still scrolled after settling, reset before capture. */
  scrolled?: [string[], string[]];
  /**
   * Per side: IntersectionObserver activity on #page-header (StickyDocHeader's
   * title): each observer's rootMargin when created and each callback entry,
   * in ms since navigation. Failing pages only, in the docs JSON.
   */
  observers?: [string[], string[]];
  /** Effect-only elements with no counterpart on kumo-ui.com (left as they are). */
  effectOnlyUnmatched?: number;
  /** Base64 PNGs, only when the pixels differ: astro, effect, diff. */
  images?: [string, string, string];
}

const docsPage: BrowserCommand<
  [route: string, theme: "light" | "dark", width: number]
> = async (ctx, route, theme, width) => {
  const browser = ctx.context.browser()!;
  const pages = await Promise.all(
    [process.env.PARITY_DOCS_ASTRO, process.env.PARITY_DOCS_EFFECT].map(
      async (base) => {
        if (!base) throw new Error("docs servers aren't running");
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          deviceScaleFactor: 1,
        });
        const page = await context.newPage();
        // Media query and font-set listeners also see the capture's resizes
        // (fonts go back to "loading" until loadingdone, and Flow lays out
        // again on it): held while __parityFrozen, like the observers below.
        await page.addInitScript(`(() => {
          const map = new WeakMap();
          const wrap = (l) => {
            if (!l) return l;
            let f = map.get(l);
            if (!f) {
              f = function (e) {
                if (window.__parityFrozen) return;
                return typeof l === "function" ? l.call(this, e) : l.handleEvent(e);
              };
              map.set(l, f);
            }
            return f;
          };
          for (const p of [MediaQueryList.prototype, FontFaceSet.prototype]) {
            const add = p.addEventListener, remove = p.removeEventListener;
            p.addEventListener = function (t, l, o) { return add.call(this, t, wrap(l), o); };
            p.removeEventListener = function (t, l, o) { return remove.call(this, t, (l && map.get(l)) || l, o); };
          }
          const p = MediaQueryList.prototype;
          const addListener = p.addListener, removeListener = p.removeListener;
          p.addListener = function (l) { return addListener.call(this, wrap(l)); };
          p.removeListener = function (l) { return removeListener.call(this, (l && map.get(l)) || l); };
        })()`);
        // Log IntersectionObserver use on #page-header, for the sticky title.
        // (`__name`: a keepNames transpile may wrap the class below; open()
        // defines it too, but only after this script.)
        await page.addInitScript("window.__name ||= (f) => f");
        await page.addInitScript(() => {
          const log: string[] = [];
          Object.assign(window, { __parityObservers: log });
          const Native = window.IntersectionObserver;
          const ms = () => Math.round(performance.now());
          window.IntersectionObserver = class extends Native {
            constructor(
              callback: IntersectionObserverCallback,
              options?: IntersectionObserverInit,
            ) {
              const margin = options?.rootMargin ?? "";
              super((entries, observer) => {
                for (const e of entries)
                  if (e.target.id === "page-header" && log.length < 100)
                    log.push(
                      `${ms()}ms callback rootMargin=${margin} intersecting=${e.isIntersecting} targetTop=${Math.round(e.boundingClientRect.top)} targetBottom=${Math.round(e.boundingClientRect.bottom)} rootTop=${Math.round(e.rootBounds?.top ?? -1)} scrollY=${Math.round(scrollY)}`,
                    );
                // Frozen for the capture: the full-page screenshot grows the
                // viewport, and the relayout would report #page-header out of
                // view for a moment and start the sticky title's fade.
                if (
                  !(window as unknown as { __parityFrozen?: boolean })
                    .__parityFrozen
                )
                  callback(entries, observer);
              }, options);
              this.margin = margin;
            }
            margin: string;
            override observe(target: Element) {
              if (target.id === "page-header" && log.length < 100)
                log.push(
                  `${ms()}ms observe rootMargin=${this.margin} targetTop=${Math.round(target.getBoundingClientRect().top)} scrollY=${Math.round(scrollY)} stylesheets=${document.styleSheets.length} fonts=${document.fonts.status}`,
                );
              super.observe(target);
            }
          };
          // The capture also shrinks the window and grows it back: hold every
          // other layout signal measuring components (Flow, the Tabs
          // indicator, charts) react to, the same way on both sides.
          const frozen = () =>
            (window as unknown as { __parityFrozen?: boolean }).__parityFrozen;
          const NativeResize = window.ResizeObserver;
          window.ResizeObserver = class extends NativeResize {
            constructor(callback: ResizeObserverCallback) {
              super((entries, observer) => {
                if (!frozen()) callback(entries, observer);
              });
            }
          };
          // First listener on window, so it runs before the page's own.
          window.addEventListener(
            "resize",
            (event) => {
              if (frozen()) event.stopImmediatePropagation();
            },
            true,
          );
        });
        await open(page, base + route, theme);
        return page;
      },
    ),
  );
  const [a, b] = pages as [Page, Page];
  try {
    const result: DocsPageResult = { diffPixels: 0, heights: [0, 0] };
    // Scroll-driven state (StickyDocHeader's IntersectionObserver on
    // #page-header shows the sticky title once it scrolls away) must reflect
    // the top of the page on both sides: put the window and every scrolled
    // element back at 0, let IntersectionObserver deliver (it reports in a
    // rendering step), React re-render, and the 200 ms opacity transition end.
    const scrolled = await Promise.all(
      pages.map((p) =>
        p.evaluate(async () => {
          const found: string[] = [];
          if (scrollX || scrollY) found.push(`window ${scrollX},${scrollY}`);
          for (const el of document.querySelectorAll("*"))
            if (el.scrollTop || el.scrollLeft) {
              found.push(
                `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""} ${el.scrollLeft},${el.scrollTop}`,
              );
              el.scrollTo(0, 0);
            }
          scrollTo(0, 0);
          for (let i = 0; i < 2; i++)
            await new Promise((resolve) => requestAnimationFrame(resolve));
          await new Promise((resolve) => setTimeout(resolve, 300));
          for (let i = 0; i < 2; i++)
            await new Promise((resolve) => requestAnimationFrame(resolve));
          return found;
        }),
      ),
    );
    if (scrolled.some((list) => list.length))
      result.scrolled = scrolled as [string[], string[]];
    // Effect UI code samples, props tables and prose (`data-parity-skip`)
    // differ from kumo-ui.com on purpose: emptied on both sides.
    const unmatched = await blankEffectOnlyPages(a, b);
    if (unmatched.length > 0) result.effectOnlyUnmatched = unmatched.length;
    if (theme === "light" && width === 1440) {
      const [domA, domB] = await Promise.all([
        a.evaluate(canonicalBody),
        b.evaluate(canonicalBody),
      ]);
      result.domDiff = diffLines(domA, domB);
    }
    // Scroll- and size-driven state was settled above; keep it through the
    // capture's resizes (IntersectionObserver, ResizeObserver, resize and
    // media query listeners are held: see the init script).
    await Promise.all(
      pages.map((p) =>
        p.evaluate(() => Object.assign(window, { __parityFrozen: true })),
      ),
    );
    const sides = ["astro", "effect"];
    const shots = await Promise.all(
      [a, b].map((p, i) =>
        p
          .screenshot({ fullPage: true, animations: "disabled", caret: "hide" })
          .catch((error: Error) => {
            throw new Error(`${sides[i]} screenshot: ${error.message}`);
          }),
      ),
    );
    const [imgA, imgB] = shots.map((s, i) => {
      try {
        return PNG.sync.read(s);
      } catch (error) {
        throw new Error(
          `${sides[i]} PNG (${s.length} bytes): ${(error as Error).message}`,
        );
      }
    }) as unknown as [PNG, PNG];
    const w = Math.max(imgA.width, imgB.width);
    const h = Math.max(imgA.height, imgB.height);
    const pad = (img: PNG) => {
      const padded = new PNG({ width: w, height: h });
      PNG.bitblt(img, padded, 0, 0, img.width, img.height, 0, 0);
      return padded;
    };
    const diff = new PNG({ width: w, height: h });
    // threshold 0.1, as page-parity scores it.
    result.diffPixels = pixelmatch(
      pad(imgA).data,
      pad(imgB).data,
      diff.data,
      w,
      h,
      {
        threshold: 0.1,
      },
    );
    result.heights = [imgA.height, imgB.height];
    if (result.diffPixels)
      result.images = [
        shots[0]!.toString("base64"),
        shots[1]!.toString("base64"),
        PNG.sync.write(diff).toString("base64"),
      ];
    // Failing pages keep their diffs and PNGs on disk, for agents without a
    // browser, beside the component results.
    const failed =
      result.diffPixels > 0 ||
      (result.domDiff?.length ?? 0) > 0 ||
      result.heights[0] !== result.heights[1];
    const stem = path.join(
      PACKAGE_DIR,
      ".vitest-parity",
      "docs",
      `${route.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "index"}.${theme}.${width}`,
    );
    for (const ext of ["json", "astro.png", "effect.png", "diff.png"])
      fs.rmSync(`${stem}.${ext}`, { force: true });
    if (failed) {
      result.observers = (await Promise.all(
        pages.map((p) =>
          p.evaluate(
            () =>
              (window as unknown as { __parityObservers?: string[] })
                .__parityObservers ?? [],
          ),
        ),
      )) as [string[], string[]];
      fs.mkdirSync(path.dirname(stem), { recursive: true });
      fs.writeFileSync(
        `${stem}.json`,
        JSON.stringify(
          {
            route,
            theme,
            width,
            diffPixels: result.diffPixels,
            heights: result.heights,
            scrolled: result.scrolled,
            observers: result.observers,
            domDiff: result.domDiff ?? [],
          },
          null,
          2,
        ),
      );
      if (result.diffPixels) {
        fs.writeFileSync(`${stem}.astro.png`, shots[0]!);
        fs.writeFileSync(`${stem}.effect.png`, shots[1]!);
        fs.writeFileSync(`${stem}.diff.png`, PNG.sync.write(diff));
      }
    }
    return result;
  } finally {
    await Promise.all(pages.map((p) => p.context().close()));
  }
};

export const docsCommands = {
  docsPage,
  docsRoutes: () => docsRoutes(),
};
