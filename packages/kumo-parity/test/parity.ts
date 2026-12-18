import pixelmatch from "pixelmatch";
import { afterAll, expect, test } from "vite-plus/test";
import { commands, page } from "vite-plus/test/browser";
import {
  THEMES,
  VIEWPORTS,
  type Fixture,
  type FixtureFile,
} from "../fixtures/spec.ts";
import type { FrameState } from "../dashboard/render/frame.ts";

export interface VitestParityResult {
  component: string;
  fixtureId: string;
  theme: string;
  viewport: string;
  status: "identical" | "different" | "missing" | "error";
  diffPixels?: number;
  width?: number;
  height?: number;
  /** First DOM or computed-style differences, `path: kumo → effect`. */
  domDiffs?: string[];
  /** Tab sequence on each side, when they differ. */
  focusOrder?: { kumo: string[]; effect: string[] };
  /**
   * States with a pixel diff: elements whose raw child nodes differ while the
   * joined text matches (how text is split into nodes changes shaping and
   * kerning by subpixels). Informational; not part of the pass/fail checks.
   */
  textNodes?: string[];
  /** Failing states: each side's document.activeElement and whether it shows :focus-visible. */
  activeElement?: {
    kumo: { path: string; focusVisible: boolean };
    effect: { path: string; focusVisible: boolean };
  };
  /** Failing states: each side's focusin/focusout from mount until capture (ms since mount, target, relatedTarget). */
  focusEvents?: { kumo: string[]; effect: string[] };
  message?: string;
  /** Failing states only: PNG paths from the package root (kumo, Effect UI, diff). */
  images?: { kumo: string; effect: string; diff: string };
}

// Computed styles compared element by element.
const STYLE_PROPS = [
  "display",
  "position",
  "box-sizing",
  "width",
  "height",
  "padding",
  "margin",
  "border-width",
  "border-style",
  "border-color",
  "border-radius",
  "color",
  "background-color",
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
  "gap",
  "opacity",
  "box-shadow",
  "outline-style",
  "cursor",
];

// `docs` and `/route` entries pick docs pages (test/docs.ts), not components.
const wanted = String(import.meta.env.PARITY_COMPONENTS ?? "")
  .split(",")
  .map((name) => name.trim().toLowerCase())
  .filter((name) => name && name !== "docs" && !name.startsWith("/"));
const docsOnly = !wanted.length && Boolean(import.meta.env.PARITY_COMPONENTS);
const file = (await (await fetch("/fixtures.json")).json()) as FixtureFile;
const fixtures = file.fixtures.filter(
  (f) =>
    (!wanted.length && !docsOnly) ||
    wanted.includes(f.component.toLowerCase()) ||
    wanted.includes(f.id.split("--")[0]!),
);

const cases = fixtures.flatMap((fixture: Fixture) =>
  THEMES.flatMap((theme) =>
    (fixture.viewports ?? ["desktop"]).map((viewport) => ({
      fixture,
      theme,
      viewport,
    })),
  ),
);

const results: VitestParityResult[] = [];

// Side frames borrow this page's locators (see boot in dashboard/render/frame.ts).
Object.assign(window, { __parityPage: page });

function waitFrame(iframe: HTMLIFrameElement): Promise<FrameState> {
  return new Promise((resolve, reject) => {
    // Generous: the first load of a cold run waits for Vite to compile both sides.
    const deadline = performance.now() + 90_000;
    const poll = () => {
      const state = iframe.contentWindow?.__frame;
      if (state && state.status !== "loading") return resolve(state);
      if (performance.now() > deadline)
        return reject(new Error("frame never became ready"));
      setTimeout(poll, 25);
    };
    poll();
  });
}

async function pixels(iframe: HTMLIFrameElement) {
  iframe.style.visibility = "visible";
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const base64 = (await page.screenshot({
    element: iframe,
    save: false,
    base64: true,
    // Playwright waits for the element to be stable over animation frames; on a
    // loaded machine frames come slowly, and the ~4 s default would turn load
    // into a parity failure.
    timeout: 30_000,
  } as Parameters<typeof page.screenshot>[0])) as unknown as string;
  iframe.style.visibility = "hidden";
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = new OffscreenCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  return { base64, data: ctx.getImageData(0, 0, image.width, image.height) };
}

