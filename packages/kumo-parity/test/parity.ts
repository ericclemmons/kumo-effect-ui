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
  message?: string;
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

const wanted = String(import.meta.env.PARITY_COMPONENTS ?? "")
  .split(",")
  .map((name) => name.trim().toLowerCase())
  .filter(Boolean);
const file = (await (await fetch("/fixtures.json")).json()) as FixtureFile;
const fixtures = file.fixtures.filter(
  (f) =>
    !wanted.length ||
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
  })) as unknown as string;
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

/** The Tab sequence: tabindex > 0 first (ascending), then tabindex 0 in document order. */
function focusOrder(doc: Document) {
  const view = doc.defaultView!;
  const items = [...doc.body.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) =>
      el.tabIndex >= 0 &&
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
  if (attrs(a) !== attrs(b)) out.push(`${path}: [${attrs(a)}] → [${attrs(b)}]`);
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
  const children = (el: Element): Element[] =>
    [...el.children].flatMap((child) =>
      child.hasAttribute("data-kumo-fragment") ? children(child) : [child],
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

/**
 * Register this shard's tests. Test files run in parallel, so each
 * `parity.shard-<n>.browser.test.ts` takes every `shards`-th state.
 */
export function parityTests(shard: number, shards: number) {
  const mine = cases.filter((_, i) => i % shards === shard);
  test.skipIf(shard !== 0)("the component filter matches fixtures", () => {
    expect(
      cases.length,
      `no fixtures for ${wanted.join(", ")}`,
    ).toBeGreaterThan(0);
  });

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
      const frames = ["reference", "candidate"].map((side) => {
        const iframe = document.createElement("iframe");
        // Both sides sit at the same spot (0,0) and take turns being visible: an
        // element's paint can depend on where it sits on the page.
        iframe.style.cssText = `border:0;display:block;position:fixed;left:0;top:0;visibility:hidden;width:${VIEWPORTS[viewport].width}px;height:${VIEWPORTS[viewport].height}px`;
        iframe.src = `/dashboard/render/${side}.html?${query(fixture.id, theme)}`;
        document.body.append(iframe);
        return iframe;
      }) as [HTMLIFrameElement, HTMLIFrameElement];
      try {
        const [ref, cand] = await Promise.all(frames.map(waitFrame));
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
        const diff = new ImageData(a.data.width, a.data.height);
        result.diffPixels = pixelmatch(
          a.data.data,
          b.data.data,
          diff.data,
          a.data.width,
          a.data.height,
          { threshold: 0 },
        );
        // Vitest UI shows these on the test: kumo is the baseline, no stored PNGs.
        await ctx.annotate("kumo (baseline)", "screenshot", {
          contentType: "image/png",
          body: a.base64,
        });
        await ctx.annotate("Effect UI", "screenshot", {
          contentType: "image/png",
          body: b.base64,
        });
        if (result.diffPixels)
          await ctx.annotate(`diff: ${result.diffPixels} px`, "screenshot", {
            contentType: "image/png",
            body: await toPng(diff),
          });
        const roots = frames.map((f) =>
          f.contentDocument!.getElementById("root")!,
        );
        result.domDiffs = domDiffs(roots[0]!, roots[1]!);
        const tabs = {
          kumo: focusOrder(frames[0].contentDocument!),
          effect: focusOrder(frames[1].contentDocument!),
        };
        if (JSON.stringify(tabs.kumo) !== JSON.stringify(tabs.effect))
          result.focusOrder = tabs;
        result.status = result.diffPixels ? "different" : "identical";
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
        throw error;
      } finally {
        await Promise.all(
          frames.map(async (f) => f.contentWindow?.__frameCleanup?.()),
        );
        for (const iframe of frames) iframe.remove();
      }
    });
  }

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
