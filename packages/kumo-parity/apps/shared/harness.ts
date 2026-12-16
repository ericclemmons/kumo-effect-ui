import type { FixtureFile, FixtureNode } from "../../fixtures/spec.ts";
import type {} from "../../fixtures/window.d.ts";

export type Mount = (
  root: HTMLElement,
  tree: FixtureNode,
) => void | Promise<void>;

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

window.__parityIdle = async (quietMs = 60) => {
  const deadline = performance.now() + 3000;
  let last = performance.now();
  const observer = new MutationObserver(() => (last = performance.now()));
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  try {
    while (performance.now() - last < quietMs && performance.now() < deadline)
      await frame();
    await document.fonts.ready;
    await frame();
    await frame();
  } finally {
    observer.disconnect();
  }
};

/** Shared page contract: `/?fixture=<id>&theme=<light|dark>`. */
export async function start(mount: Mount) {
  const params = new URLSearchParams(location.search);
  const id = params.get("fixture");
  const theme = params.get("theme") === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-mode", theme);
  try {
    const file = (await (await fetch("/fixtures.json")).json()) as FixtureFile;
    const fixture = file.fixtures.find((candidate) => candidate.id === id);
    if (!fixture) throw new Error(`Unknown fixture ${id}`);
    const root = document.getElementById("root")!;
    await mount(root, fixture.tree);
    await window.__parityIdle!(100);
    window.__parity = { status: "ready" };
  } catch (error) {
    const err = error as Error;
    window.__parity = {
      status: err.name === "MissingComponentError" ? "missing" : "error",
      message: err.message,
    };
  }
}

export class MissingComponentError extends Error {
  override name = "MissingComponentError";
}