async function toPng(image: ImageData) {
  const canvas = new OffscreenCanvas(image.width, image.height);
  canvas.getContext("2d")!.putImageData(image, 0, 0);
  const bytes = new Uint8Array(
    await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer(),
  );
  return bytes;
}

const TABBABLE =
  "a[href],button,input,select,textarea,summary,iframe,[tabindex],[contenteditable=''],[contenteditable=true]";

/**
 * Base UI's focus plumbing around an open popup: `aria-hidden` focus guards
 * that redirect Tab, and the `aria-owns` span placing its <body> portal by the
 * trigger. The port draws the popup in place and needs neither (as dom-parity).
 */
const isFocusPlumbing = (el: Element) =>
  el.hasAttribute("data-base-ui-focus-guard") ||
  (el.tagName === "SPAN" &&
    el.hasAttribute("aria-owns") &&
    el.attributes.length === 2);

/** The Tab sequence: tabindex > 0 first (ascending), then tabindex 0 in document order. */
function focusOrder(doc: Document) {
  const view = doc.defaultView!;
  const items = [...doc.body.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) =>
      el.tabIndex >= 0 &&
      !isFocusPlumbing(el) &&
      !(el as HTMLButtonElement).disabled &&
      !el.closest("[inert]") &&
      view.getComputedStyle(el).visibility !== "hidden" &&
      el.getClientRects().length > 0,
  );
  const positive = items
    .filter((el) => el.tabIndex > 0)
    .sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...items.filter((el) => el.tabIndex === 0)].map((el) => {
    const role = el.getAttribute("role");
    const name =
      el.getAttribute("aria-label") ??
      (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `${el.tagName.toLowerCase()}${role ? `[role=${role}]` : ""} "${name}"`;
  });
}

const rawChildren = (el: Element) =>
  [...el.childNodes]
    .map((node) =>
      node.nodeType === 1
        ? `<${(node as Element).tagName.toLowerCase()}>`
        : node.nodeType === 3
          ? `text${JSON.stringify(node.textContent)}`
          : node.nodeType === 8
            ? `comment${JSON.stringify(node.textContent)}`
            : `node${node.nodeType}`,
    )
    .join(" ");

/** `body>div#root>button[1][aria-label=Close]`: where focus sits, from <body>. */
function activeElement(doc: Document) {
  const el = doc.activeElement;
  if (!el || el === doc.body) return { path: "body", focusVisible: false };
  const parts: string[] = [];
  for (
    let node: Element | null = el;
    node && node !== doc.body;
    node = node.parentElement
  ) {
    const index = node.parentElement
      ? [...node.parentElement.children].indexOf(node)
      : 0;
    const label = node.getAttribute("aria-label");
    parts.unshift(
      `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}[${index}]${label ? `[aria-label=${label}]` : ""}`,
    );
  }
  return {
    path: `body>${parts.join(">")}`,
    focusVisible: el.matches(":focus-visible"),
  };
}

/** Walk both trees in step and list elements whose raw child nodes (text, comments, empty text) differ. */
function textNodeDiffs(
  a: Element,
  b: Element,
  path = "root",
  out: string[] = [],
) {
  if (out.length >= 10 || a.tagName !== b.tagName) return out;
  const [ra, rb] = [rawChildren(a), rawChildren(b)];
  if (ra !== rb) out.push(`${path}: ${ra} → ${rb}`);
  const children = (el: Element): Element[] =>
    [...el.children].flatMap((child) =>
      child.hasAttribute("data-kumo-fragment") ? children(child) : [child],
    );
  const [ka, kb] = [children(a), children(b)];
  ka.slice(0, kb.length).forEach((child, i) =>
    textNodeDiffs(
      child,
      kb[i]!,
      `${path}>${child.tagName.toLowerCase()}[${i}]`,
      out,
    ),
  );
  return out;
}

