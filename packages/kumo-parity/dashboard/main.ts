/// <reference types="vite/client" />
import type { StateResult } from "../src/run.ts";
import type { VitestParityResult } from "../test/parity.ts";
import { groupOf, GROUP_ORDER } from "./groups.ts";
import type { InventoryItem } from "./vite.config.ts";
import { mountRow, type LiveResult, type LiveRow } from "./live.ts";

interface Data {
  vitest: VitestParityResult[];
  inventory: { kumoVersion: string; items: InventoryItem[] };
  dir: string;
  writtenAt: string;
  latest?: { sha?: string; subject?: string; finishedAt?: string };
  status?: {
    state: string;
    sha?: string;
    subject?: string;
    since?: string;
    message?: string;
  };
  summary: {
    kumoVersion: string;
    candidate: string;
    overall: { score: number };
  };
  results: StateResult[];
  registry: string[];
}

const app = document.querySelector<HTMLElement>("#app")!;
const statusBar = document.querySelector<HTMLElement>("#status")!;
let data: Data | undefined;

const esc = (v: string | number | undefined) =>
  String(v ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );

interface Tally {
  identical: number;
  total: number;
  ported: boolean;
}
const tally = (list: StateResult[]): Tally => {
  const counted = list.filter((r) => r.status !== "invalid");
  return {
    identical: counted.filter((r) => r.status === "identical").length,
    total: counted.length,
    ported: counted.some((r) => r.status !== "missing"),
  };
};
const pct = (t: Tally) =>
  t.total ? `${Math.floor((t.identical / t.total) * 10000) / 100}%` : "–";
const bar = (t: Tally) =>
  `<span class="bar"><i style="width:${t.total ? (t.identical / t.total) * 100 : 0}%"></i></span>`;
const cell = (t: Tally) =>
  t.ported
    ? `${bar(t)}${pct(t)} <small>${t.identical}/${t.total}</small>`
    : `${bar(t)}<span class="np">not ported</span> <small>0/${t.total}</small>`;

function home(d: Data): string {
  const overall = tally(d.results);
  const items = d.inventory.items;
  const byName = new Map(items.map((item) => [item.name, item]));
  const byGroup = new Map<string, Map<string, StateResult[]>>();
  const add = (group: string, name: string, list: StateResult[]) => {
    const comps = byGroup.get(group) ?? new Map<string, StateResult[]>();
    comps.set(name, [...(comps.get(name) ?? []), ...list]);
    byGroup.set(group, comps);
  };
  // Everything in @cloudflare/kumo@latest shows, scored or not, so the breadth goal is visible.
  for (const item of items)
    add(
      item.kind === "block part" ? "blocks" : groupOf(item.name, "components"),
      item.name,
      [],
    );
  for (const r of d.results)
    add(groupOf(r.component, r.suite), r.component, [r]);
  const kinds = ["component", "chart", "block", "block part"] as const;
  const count = (kind?: string) =>
    items.filter((i) => !kind || i.kind === kind);
  const totals = kinds
    .map(
      (kind) =>
        `${count(kind).filter((i) => i.ported).length}/${count(kind).length} ${kind}s`,
    )
    .join(", ");
  const ported = items.filter((i) => i.ported).length;
  const skippedDemos = items.reduce((n, i) => n + i.skippedDemos.length, 0);
  const groups = GROUP_ORDER.filter((g) => byGroup.has(g));
  const groupRows = groups
    .map((g) => {
      const list = [...byGroup.get(g)!.values()].flat();
      return `<tr><td><a href="#g-${esc(g)}">${esc(g)}</a></td><td>${list.length ? cell(tally(list)) : '<span class="np">no scored states</span>'}</td></tr>`;
    })
    .join("");
  const portCell = (name: string) => {
    const item = byName.get(name);
    if (!item) return "";
    return item.ported
      ? `<span class="tag identical">ported</span>`
      : `<span class="tag missing">not ported</span>`;
  };
  const sections = groups
    .map((g) => {
      const rows = [...byGroup.get(g)!]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, list]) => {
          const suite = list[0]?.suite ?? "components";
          const item = byName.get(name);
          const fixtures = new Set(list.map((r) => r.fixtureId)).size;
          const demos = item?.skippedDemos.length
            ? ` <small title="${esc(item.skippedDemos.map((s) => `#${s.index}: ${s.reason}`).join("\n"))}">+${item.skippedDemos.length} demos without fixtures</small>`
            : "";
          return `<tr><td><a href="/c/${encodeURIComponent(suite)}/${encodeURIComponent(name)}">${esc(name)}</a>${item && item.kind !== "component" ? ` <small>${esc(item.kind)}</small>` : ""}</td><td>${portCell(name)}</td><td>${list.length ? cell(tally(list)) : "<small>no fixtures yet</small>"}</td><td>${fixtures || item?.fixtures || 0}${demos}</td></tr>`;
        })
        .join("");
      return `<h3 id="g-${esc(g)}">${esc(g)}</h3><table><tr><th>Name</th><th>Port</th><th>Pixel score (official run)</th><th>Fixtures</th></tr>${rows}</table>`;
    })
    .join("");
  const commit = d.latest?.sha
    ? ` Scored commit <code>${esc(d.latest.sha.slice(0, 8))}</code> ${esc(d.latest.subject)}.`
    : "";
  const stale =
    d.summary.kumoVersion !== d.inventory.kumoVersion
      ? ` <b class="error">The official run used kumo ${esc(d.summary.kumoVersion)}; rerun it.</b>`
      : "";
  return `<h1>Kumo parity: <b>${pct(overall)}</b></h1>
<p>${overall.identical} of ${overall.total} states identical (pixels + ARIA + focus). Effect UI port vs <b>@cloudflare/kumo@${esc(d.inventory.kumoVersion)}</b> (npm latest).${stale}${commit} Written ${esc(new Date(d.writtenAt).toLocaleString())}. Updates live.</p>
<p><b>Ported: ${ported} of ${items.length}</b> (${totals}). "Ported" means the Effect UI port renders it now, at any score. ${skippedDemos} registry demos have no fixture yet.</p>
<table><tr><th>Group</th><th>Pixel score</th></tr>${groupRows}</table>${sections}`;
}

