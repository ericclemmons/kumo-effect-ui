import type { Browser, BrowserContext, Locator, Page } from "playwright";
import { PNG } from "pngjs";
import type { Step, Target, Theme } from "../fixtures/spec.ts";
import type {} from "../fixtures/window.d.ts";

/** Injected before any page script: deterministic time, randomness and no motion. */
export const INIT_SCRIPT = `(() => {
  // Deterministic Math.random. Each call site (the top stack frames, without
  // host or query) has its own seeded stream, and streams restart in every
  // task. So the order islands hydrate in, or a component rendering twice,
  // never changes the numbers.
  const streams = new Map();
  let resetQueued = false;
  Math.random = () => {
    if (!resetQueued) {
      resetQueued = true;
      queueMicrotask(() => {
        streams.clear();
        resetQueued = false;
      });
    }
    const key = (new Error().stack || "")
      .split("\\n")
      .slice(2, 7)
      .map((line) => line.replace(/https?:\\/\\/[^/]+/g, "").replace(/\\?[^:)]*/g, ""))
      .join("|");
    let seed = streams.get(key);
    if (seed === undefined) {
      seed = 42;
      for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 4294967296;
    }
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    streams.set(key, seed);
    return seed / 4294967296;
  };
  // Counts DOM changes, for settling pages that run on the fake clock.
  window.__parityMutations = 0;
  new MutationObserver(() => window.__parityMutations++).observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  const css = \`*, *::before, *::after {
    animation-delay: -1ms !important;
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
  }
  /* SkeletonLine draws a random width and shimmer timing per mount: kumo from
     Math.random, the port from a hash of its element id. No seed makes them agree. */
  [style*="--skeleton-width"] {
    --skeleton-width: 65% !important;
    --shimmer-duration: 1.5s !important;
    --shimmer-delay: 0s !important;
  }
  ::-webkit-scrollbar { display: none !important; }
  * { scrollbar-width: none !important; }\`;
  const install = () => {
    if (document.getElementById("__parity_freeze")) return;
    const style = document.createElement("style");
    style.id = "__parity_freeze";
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  };
  // SMIL animations ignore CSS: make each run once, instantly, and hold its end value.
  const freezeSmil = (root) => {
    for (const el of root.querySelectorAll ? root.querySelectorAll("animate, animateTransform, animateMotion, set") : []) {
      if (el.dataset && el.dataset.parityFrozen) continue;
      el.setAttribute("dur", "0.001s");
      el.setAttribute("repeatCount", "1");
      el.setAttribute("fill", "freeze");
      el.setAttribute("data-parity-frozen", "1");
    }
  };
  new MutationObserver((records) => {
    for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) freezeSmil(node.parentNode || node);
  }).observe(document, { childList: true, subtree: true });
  if (document.documentElement) install();
  document.addEventListener("DOMContentLoaded", install);
  if (!window.__parityIdle) {
    window.__parityIdle = async (quietMs = 60) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
      const deadline = performance.now() + 3000;
      let last = performance.now();
      const observer = new MutationObserver(() => (last = performance.now()));
      observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
      try {
        while (performance.now() - last < quietMs && performance.now() < deadline) await frame();
        await document.fonts.ready;
        await frame();
        await frame();
      } finally {
        observer.disconnect();
      }
    };
  }
})();`;

export const FIXED_TIME = new Date("2026-01-15T12:00:00Z");

export async function newSideContext(
  browser: Browser,
): Promise<BrowserContext> {
  const context = await browser.newContext({
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "UTC",
    hasTouch: false,
  });
  await context.addInitScript(INIT_SCRIPT);
  // `font-display: optional` (the docs load Inter from Google Fonts that way) picks the
  // fallback font whenever the font is slow. Block instead, so text always uses the web font.
  await context.route(/^https:\/\/fonts\.googleapis\.com\//, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /font-display:\s*(optional|swap|fallback)/g,
      "font-display: block",
    );
    await route.fulfill({ response, body });
  });
  return context;
}

const manualClock = new WeakSet<Page>();
const pendingRequests = new WeakMap<Page, Set<unknown>>();
const baseViewports = new WeakMap<Page, { width: number; height: number }>();

/**
 * Size the viewport to the whole page. Measure at the base viewport first:
 * `min-h-screen` content would otherwise keep any taller earlier height.
 */
async function growToPage(page: Page) {
  const base = baseViewports.get(page) ?? page.viewportSize()!;
  await page.setViewportSize(base);
  if (manualClock.has(page)) await page.clock.runFor(100);
  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  await page.setViewportSize({
    width: base.width,
    height: height,
  });
}