/** Walk both trees in step and list where tags, text, ARIA or computed styles differ. */
function domDiffs(a: Element, b: Element, path = "root", out: string[] = []) {
  if (out.length >= 20) return out;
  if (a.tagName !== b.tagName) {
    out.push(
      `${path}: <${a.tagName.toLowerCase()}> → <${b.tagName.toLowerCase()}>`,
    );
    return out;
  }
  const attrs = (el: Element) =>
    [...el.attributes]
      .filter((attr) => attr.name === "role" || attr.name.startsWith("aria-"))
      .filter(
        (attr) =>
          !/^aria-(controls|labelledby|describedby|owns)$/.test(attr.name),
      )
      .map((attr) => `${attr.name}=${attr.value}`)
      .sort()
      .join(" ");
  // Whether assistive tech skips the element: `aria-hidden` or `inert` on it
  // or an ancestor. Compared instead of the raw `aria-hidden`, because a modal
  // Base UI popup portals outside React's root and hides the root, while the
  // port draws the popup inside the root and hides the root's other content.
  // The root holds the popup on the port's side, so only its content compares.
  const hidden = [a, b].map(
    (el) => el.closest('[aria-hidden="true"],[inert]') !== null,
  );
  if (path !== "root" && hidden[0] !== hidden[1])
    out.push(`${path}: hidden ${hidden[0]} → ${hidden[1]}`);
  const exposed = (el: Element) =>
    attrs(el)
      .split(" ")
      .filter((attr) => !attr.startsWith("aria-hidden="))
      .join(" ");
  if (exposed(a) !== exposed(b))
    out.push(`${path}: [${attrs(a)}] → [${attrs(b)}]`);
  const sa = getComputedStyle(a);
  const sb = (b.ownerDocument.defaultView as Window).getComputedStyle(b);
  for (const prop of STYLE_PROPS) {
    const [va, vb] = [sa.getPropertyValue(prop), sb.getPropertyValue(prop)];
    if (va !== vb) out.push(`${path} ${prop}: ${va} → ${vb}`);
  }
  // Joined before trimming: Effect UI merges adjacent text nodes that React keeps apart.
  const textOf = (el: Element) =>
    [...el.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent!)
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  if (textOf(a) !== textOf(b))
    out.push(`${path} text: "${textOf(a)}" → "${textOf(b)}"`);
  // Effect UI views return one node, so overlays wrap their trigger and
  // portal in a `display: contents` span; React renders them as siblings.
  // Base UI portals to <body>, outside React's root, while the port draws its
  // `data-base-ui-portal` in place, so neither side's portals are compared
  // here, as in dom-parity.
  const children = (el: Element): Element[] =>
    [...el.children].flatMap((child) =>
      child.hasAttribute("data-kumo-fragment")
        ? children(child)
        : child.hasAttribute("data-base-ui-portal") ||
            isFocusPlumbing(child) ||
            // Never rendered; a demo's inline <style> goes in the head in Effect UI.
            child.tagName === "STYLE" ||
            child.tagName === "SCRIPT"
          ? []
          : [child],
    );
  const [ka, kb] = [children(a), children(b)];
  if (ka.length !== kb.length)
    out.push(`${path}: ${ka.length} children → ${kb.length}`);
  ka.slice(0, kb.length).forEach((child, i) =>
    domDiffs(
      child,
      kb[i]!,
      `${path}>${child.tagName.toLowerCase()}[${i}]`,
      out,
    ),
  );
  return out;
}

const query = (fixtureId: string, theme: string) =>
  new URLSearchParams({ fixture: fixtureId, theme }).toString();

const SIDES = ["reference", "candidate"] as const;

// Both sides sit at the same spot (0,0) and take turns being visible: an
// element's paint can depend on where it sits on the page.
function sideFrame(src: string, viewport: keyof typeof VIEWPORTS) {
  const iframe = document.createElement("iframe");
  iframe.style.cssText =
    "border:0;display:block;position:fixed;left:0;top:0;visibility:hidden";
  sizeFrame(iframe, VIEWPORTS[viewport]);
  iframe.src = src;
  document.body.append(iframe);
  return iframe;
}

function sizeFrame(
  iframe: HTMLIFrameElement,
  { width, height }: { width: number; height: number },
) {
  Object.assign(iframe.style, { width: `${width}px`, height: `${height}px` });
}

