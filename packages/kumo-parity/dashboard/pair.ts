// Live pair viewer, served by the parity Vite servers (Vitest's included):
// /dashboard/pair.html?fixture=<id>&theme=<light|dark>&viewport=<desktop|mobile>.
// Renders one fixture with @cloudflare/kumo (React) and the Effect UI port at
// 1:1, each in its own frame at the viewport size, fully interactive, and diffs
// the two frames as they are now on Re-diff.
import pixelmatch from "pixelmatch";
import type { FixtureFile } from "../fixtures/spec.ts";
import { VIEWPORTS, type ViewportName } from "../fixtures/spec.ts";
import type { FrameState } from "./render/frame.ts";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const picker = $<HTMLInputElement>("fixture");
const themeSelect = $<HTMLSelectElement>("theme");
const viewportSelect = $<HTMLSelectElement>("viewport");
const fitToggle = $<HTMLInputElement>("fit");
const label = $<HTMLSpanElement>("diff-label");
const diffCanvas = $<HTMLCanvasElement>("diff");
const identical = $<HTMLParagraphElement>("identical");
const frames = [
  $<HTMLIFrameElement>("reference"),
  $<HTMLIFrameElement>("candidate"),
] as const;

const params = new URLSearchParams(location.search);
picker.value = params.get("fixture") ?? "";
themeSelect.value = params.get("theme") ?? "light";
viewportSelect.value = params.get("viewport") ?? "desktop";
fitToggle.checked = params.get("fit") !== "0";

const { fixtures } = (await (
  await fetch("/fixtures.json")
).json()) as FixtureFile;
$("fixtures").replaceChildren(
  ...fixtures.map((f) => {
    const option = document.createElement("option");
    option.value = f.id;
    option.label = f.component;
    return option;
  }),
);

function waitFrame(iframe: HTMLIFrameElement): Promise<FrameState> {
  return new Promise((resolve) => {
    const poll = () => {
      const state = iframe.contentWindow?.__frame;
      if (state && state.status !== "loading") resolve(state);
      else setTimeout(poll, 50);
    };
    poll();
  });
}

const size = () => VIEWPORTS[viewportSelect.value as ViewportName];

/** Room below the content box for menus, popovers and dialogs to open into. */
const POPUP_ROOM = 320;
const MIN_FIT_WIDTH = 320;

/**
 * Frame size: the viewport, or with fit the larger content box of the two
 * sides (the crop the test compares; it resizes frames to it too) plus room
 * for popups. Always 1:1, so pointer and keyboard input work as usual.
 */
function frameBox(states: FrameState[]) {
  const viewport = size();
  if (!fitToggle.checked) return viewport;
  const width = Math.max(MIN_FIT_WIDTH, ...states.map((s) => s.width));
  const height = Math.max(...states.map((s) => s.height)) + POPUP_ROOM;
  return {
    width: Math.min(width, viewport.width),
    height: Math.min(height, viewport.height),
  };
}

async function rediff() {
  label.textContent = "diffing…";
  try {
    const states = await Promise.all(frames.map(waitFrame));
    const bad = states.find((s) => s.status !== "ready");
    if (bad) {
      label.textContent = `${bad.status}: ${bad.message ?? ""}`;
      return;
    }
    const { width, height } = frameBox(states);
    for (const iframe of frames)
      Object.assign(iframe.style, {
        width: `${width}px`,
        height: `${height}px`,
      });
    document.querySelector("main")!.classList.toggle("fit", fitToggle.checked);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const canvases = await Promise.all(
      frames.map((f) => f.contentWindow!.__frame!.rasterize({ width, height })),
    );
    const [a, b] = canvases.map((c) =>
      c.getContext("2d")!.getImageData(0, 0, width, height),
    ) as [ImageData, ImageData];
    const diff = new ImageData(width, height);
    // diffMask: matching pixels stay transparent, so only differences show (red).
    const px = pixelmatch(a.data, b.data, diff.data, width, height, {
      threshold: 0,
      diffMask: true,
    });
    Object.assign(diffCanvas, { width, height });
    diffCanvas.getContext("2d")!.putImageData(diff, 0, 0);
    diffCanvas.hidden = px === 0;
    identical.hidden = px !== 0;
    label.textContent = `diff: ${px} px`;
  } catch (error) {
    label.textContent = `Re-diff failed: ${(error as Error).message}`;
  }
}

function load() {
  const fixture = picker.value.trim();
  const theme = themeSelect.value;
  const viewport = viewportSelect.value;
  history.replaceState(
    null,
    "",
    `?${new URLSearchParams({ fixture, theme, viewport, ...(fitToggle.checked ? {} : { fit: "0" }) })}`,
  );
  document.title = `${fixture || "pick a fixture"} · live pair`;
  if (!fixtures.some((f) => f.id === fixture)) {
    label.textContent = fixture ? `no fixture ${fixture}` : "pick a fixture";
    return;
  }
  const { width, height } = size();
  const loaded = frames.map((iframe) => {
    Object.assign(iframe.style, { width: `${width}px`, height: `${height}px` });
    const done = new Promise((resolve) =>
      iframe.addEventListener("load", resolve, { once: true }),
    );
    // Relative: this page is /dashboard/pair.html under Vitest, /pair.html on the dashboard server.
    iframe.src = `./render/${iframe.id}.html?${new URLSearchParams({ fixture, theme })}`;
    return done;
  });
  void Promise.all(loaded).then(rediff);
}

picker.addEventListener("change", load);
themeSelect.addEventListener("change", load);
viewportSelect.addEventListener("change", load);
fitToggle.addEventListener("change", load);
$("rediff").addEventListener("click", () => void rediff());
load();
