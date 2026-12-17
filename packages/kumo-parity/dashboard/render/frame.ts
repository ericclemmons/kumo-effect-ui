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
  rasterize: () => Promise<HTMLCanvasElement>;
}

declare global {
  interface Window {
    __frame?: FrameState;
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

export async function boot(mount: Mount) {
  const params = new URLSearchParams(location.search);
  document.documentElement.setAttribute(
    "data-mode",
    params.get("theme") === "dark" ? "dark" : "light",
  );
  const root = document.getElementById("root")!;
  const idle = window.__parityIdle!;
  const base = {
    width: 0,
    height: 0,
    rasterize: () => Promise.reject(new Error("not rendered")),
  };
  try {
    const file = (await (await fetch("/fixtures.json")).json()) as FixtureFile;
    const fixture = file.fixtures.find((f) => f.id === params.get("fixture"));
    if (!fixture) throw new Error(`Unknown fixture ${params.get("fixture")}`);
    await mount(root, fixture.tree);
    await idle(100);
    const size = crop(root);
    const background = getComputedStyle(document.body).backgroundColor;
    post({
      status: "ready",
      ...size,
      rasterize: () =>
        domToCanvas(document.body, {
          width: size.width,
          height: size.height,
          scale: 1,
          backgroundColor: background,
        }),
    });
  } catch (error) {
    const err = error as Error;
    post({
      ...base,
      status: err.name === "MissingComponentError" ? "missing" : "error",
      message: err.message,
    });
  }
}