/**
 * One long-lived frame per side, reused for every state in this file: loading
 * a side (its CSS and the whole component library) costs far more than a render.
 * A frame that errored is reloaded, so a broken fixture can't poison the next one.
 */
const reused = new Map<(typeof SIDES)[number], HTMLIFrameElement>();

/**
 * Render one state on both sides. A side that errors gets one more try in
 * fresh frames: a long-lived frame can go stale under it (Vite re-optimizing
 * deps mid-run leaves it with a second React), which says nothing about parity.
 */
async function renderSides(
  fixtureId: string,
  theme: string,
  viewport: keyof typeof VIEWPORTS,
) {
  const first = await renderSidesOnce(fixtureId, theme, viewport);
  if (!first.states.some((s) => s.status === "error")) return first;
  first.done();
  dropFrames();
  return renderSidesOnce(fixtureId, theme, viewport);
}

async function renderSidesOnce(
  fixtureId: string,
  theme: string,
  viewport: keyof typeof VIEWPORTS,
) {
  cleanupPrevious();
  const frames = await Promise.all(
    SIDES.map(async (side) => {
      let iframe = reused.get(side);
      if (!iframe) {
        iframe = sideFrame(`/dashboard/render/${side}.html?reuse`, viewport);
        await waitFrame(iframe);
        reused.set(side, iframe);
      }
      return iframe;
    }),
  );
  if (frames.some((f) => !f.contentWindow?.__parityRender)) {
    // A side without a test render helper (the stub candidate): one page load per state.
    dropFrames();
    const fresh = SIDES.map((side) =>
      sideFrame(
        `/dashboard/render/${side}.html?${query(fixtureId, theme)}`,
        viewport,
      ),
    );
    return {
      frames: fresh,
      states: await Promise.all(fresh.map(waitFrame)),
      done: () => leftovers.push(...fresh),
    };
  }
  for (const iframe of frames) {
    measuring(iframe);
    sizeFrame(iframe, VIEWPORTS[viewport]);
  }
  // Let media queries see the new size before anything mounts.
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const states = await Promise.all(
    frames.map((f) => f.contentWindow!.__parityRender!(fixtureId, theme)),
  );
  return {
    frames,
    states,
    done: () => {
      if (states.some((s) => s.status === "error")) dropPending = true;
    },
  };
}

function dropFrames() {
  for (const iframe of reused.values()) iframe.remove();
  reused.clear();
}

/**
 * Cleanup deferred to the start of the next test, so the last test's pair
 * stays on screen in Vitest UI's browser preview: frames to remove, or whether
 * the reused frames must be dropped.
 */
const leftovers: HTMLIFrameElement[] = [];
let dropPending = false;

function cleanupPrevious() {
  for (const iframe of leftovers.splice(0)) iframe.remove();
  if (dropPending) dropFrames();
  dropPending = false;
  for (const iframe of document.querySelectorAll("iframe"))
    iframe.style.visibility = "hidden";
  for (const el of document.querySelectorAll("[data-parity-pair]")) el.remove();
  document.documentElement.style.overflow = "";
  scrollTo(0, 0);
}

/** Back to the measuring spot: fixed at (0,0), hidden. */
function measuring(iframe: HTMLIFrameElement) {
  Object.assign(iframe.style, {
    position: "fixed",
    left: "0px",
    top: "0px",
    visibility: "hidden",
  });
}

const TOOLBAR = 32;
const GAP = 16;

/** An element of the live pair's chrome, removed by `cleanupPrevious`. */
function chrome(tag: string, css: string, text = "") {
  const el = document.createElement(tag);
  el.dataset.parityPair = "";
  el.textContent = text;
  el.style.cssText = `position:absolute;font:600 12px system-ui,sans-serif;color:#555;${css}`;
  document.body.append(el);
  return el;
}

/**
 * After the screenshots: both sides side by side at 1:1, each at the full
 * viewport size so menus and dialogs have room, and fully interactive (each
 * side's portals land in its own frame). The tester page scrolls; nothing
 * covers the frames. Only moves and resizes the frames, so nothing reloads, and
 * `measuring` puts them back before the next capture. Re-diff rasterizes both
 * frames as they are now and shows the diff to the right of the pair.
 */
