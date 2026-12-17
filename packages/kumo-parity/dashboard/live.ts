// Live comparison rows: each row renders @cloudflare/kumo (React) and the
// Effect UI port in two cropped iframes from this Vite server, rasterizes both
// in the browser, and draws the onion skin and pixel diff on canvases.
import pixelmatch from "pixelmatch";
import { VIEWPORTS, type ViewportName } from "../fixtures/spec.ts";
import type { FrameState } from "./render/frame.ts";

export interface LiveRow {
  fixtureId: string;
  theme: string;
  viewport: ViewportName;
}

export interface LiveResult {
  status: "identical" | "different" | "missing" | "error";
  diffPixels?: number;
}

const MAX_LOADING = 4;
let loading = 0;
const queue: Array<() => void> = [];
const slot = () =>
  new Promise<void>((resolve) => {
    if (loading < MAX_LOADING) {
      loading++;
      resolve();
    } else queue.push(resolve);
  });
const release = () => {
  const next = queue.shift();
  if (next) next();
  else loading--;
};

const frameUrl = (side: string, row: LiveRow) =>
  `/render/${side}.html?${new URLSearchParams({ fixture: row.fixtureId, theme: row.theme })}`;

function waitFrame(iframe: HTMLIFrameElement): Promise<FrameState> {
  return new Promise((resolve) => {
    const done = () => {
      const state = iframe.contentWindow?.__frame;
      if (state && state.status !== "loading") {
        removeEventListener("message", onMessage);
        resolve(state);
      }
    };
    const onMessage = (event: MessageEvent) => {
      if (
        event.source === iframe.contentWindow &&
        event.data?.type === "parity:frame"
      )
        done();
    };
    addEventListener("message", onMessage);
    done();
  });
}

/** Mount a row into `el`: two live renders, onion skin, diff. Returns an unmount function. */
export function mountRow(
  el: HTMLElement,
  row: LiveRow,
  onResult: (result: LiveResult) => void,
) {
  const { width } = VIEWPORTS[row.viewport];
  el.innerHTML = `<figure><figcaption>@cloudflare/kumo@latest (React, live)</figcaption><div class="side" data-side="reference"></div></figure>
<figure><figcaption>Effect UI (live)</figcaption><div class="side" data-side="candidate"></div></figure>
<figure><figcaption>onion skin: <input type="range" min="0" max="100" value="50" data-onion> Effect over kumo</figcaption><div class="stack onion"><small>rasterizing…</small></div></figure>
<figure><figcaption class="diff-caption">diff</figcaption><div class="stack diffbox"><small>rasterizing…</small></div></figure>`;
  let alive = true;
  const frames = (["reference", "candidate"] as const).map((side) => {
    const iframe = document.createElement("iframe");
    iframe.title = `${side} ${row.fixtureId}`;
    iframe.style.width = `${width}px`;
    iframe.style.height = "0px";
    el.querySelector(`[data-side="${side}"]`)!.append(iframe);
    return iframe;
  });

  const compare = async () => {
    const states = await Promise.all(frames.map(waitFrame));
    if (!alive) return;
    states.forEach((state, i) => {
      const iframe = frames[i]!;
      if (state.status === "ready") {
        iframe.style.width = `${state.width}px`;
        iframe.style.height = `${state.height}px`;
      } else {
        iframe.style.display = "none";
        iframe.insertAdjacentHTML(
          "afterend",
          `<div class="ph">${state.status === "missing" ? "not ported" : "render error"}<small>${state.message ?? ""}</small></div>`,
        );
      }
    });
    const [ref, cand] = states as [FrameState, FrameState];
    const onion = el.querySelector<HTMLElement>(".onion")!;
    const diffBox = el.querySelector<HTMLElement>(".diffbox")!;
    if (ref.status !== "ready" || cand.status !== "ready") {
      onion.innerHTML =
        diffBox.innerHTML = `<div class="ph">needs both renders</div>`;
      onResult({ status: cand.status === "missing" ? "missing" : "error" });
      return;
    }
    const [a, b] = await Promise.all([ref.rasterize(), cand.rasterize()]);
    if (!alive) return;
    const w = Math.max(a.width, b.width);
    const h = Math.max(a.height, b.height);
    const pixels = (canvas: HTMLCanvasElement) => {
      const out = document.createElement("canvas");
      out.width = w;
      out.height = h;
      const ctx = out.getContext("2d")!;
      ctx.drawImage(canvas, 0, 0);
      return { canvas: out, data: ctx.getImageData(0, 0, w, h) };
    };
    const left = pixels(a);
    const right = pixels(b);
    const diff = document.createElement("canvas");
    diff.width = w;
    diff.height = h;
    const diffCtx = diff.getContext("2d")!;
    const diffData = diffCtx.createImageData(w, h);
    const diffPixels = pixelmatch(
      left.data.data,
      right.data.data,
      diffData.data,
      w,
      h,
      {
        threshold: 0,
        alpha: 0.2,
      },
    );
    diffCtx.putImageData(diffData, 0, 0);
    right.canvas.className = "top";
    right.canvas.style.opacity = "0.5";
    onion.replaceChildren(left.canvas, right.canvas);
    diffBox.replaceChildren(diff);
    el.querySelector(".diff-caption")!.textContent = diffPixels
      ? `diff: ${diffPixels} px differ`
      : "diff: identical";
    onResult({ status: diffPixels ? "different" : "identical", diffPixels });
  };

  // A push or local edit reloads the iframes (Vite HMR): compare again each time.
  frames.forEach((iframe) =>
    iframe.addEventListener("load", () => {
      if (!iframe.getAttribute("src")) return;
      if (iframe.dataset.loaded) void compare();
      iframe.dataset.loaded = "1";
    }),
  );
  void (async () => {
    await slot();
    try {
      if (!alive) return;
      frames.forEach(
        (iframe, i) =>
          (iframe.src = frameUrl(i ? "candidate" : "reference", row)),
      );
      await compare();
    } finally {
      release();
    }
  })();
  return () => {
    alive = false;
    el.replaceChildren();
  };
}
