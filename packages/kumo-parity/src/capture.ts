import type { Browser, BrowserContext, Locator, Page } from "playwright";
import type { Step, Target, Theme } from "../fixtures/spec.ts";
import type {} from "../fixtures/window.d.ts";

/** Injected before any page script: deterministic time, randomness and no motion. */
const INIT_SCRIPT = `(() => {
  // Seeded per call site, so the order in which islands or chunks load does not change the numbers.
  const seeds = new Map();
  Math.random = () => {
    const site = (new Error().stack || "").split("\\n")[2] || "";
    const key = site.replace(/https?:\\/\\/[^/]+/g, "").replace(/[?&]v=[^:)]+/g, "");
    let seed = seeds.get(key);
    if (seed === undefined) {
      seed = 42;
      for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 4294967296;
    }
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    seeds.set(key, seed);
    return seed / 4294967296;
  };
  const css = \`*, *::before, *::after {
    animation-delay: -1ms !important;
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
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
  return context;
}

export async function preparePage(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_TIME);
  page.setDefaultTimeout(4000);
  return page;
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
      await page.evaluate(() => window.__parityIdle!(150));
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
      // Grow the viewport to the whole page first and let scroll/intersection-driven UI settle,
      // instead of letting the screenshot resize the page mid-capture.
      const viewport = page.viewportSize()!;
      const height = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      await page.setViewportSize({
        width: viewport.width,
        height: Math.min(height, 16_000),
      });
      await page.evaluate(() => window.__parityIdle!(300));
      // Canvas animations (ECharts, maps) run on real time and do not mutate the DOM: give them time to finish.
      await page.waitForTimeout(2000);
    }
    // SMIL animations (the Loader spinner) ignore CSS: pause them at t=0.
    await page.evaluate(async () => {
      for (const svg of document.querySelectorAll("svg")) {
        if (svg.ownerSVGElement) continue;
        svg.setCurrentTime(10);
        svg.pauseAnimations();
      }
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));
      await frame();
      await frame();
    });
    const png = await page.screenshot({
      fullPage,
      animations: "disabled",
      caret: "hide",
      scale: "css",
      timeout: fullPage ? 60_000 : 10_000,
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