function showPair(
  frames: HTMLIFrameElement[],
  { width, height }: { width: number; height: number },
) {
  document.documentElement.style.overflow = "auto";
  frames.forEach((iframe, i) => {
    const left = i * (width + GAP);
    Object.assign(iframe.style, {
      position: "absolute",
      left: `${left}px`,
      top: `${TOOLBAR}px`,
      width: `${width}px`,
      height: `${height}px`,
      visibility: "visible",
    });
    chrome(
      "div",
      `left:${left}px;top:0;line-height:${TOOLBAR}px`,
      i ? "Effect UI" : "React (@cloudflare/kumo)",
    );
  });
  const button = chrome(
    "button",
    `left:${width - 80}px;top:4px;height:24px;padding:0 8px;cursor:pointer`,
    "Re-diff",
  );
  const diffLeft = 2 * (width + GAP);
  const label = chrome(
    "div",
    `left:${diffLeft}px;top:0;line-height:${TOOLBAR}px`,
  );
  const image = chrome(
    "img",
    `left:${diffLeft}px;top:${TOOLBAR}px;width:${width}px;height:${height}px`,
  ) as HTMLImageElement;
  image.alt = "";
  button.addEventListener("click", async () => {
    label.textContent = "diffing…";
    try {
      const canvases = await Promise.all(
        frames.map((f) =>
          f.contentWindow!.__frame!.rasterize({ width, height }),
        ),
      );
      const [a, b] = canvases.map((c) =>
        c.getContext("2d")!.getImageData(0, 0, width, height),
      ) as [ImageData, ImageData];
      const diff = new ImageData(width, height);
      const px = pixelmatch(a.data, b.data, diff.data, width, height, {
        threshold: 0,
      });
      const canvas = document.createElement("canvas");
      Object.assign(canvas, { width, height });
      canvas.getContext("2d")!.putImageData(diff, 0, 0);
      image.src = canvas.toDataURL();
      label.textContent = `live diff: ${px} px (modern-screenshot, not the test's Playwright capture)`;
    } catch (error) {
      label.textContent = `Re-diff failed: ${(error as Error).message}`;
    }
  });
}

/**
 * Register this shard's tests. Test files run in parallel, so each
 * `parity.shard-<n>.browser.test.ts` takes every `shards`-th state.
 */
