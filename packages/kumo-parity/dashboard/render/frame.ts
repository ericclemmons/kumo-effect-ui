// One side of a live comparison, inside an iframe: mounts a fixture, crops to
// it, and rasterizes it in the browser for the parent's onion skin and diff.
import { domToCanvas } from "modern-screenshot";
import type { FixtureFile } from "../../fixtures/spec.ts";
import type { Mount } from "../../apps/shared/harness.ts";

const PAD = 8;

export interface FrameState {
  status: "loading" | "ready" | "missing" | "error";
  message?: string;
  width: number;
  height: number;
  /** The crop by default; `size` for another box from the top left (the parity test's Re-diff). */
  rasterize: (size?: {
    width: number;
    height: number;
  }) => Promise<HTMLCanvasElement>;
}

/** Loads a side's test render helper: `render` mounts a fixture, `cleanup` unmounts it. */
export type RenderSide = () => Promise<{
  render: Mount;
  cleanup: () => Promise<void>;
}>;

declare global {
  interface Window {
    __frame?: FrameState;
    __frameCleanup?: () => Promise<void>;
    /** Reused frames (`?reuse`): unmount the last fixture, then render this one. */
    __parityRender?: (fixtureId: string, theme: string) => Promise<FrameState>;
    /** focusin/focusout since the last mount started, for failing parity rows. */
    __parityFocusLog?: string[];
    /** Give this frame back the focus the other side's frame took (see `heldFocus`). */
    __parityRefocus?: () => void;
  }
}

const post = (state: FrameState) => {
  window.__frame = state;
  parent.postMessage({ type: "parity:frame", status: state.status }, "*");
};

/** The fixture's own box plus any portals (popovers, dialogs), from the top-left corner. */
function crop(root: HTMLElement) {
  let right = 0;
  let bottom = 0;
  const grow = (el: Element) => {
    const rect = el.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    right = Math.max(right, rect.right);
    bottom = Math.max(bottom, rect.bottom);
  };
  grow(root);
  for (const el of root.querySelectorAll("*")) grow(el);
  for (const el of document.body.children)
    if (el !== root && el.tagName !== "SCRIPT") {
      grow(el);
      for (const inner of el.querySelectorAll("*")) grow(inner);
    }
  return {
    width: Math.ceil(Math.min(right + PAD, innerWidth)),
    height: Math.ceil(Math.min(bottom + PAD, 3000)),
  };
}

/**
 * Mount one fixture. Under Vitest (`pnpm parity:test`) the side renders through
 * its test `render()` helper instead: vitest-browser-react or
 * vitest-browser-effect-ui. The helper runs in this iframe, so the side keeps its
 * own document, CSS and portals, and it borrows the tester frame's Vitest state.
 */
export async function boot(mount: Mount, render?: RenderSide) {
  const tester = parent as unknown as Record<string, unknown>;
  const params = new URLSearchParams(location.search);
  let cleanup: (() => Promise<void>) | undefined;
  if (render && parent !== window && tester.__vitest_browser_runner__) {
    Object.assign(window, {
      __vitest_browser_runner__: tester.__vitest_browser_runner__,
      __vitest_worker__: tester.__vitest_worker__,
    });
    // This frame loads its own copy of vitest/browser, whose provider locators
    // are never set up: render() helpers build their locator with the tester's.
    const { page } = await import("vite-plus/test/browser");
    const testerPage = tester.__parityPage as typeof page;
    page.elementLocator = testerPage.elementLocator.bind(testerPage);
    const side = await render();
    mount = side.render;
    cleanup = side.cleanup;
    window.__frameCleanup = side.cleanup;
  }
  const fixtures = fetch("/fixtures.json").then(
    async (res) => ((await res.json()) as FixtureFile).fixtures,
  );
  if (cleanup && params.has("reuse")) {
    // The page as loaded, put back before each render so fixtures can't leak
    // into each other (scroll locks, inert, focus, portals left behind).
    const pristine = [document.documentElement, document.body].map((el) => ({
      el,
      attrs: [...el.attributes].map((a) => [a.name, a.value] as const),
    }));
    const keep = new Set(document.body.children);
    window.__parityRender = async (fixtureId, theme) => {
      await cleanup!();
      for (const el of [...document.body.children])
        if (!keep.has(el) || el.id === "root") el.remove();
      for (const { el, attrs } of pristine) {
        for (const name of el.getAttributeNames()) el.removeAttribute(name);
        for (const [name, value] of attrs) el.setAttribute(name, value);
      }
      (document.activeElement as HTMLElement | null)?.blur?.();
      scrollTo(0, 0);
      const root = document.createElement("div");
      root.id = "root";
      root.className = "isolate";
      document.body.prepend(root);
      return renderOnce(mount, root, await fixtures, fixtureId, theme);
    };
    post({ ...NOT_RENDERED, status: "ready" });
    return;
  }
  post(
    await renderOnce(
      mount,
      document.getElementById("root")!,
      await fixtures,
      params.get("fixture") ?? "",
      params.get("theme") ?? "light",
    ),
  );
}

const NOT_RENDERED = {
  width: 0,
  height: 0,
  rasterize: () => Promise.reject(new Error("not rendered")),
};