/** One row per fixture × theme × viewport: live renders, plus the official run's state results as tags. */
function component(d: Data, suite: string, name: string): string {
  const list = d.results.filter(
    (r) => r.suite === suite && r.component === name,
  );
  const t = tally(list);
  const rows = new Map<string, StateResult[]>();
  for (const r of list) {
    const key = `${r.fixtureId}|${r.theme}|${r.viewport}`;
    rows.set(key, [...(rows.get(key) ?? []), r]);
  }
  const html = [...rows]
    .sort(
      ([a, x], [b, y]) =>
        Number(x.every((r) => r.status === "identical")) -
          Number(y.every((r) => r.status === "identical")) ||
        a.localeCompare(b),
    )
    .map(([, states]) => {
      const [first] = states as [StateResult];
      const tags = states
        .map(
          (r) =>
            `<span class="tag ${esc(r.status)}" title="${esc(r.message ?? (r.diffPixels ? `${r.diffPixels} px differ` : ""))}">${esc(r.state)}: ${esc(r.status)}</span>`,
        )
        .join(" ");
      const vitest = d.vitest.find(
        (v) =>
          v.fixtureId === first.fixtureId &&
          v.theme === first.theme &&
          v.viewport === first.viewport,
      );
      const vitestTag = vitest
        ? `<div><small>vitest (pnpm parity:test):</small> <span class="tag ${esc(vitest.status)}">${esc(vitest.status)}${vitest.diffPixels ? ` (${vitest.diffPixels} px)` : ""}</span> ${vitest.message ? `<small>${esc(vitest.message)}</small>` : ""}${
            vitest.domDiffs?.length
              ? `<details><summary>DOM / computed styles: ${vitest.domDiffs.length} difference${vitest.domDiffs.length > 1 ? "s" : ""}</summary><pre>${esc(vitest.domDiffs.join("\n"))}</pre></details>`
              : ""
          }</div>`
        : "";
      const aria = states.find((r) => r.ariaEqual === false);
      const focus = states.find((r) => r.focusEqual === false);
      const live =
        suite === "components"
          ? `<div class="proof live" data-fixture="${esc(first.fixtureId)}" data-theme="${esc(first.theme)}" data-viewport="${esc(first.viewport)}"></div>`
          : `<p><small>Docs page: compared by the official run only.</small></p>`;
      return `<div class="state"><code>${esc(first.fixtureId)}</code> · ${esc(first.theme)} · ${esc(first.viewport)} <span class="live-status"></span><div><small>official run:</small> ${tags}</div>${vitestTag}
${live}
${aria ? `<details><summary>ARIA tree differs (${esc(aria.state)})</summary><div class="cols"><pre>${esc(aria.candidateAria)}</pre><pre>${esc(aria.referenceAria)}</pre></div></details>` : ""}
${focus ? `<details><summary>Focus differs (${esc(focus.state)})</summary><div class="cols"><pre>${esc(focus.candidateFocus)}</pre><pre>${esc(focus.referenceFocus)}</pre></div></details>` : ""}</div>`;
    })
    .join("");
  return `<p><a href="/">← all components</a></p><h1>${esc(name)}: <b>${list.length ? pct(t) : "not ported"}</b></h1>
<p>Official run: ${t.identical}/${t.total} states identical, reference @cloudflare/kumo@${esc(d.summary.kumoVersion)}.${(() => {
    const v = d.vitest.filter((r) => r.component === name);
    return v.length
      ? ` Vitest (<code>pnpm parity:test ${esc(name)}</code>): ${v.filter((r) => r.status === "identical" && !r.domDiffs?.length).length}/${v.length} rows identical in pixels, DOM and styles.`
      : ` Vitest: not run yet (<code>pnpm parity:test ${esc(name)}</code>).`;
  })()} <span id="live-tally"></span></p>
<p><small>Each row renders both libraries live from this Vite server (edits and pushes re-render), rasterizes them in the browser and diffs the pixels. Rows mount as you scroll.</small></p>${html || "<p>No fixtures for this component yet: it is listed from the @cloudflare/kumo registry.</p>"}`;
}