export function parityTests(shard: number, shards: number) {
  const mine = cases.filter((_, i) => i % shards === shard);
  test.skipIf(shard !== 0 || docsOnly)(
    "the component filter matches fixtures",
    () => {
      expect(
        cases.length,
        `no fixtures for ${wanted.join(", ")}`,
      ).toBeGreaterThan(0);
    },
  );

  for (const { fixture, theme, viewport } of mine) {
    test(`${fixture.component} ${fixture.id} ${theme} ${viewport}`, async (ctx) => {
      const result: VitestParityResult = {
        component: fixture.component,
        fixtureId: fixture.id,
        theme,
        viewport,
        status: "error",
      };
      results.push(result);
      let sides: Awaited<ReturnType<typeof renderSides>> | undefined;
      try {
        // Per-phase milliseconds, in the JSON reporter's `meta` (where a run's time goes).
        const timing: Record<string, number> = {};
        (ctx.task.meta as Record<string, unknown>).parityMs = timing;
        let mark = performance.now();
        const lap = (phase: string) => {
          const now = performance.now();
          timing[phase] = Math.round(now - mark);
          mark = now;
        };
        sides = await renderSides(fixture.id, theme, viewport);
        lap("render");
        const frames = sides.frames as [HTMLIFrameElement, HTMLIFrameElement];
        const [ref, cand] = sides.states;
        if (ref!.status !== "ready")
          throw new Error(`reference didn't render: ${ref!.message}`);
        if (cand!.status === "missing") {
          result.status = "missing";
          result.message = cand!.message;
          ctx.skip(`not ported: ${cand!.message}`);
        }
        if (cand!.status !== "ready")
          throw new Error(`Effect UI didn't render: ${cand!.message}`);
        // Crop both sides to the larger of the two boxes, so a size change shows as a diff.
        const width = Math.max(ref!.width, cand!.width);
        const height = Math.max(ref!.height, cand!.height);
        Object.assign(result, { width, height });
        for (const iframe of frames)
          Object.assign(iframe.style, {
            width: `${width}px`,
            height: `${height}px`,
          });
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const [a, b] = [await pixels(frames[0]), await pixels(frames[1])];
        lap("screenshot");
        const diff = new ImageData(a.data.width, a.data.height);
        result.diffPixels = pixelmatch(
          a.data.data,
          b.data.data,
          diff.data,
          a.data.width,
          a.data.height,
          { threshold: 0 },
        );
        // Vitest UI shows the diff on every test; the live pair shows both sides.
        lap("pixelmatch");
        const diffPng = await toPng(diff);
        await ctx.annotate(`diff: ${result.diffPixels} px`, "screenshot", {
          contentType: "image/png",
          body: diffPng,
        });
        const roots = frames.map((f) =>
          f.contentDocument!.getElementById("root")!,
        );
        lap("annotate");
        result.domDiffs = domDiffs(roots[0]!, roots[1]!);
        const tabs = {
          kumo: focusOrder(frames[0].contentDocument!),
          effect: focusOrder(frames[1].contentDocument!),
        };
        if (JSON.stringify(tabs.kumo) !== JSON.stringify(tabs.effect))
          result.focusOrder = tabs;
        if (result.diffPixels) {
          const textNodes = textNodeDiffs(roots[0]!, roots[1]!);
          if (textNodes.length) result.textNodes = textNodes;
        }
        lap("dom");
        result.status = result.diffPixels ? "different" : "identical";
        // Failing states keep their PNGs on disk, for agents without a browser.
        if (result.diffPixels || result.domDiffs.length || result.focusOrder) {
          result.activeElement = {
            kumo: activeElement(frames[0].contentDocument!),
            effect: activeElement(frames[1].contentDocument!),
          };
          result.focusEvents = {
            kumo: [...(frames[0].contentWindow?.__parityFocusLog ?? [])],
            effect: [...(frames[1].contentWindow?.__parityFocusLog ?? [])],
          };
          const stem = `.vitest-parity/images/${fixture.id}.${theme}.${viewport}`;
          result.images = {
            kumo: `${stem}.kumo.png`,
            effect: `${stem}.effect.png`,
            diff: `${stem}.diff.png`,
          };
          let binary = "";
          for (const byte of diffPng) binary += String.fromCharCode(byte);
          await Promise.all([
            commands.writeFile(result.images.kumo, a.base64, "base64"),
            commands.writeFile(result.images.effect, b.base64, "base64"),
            commands.writeFile(result.images.diff, btoa(binary), "base64"),
          ]);
          (ctx.task.meta as Record<string, unknown>).parityImages =
            result.images;
        }
        // Last: resizing the frames for the live pair changes their layout.
        showPair(frames, VIEWPORTS[viewport]);
        expect
          .soft(result.diffPixels, `${result.diffPixels} px differ`)
          .toBe(0);
        expect
          .soft(result.domDiffs, "DOM, ARIA and computed styles")
          .toEqual([]);
        expect.soft(tabs.effect, "focus order").toEqual(tabs.kumo);
      } catch (error) {
        if (result.status === "missing") throw error;
        result.message ??= (error as Error).message;
        // Whatever broke may have left a side half-rendered: start fresh, at
        // the next test, so this one's frames stay on screen.
        dropPending = true;
        throw error;
      } finally {
        sides?.done();
      }
    });
  }

  // The last state's pair stays mounted, for Vitest UI's preview.
  afterAll(async () => {
    const byComponent = new Map<string, VitestParityResult[]>();
    for (const r of results)
      byComponent.set(r.component, [
        ...(byComponent.get(r.component) ?? []),
        r,
      ]);
    for (const [component, list] of byComponent)
      await commands.writeFile(
        `.vitest-parity/${component}.${shard}.json`,
        JSON.stringify(
          {
            component,
            kumoVersion: file.kumoVersion,
            finishedAt: new Date().toISOString(),
            results: list,
          },
          null,
          2,
        ),
      );
  });
}