/** `div#root[0]>button[2][aria-label=Close]`, from <body>. */
function focusPath(el: EventTarget | null) {
  if (!(el instanceof Element)) return el ? "document" : "null";
  const parts: string[] = [];
  for (
    let node: Element | null = el;
    node && node !== document.body;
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
  return parts.join(">") || "body";
}

let focusStart = 0;
const logFocus = (event: FocusEvent) => {
  const log = (window.__parityFocusLog ??= []);
  if (log.length >= 50) return;
  // The frame element's state at the time (hidden while settling, visible for its
  // screenshot), whether this document has focus, and its visibilityState.
  const el = window.frameElement as HTMLElement | null;
  const frame = `opacity ${el?.style.opacity || "?"} visibility ${el ? parent.getComputedStyle(el).visibility : "?"} hasFocus ${document.hasFocus()} ${document.visibilityState}`;
  const line = `${Math.round(performance.now() - focusStart)}ms ${event.type} ${focusPath(event.target)} (related ${focusPath(event.relatedTarget)}, frame ${frame})`;
  if (event.type !== "focusout" || !(event.target instanceof Element)) {
    log.push(line);
    return;
  }
  // Why focus left: removed (isConnected), made unfocusable (inert, aria-hidden,
  // display:none on it or an ancestor), or blurred by script (the stack).
  const target = event.target;
  const hiddenBy: string[] = [];
  for (let el: Element | null = target; el; el = el.parentElement) {
    const where = el === target ? "self" : focusPath(el);
    if (el.hasAttribute("inert")) hiddenBy.push(`inert@${where}`);
    if (el.getAttribute("aria-hidden") === "true")
      hiddenBy.push(`aria-hidden@${where}`);
    if (getComputedStyle(el).display === "none")
      hiddenBy.push(`display:none@${where}`);
  }
  const stack = (new Error().stack ?? "")
    .split("\n")
    .slice(2, 8)
    .map((frame) => frame.trim().replace(/\?[^:)]*(?=:\d)/, ""))
    .join(" | ");
  const index = log.push(
    `${line} connected=${target.isConnected} hiddenBy=[${hiddenBy.join(", ")}] stack: ${stack}`,
  );
  // Removal fires focusout before the node leaves the tree: record whether it's still there after.
  queueMicrotask(() => {
    log[index - 1] += ` connectedAfter=${target.isConnected}`;
  });
};
document.addEventListener("focusin", logFocus, true);
document.addEventListener("focusout", logFocus, true);

// Both sides mount at once in one page, which has one focus: the side that
// focuses last (a dialog's initial focus, say) blurs the other. Keep what this
// frame focused when focus leaves for another frame, and drop it when this
// frame blurs on its own.
let heldFocus: HTMLElement | null = null;
document.addEventListener(
  "focusin",
  (event) => {
    heldFocus = event.target instanceof HTMLElement ? event.target : null;
  },
  true,
);
document.addEventListener(
  "focusout",
  () =>
    setTimeout(() => {
      if (!document.hasFocus()) return;
      const active = document.activeElement;
      heldFocus =
        active instanceof HTMLElement && active !== document.body
          ? active
          : null;
    }),
  true,
);
window.__parityRefocus = () => {
  if (!heldFocus?.isConnected || document.activeElement === heldFocus) return;
  window.focus();
  heldFocus.focus({ preventScroll: true });
};

async function renderOnce(
  mount: Mount,
  root: HTMLElement,
  fixtures: FixtureFile["fixtures"],
  fixtureId: string,
  theme: string,
): Promise<FrameState> {
  document.documentElement.setAttribute(
    "data-mode",
    theme === "dark" ? "dark" : "light",
  );
  try {
    const fixture = fixtures.find((f) => f.id === fixtureId);
    if (!fixture) throw new Error(`Unknown fixture ${fixtureId}`);
    window.__parityReseed?.();
    window.__parityFocusLog = [];
    heldFocus = null;
    focusStart = performance.now();
    await mount(root, fixture.tree);
    await window.__parityIdle!(100);
    // Content still loading (the Artifacts mock answers after 220–600 ms plus
    // jitter): wait it out, up to 5 s, then for 300 ms of quiet DOM, so both
    // sides are captured at the same stage. A SkeletonLine fixture is a
    // skeleton for good, so it only waits on aria-busy.
    const loading =
      fixture.component === "SkeletonLine"
        ? '[aria-busy="true"]'
        : '[aria-busy="true"], [style*="--skeleton-width"]';
    if (document.querySelector(loading)) {
      const deadline = performance.now() + 5_000;
      while (document.querySelector(loading) && performance.now() < deadline)
        await new Promise((resolve) => setTimeout(resolve, 50));
      await window.__parityIdle!(300);
    }
    const size = crop(root);
    const background = getComputedStyle(document.body).backgroundColor;
    const state: FrameState = {
      status: "ready",
      ...size,
      rasterize: (box = size) =>
        domToCanvas(document.body, {
          width: box.width,
          height: box.height,
          scale: 1,
          backgroundColor: background,
        }),
    };
    window.__frame = state;
    return state;
  } catch (error) {
    const err = error as Error;
    return {
      ...NOT_RENDERED,
      status: err.name === "MissingComponentError" ? "missing" : "error",
      message: err.message,
    };
  }
}