/** Wait (in real time) until the page has had no requests in flight for `quietMs`. */
async function networkQuiet(page: Page, quietMs = 100, timeoutMs = 15_000) {
  const pending = pendingRequests.get(page);
  if (!pending) return;
  const deadline = Date.now() + timeoutMs;
  let quietSince = Date.now();
  while (Date.now() < deadline) {
    if (pending.size) quietSince = Date.now();
    else if (Date.now() - quietSince >= quietMs) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

/**
 * `fixed`: Date is frozen, timers and animation frames run in real time (fixture apps).
 * `manual`: every timer, animation frame and Date only moves when `settle` advances the
 * fake clock, so canvas charts and timers run the same way every time (docs pages).
 */
export async function preparePage(
  context: BrowserContext,
  clock: "fixed" | "manual" = "fixed",
): Promise<Page> {
  const page = await context.newPage();
  if (clock === "manual") {
    await page.clock.install({ time: FIXED_TIME.getTime() - 1000 });
    // Installed clocks keep flowing with real time; pause so only `settle` moves time.
    await page.clock.pauseAt(FIXED_TIME);
    manualClock.add(page);
    const pending = new Set<unknown>();
    pendingRequests.set(page, pending);
    page.on("request", (request) => pending.add(request));
    page.on("requestfinished", (request) => pending.delete(request));
    page.on("requestfailed", (request) => pending.delete(request));
  } else {
    await page.clock.setFixedTime(FIXED_TIME);
  }
  page.setDefaultTimeout(4000);
  return page;
}

/** Advance the fake clock in 100 ms steps until the DOM is quiet (at least 5 s, at most 10 s of page time). */
export async function settle(page: Page) {
  let last = -1;
  let quiet = 0;
  for (let step = 0; step < 100; step++) {
    // Let lazy chunks (Astro islands) arrive while time is paused, so every
    // component renders at the same page time on every run.
    await networkQuiet(page);
    await page.clock.runFor(100);
    await page.waitForTimeout(25);
    // Canvas charts animate without touching the DOM: include their pixels in the quiet check.
    const count = await page.evaluate(() => {
      let hash = window.__parityMutations ?? 0;
      for (const canvas of document.querySelectorAll("canvas")) {
        const data = canvas.width && canvas.height ? canvas.toDataURL() : "";
        for (let i = 0; i < data.length; i += 97)
          hash = (hash * 31 + data.charCodeAt(i)) % 2147483647;
      }
      return hash;
    });
    quiet = count === last ? quiet + 1 : 0;
    last = count;
    if (step >= 50 && quiet >= 10) break;
  }
  // Images change layout without DOM mutations: wait for them too.
  await networkQuiet(page, 200);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((image) => !image.complete)
        .map((image) => image.decode().catch(() => undefined)),
    );
  });
}

export interface Snapshot {
  png?: Buffer;
  aria?: string;
  focus?: string;
  /** Set when the page or a step failed. */
  error?: string;
  missing?: boolean;
}

export interface OpenOptions {
  url: string;
  theme: Theme;
  viewport: { width: number; height: number };
  /** Wait for `window.__parity` (fixture apps) instead of network idle (docs pages). */
  fixtureApp: boolean;
}

export async function open(
  page: Page,
  options: OpenOptions,
): Promise<Snapshot | undefined> {
  await page.mouse.move(0, 0);
  await page.setViewportSize(options.viewport);
  baseViewports.set(page, options.viewport);
  await page.emulateMedia({
    colorScheme: options.theme,
    reducedMotion: "reduce",
  });
  try {
    if (options.fixtureApp) {
      await page.goto(options.url, { waitUntil: "load" });
      await page.waitForFunction(
        () => window.__parity !== undefined,
        undefined,
        { timeout: 15_000 },
      );
      const state = await page.evaluate(() => window.__parity!);
      if (state.status !== "ready")
        return {
          error: state.message ?? state.status,
          missing: state.status === "missing",
        };
    } else {
      await page.goto(options.url, {
        waitUntil: "networkidle",
        timeout: 30_000,
      });
      if (manualClock.has(page)) {
        // Show the whole page before time moves, so every client:visible island hydrates now.
        await growToPage(page);
        await networkQuiet(page, 300);
        // Load every island's code while time is paused. Islands that wait on a timer
        // (client:idle) then hydrate from the module cache at a fixed clock step,
        // instead of whenever their chunk arrives.
        await page.evaluate(() =>
          Promise.all(
            [...document.querySelectorAll("astro-island")].flatMap((island) =>
              ["component-url", "renderer-url"]
                .map((name) => island.getAttribute(name))
                .filter((url): url is string => !!url)
                .map((url) => import(url).catch(() => undefined)),
            ),
          ).then(() => undefined),
        );
        // Astro removes `ssr` from an island once it hydrates. Wait for the islands that do not
        // need a timer, in real time with the clock paused, so none hydrates part-way through settling.
        await page
          .waitForFunction(
            () =>
              !document.querySelector(
                "astro-island[ssr]:is([client='load'], [client='visible'])",
              ),
            undefined,
            { timeout: 10_000, polling: 50 },
          )
          .catch(() => {});
        await networkQuiet(page, 300);
        await settle(page);
      } else await page.evaluate(() => window.__parityIdle!(150));
    }
  } catch (error) {
    return { error: (error as Error).message.split("\n")[0] };
  }
  return undefined;
}