const liveResults = new Map<string, LiveResult>();
let observer: IntersectionObserver | undefined;
const unmounts = new Map<Element, () => void>();

function updateTally() {
  const el = document.querySelector("#live-tally");
  if (!el) return;
  const all = [...liveResults.values()];
  const same = all.filter((r) => r.status === "identical").length;
  el.textContent = all.length
    ? `Live (rendered so far): ${same}/${all.length} rows identical.`
    : "";
}

function mountLiveRows() {
  observer?.disconnect();
  for (const unmount of unmounts.values()) unmount();
  unmounts.clear();
  liveResults.clear();
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting && !unmounts.has(el)) {
          const row = {
            fixtureId: el.dataset.fixture!,
            theme: el.dataset.theme!,
            viewport: el.dataset.viewport as LiveRow["viewport"],
          };
          const key = `${row.fixtureId}|${row.theme}|${row.viewport}`;
          unmounts.set(
            el,
            mountRow(el, row, (result) => {
              liveResults.set(key, result);
              const status = el
                .closest(".state")!
                .querySelector(".live-status")!;
              status.innerHTML = `<span class="tag ${result.status}">live: ${result.status}${result.diffPixels ? ` (${result.diffPixels} px)` : ""}</span>`;
              updateTally();
            }),
          );
        } else if (!entry.isIntersecting && unmounts.has(el)) {
          // Free iframes far off screen; keep the row's height so scrolling doesn't jump.
          el.style.minHeight = `${el.offsetHeight}px`;
          unmounts.get(el)!();
          unmounts.delete(el);
        }
      }
    },
    { rootMargin: "800px 0px" },
  );
  for (const el of document.querySelectorAll(".proof.live"))
    observer.observe(el);
}

function showStatus(status: Data["status"]) {
  statusBar.innerHTML =
    status && status.state !== "idle"
      ? `${status.state === "scoring" ? "Scoring" : esc(status.state)} ${status.sha ? `<code>${esc(status.sha.slice(0, 8))}</code> ${esc(status.subject)}` : ""} ${status.since ? `since ${esc(new Date(status.since).toLocaleTimeString())}` : ""} ${status.message ? `<small>${esc(status.message)}</small>` : ""}`
      : "";
}

function render() {
  if (!data) return;
  const match = location.pathname.match(/^\/c\/([^/]+)\/([^/]+)$/);
  const y = scrollY;
  observer?.disconnect();
  app.innerHTML = match
    ? component(
        data,
        decodeURIComponent(match[1]!),
        decodeURIComponent(match[2]!),
      )
    : home(data);
  document.title = match
    ? `${decodeURIComponent(match[2]!)} parity`
    : "Kumo parity";
  scrollTo(0, y);
  mountLiveRows();
}

async function load() {
  const res = await fetch("/api/data");
  const body = await res.json();
  if (!res.ok) {
    data = undefined;
    showStatus(body.status);
    app.innerHTML = `<h1 class="error">No parity results to show</h1><p>${esc(body.error)}</p>`;
    return;
  }
  data = body as Data;
  showStatus(data.status);
  render();
}

document.addEventListener("input", (event) => {
  const input = event.target as HTMLInputElement;
  if (input.matches("[data-onion]"))
    input.closest("figure")!.querySelector<HTMLElement>(".top")!.style.opacity =
      String(Number(input.value) / 100);
});
document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest("a");
  const href = link?.getAttribute("href");
  if (
    !link ||
    !href?.startsWith("/") ||
    href.startsWith("/img/") ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  event.preventDefault();
  history.pushState(null, "", href);
  scrollTo(0, 0);
  render();
});
addEventListener("popstate", render);

void load();
import.meta.hot?.on("parity:update", () => void load());
import.meta.hot?.accept();