function locate(page: Page, target: Target): Locator {
  const nth = target.nth ?? 0;
  if ("role" in target)
    return page
      .getByRole(
        target.role as Parameters<Page["getByRole"]>[0],
        target.name ? { name: target.name, exact: true } : {},
      )
      .nth(nth);
  if ("text" in target)
    return page.getByText(target.text, { exact: true }).nth(nth);
  if ("label" in target)
    return page.getByLabel(target.label, { exact: true }).nth(nth);
  return page.locator(target.css).filter({ visible: true }).nth(nth);
}

export async function runStep(page: Page, step: Step): Promise<void> {
  switch (step.kind) {
    case "hover":
      await locate(page, step.target).hover({ force: true });
      break;
    case "click":
      await locate(page, step.target).click();
      break;
    case "mousedown": {
      await locate(page, step.target).hover({ force: true });
      await page.mouse.down();
      break;
    }
    case "focus":
      await locate(page, step.target).focus();
      break;
    case "press":
      for (let i = 0; i < (step.times ?? 1); i++)
        await page.keyboard.press(step.key);
      break;
    case "type":
      await page.keyboard.type(step.text);
      break;
  }
  await page.evaluate(() => window.__parityIdle!());
}

const TILE = 4000;

/**
 * Screenshot a very tall viewport in tiles and stitch them. One capture of a
 * page tens of thousands of pixels tall can come back before the bottom has
 * painted; each tile is rastered on its own.
 */
async function captureTiled(page: Page): Promise<Buffer> {
  const { width, height } = page.viewportSize()!;
  const out = new PNG({ width, height });
  for (let y = 0; y < height; y += TILE) {
    const clip = { x: 0, y, width, height: Math.min(TILE, height - y) };
    const tile = PNG.sync.read(
      await page.screenshot({
        clip,
        animations: "disabled",
        caret: "hide",
        scale: "css",
        timeout: 60_000,
      }),
    );
    PNG.bitblt(tile, out, 0, 0, tile.width, tile.height, 0, y);
  }
  return PNG.sync.write(out);
}

/** Describe the focused element by role, accessible name and tag. */
export async function describeFocus(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return "body";
    const role = el.getAttribute("role") ?? "";
    const label =
      el.getAttribute("aria-label") ??
      el.getAttribute("placeholder") ??
      (el.textContent ?? "").trim().slice(0, 40);
    return `${el.tagName.toLowerCase()}${role ? `[role=${role}]` : ""} "${label}"`;
  });
}

export async function snapshot(
  page: Page,
  fullPage: boolean,
): Promise<Snapshot> {
  try {
    if (fullPage) {
      // Grow the viewport to the whole page so nothing is measured during scrolling
      // (sticky headers, intersection-driven islands), then let it settle.
      // Repeat until the page height holds: settling can still grow or shrink it
      // (a late island or font), which would leave a strip at the bottom unsettled.
      const viewport = page.viewportSize()!;
      for (let round = 0; round < 4; round++) {
        const height = await page.evaluate(
          () => document.documentElement.scrollHeight,
        );
        const current = page.viewportSize()!.height;
        // Pages sized in `vh` grow with the viewport: only follow small changes.
        if (
          round > 0 &&
          (height === current || Math.abs(height - current) > 500)
        )
          break;
        await page.setViewportSize({ width: viewport.width, height });
        if (manualClock.has(page)) await settle(page);
        else await page.evaluate(() => window.__parityIdle!(300));
      }
      // Measure once more from the base viewport, now that the page has settled.
      // A `min-h-screen` page never shrinks below the viewport, so a height read
      // during a passing growth stuck: the docs layer-card self-check once
      // captured 15 px of blank page bottom on one side only.
      await growToPage(page);
      if (manualClock.has(page)) await settle(page);
      else await page.evaluate(() => window.__parityIdle!(300));
    }
    // SMIL animations (the Loader spinner) ignore CSS: pause them at t=0.
    const manual = manualClock.has(page);
    await page.evaluate(async (manual) => {
      for (const svg of document.querySelectorAll("svg")) {
        if (svg.ownerSVGElement) continue;
        svg.setCurrentTime(10);
        svg.pauseAnimations();
      }
      if (manual) return;
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));
      await frame();
      await frame();
    }, manual);
    if (manual) await page.clock.runFor(100);
    // The viewport already covers the page (see growToPage). Capture exactly it: some pages
    // grow with the viewport (`vh` units), so a full-page capture would never stop growing.
    const png = fullPage
      ? await captureTiled(page)
      : await page.screenshot({
          animations: "disabled",
          caret: "hide",
          scale: "css",
          timeout: 10_000,
        });
    const aria = await page
      .locator("body")
      .ariaSnapshot({ timeout: fullPage ? 60_000 : 10_000 });
    return { png, aria, focus: await describeFocus(page) };
  } catch (error) {
    return { error: (error as Error).message.split("\n")[0] };
  }
}

/** Tab through the page from a fresh load and record each focus stop. */
export async function focusOrder(page: Page, limit = 25): Promise<string[]> {
  const stops: string[] = [];
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press("Tab");
    const stop = await describeFocus(page);
    if (stop === "body" || stop === stops[0]) break;
    stops.push(stop);
  }
  return stops;
}

export async function reset(page: Page) {
  await page.mouse.up().catch(() => {});
}
