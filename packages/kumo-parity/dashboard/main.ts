/// <reference types="vite/client" />
import type { StateResult } from "../src/run.ts";
import { groupOf, GROUP_ORDER } from "./groups.ts";

interface Data {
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

const img = (file: string) =>
  `/img/${file.split("/").map(encodeURIComponent).join("/")}?v=${encodeURIComponent(data!.writtenAt)}`;

function home(d: Data): string {
  const overall = tally(d.results);
  const byGroup = new Map<string, Map<string, StateResult[]>>();
  const add = (group: string, name: string, list: StateResult[]) => {
    const comps = byGroup.get(group) ?? new Map<string, StateResult[]>();
    comps.set(name, [...(comps.get(name) ?? []), ...list]);
    byGroup.set(group, comps);
  };
  for (const r of d.results)
    add(groupOf(r.component, r.suite), r.component, [r]);
  // Registry components with no fixtures still show, as not ported, so the breadth goal is visible.
  for (const name of d.registry) add(groupOf(name, "components"), name, []);
  const componentNames = new Set([
    ...d.registry,
    ...d.results
      .filter((r) => r.suite === "components")
      .map((r) => r.component),
  ]);
  const ported = [...componentNames].filter((name) =>
    d.results.some(
      (r) =>
        r.suite === "components" &&
        r.component === name &&
        r.status !== "missing",
    ),
  );
  const groups = GROUP_ORDER.filter((g) => byGroup.has(g));
  const groupRows = groups
    .map((g) => {
      const list = [...byGroup.get(g)!.values()].flat();
      return `<tr><td><a href="#g-${esc(g)}">${esc(g)}</a></td><td>${list.length ? cell(tally(list)) : '<span class="np">not ported</span>'}</td></tr>`;
    })
    .join("");
  const sections = groups
    .map((g) => {
      const rows = [...byGroup.get(g)!]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, list]) => {
          const suite = list[0]?.suite ?? "components";
          const fixtures = new Set(list.map((r) => r.fixtureId)).size;
          return `<tr><td><a href="/c/${encodeURIComponent(suite)}/${encodeURIComponent(name)}">${esc(name)}</a></td><td>${list.length ? cell(tally(list)) : '<span class="np">not ported</span> <small>no fixtures yet</small>'}</td><td>${fixtures}</td></tr>`;
        })
        .join("");
      return `<h3 id="g-${esc(g)}">${esc(g)}</h3><table><tr><th>Component</th><th>Pixel score</th><th>Fixtures</th></tr>${rows}</table>`;
    })
    .join("");
  const commit = d.latest?.sha
    ? ` Scored commit <code>${esc(d.latest.sha.slice(0, 8))}</code> ${esc(d.latest.subject)}.`
    : "";
  return `<h1>Kumo parity: <b>${pct(overall)}</b></h1>
<p>${overall.identical} of ${overall.total} states identical (pixels + ARIA + focus). Effect UI port vs <b>@cloudflare/kumo@${esc(d.summary.kumoVersion)}</b> (npm latest).${commit} Written ${esc(new Date(d.writtenAt).toLocaleString())}. Updates live.</p>
<p><b>Ported: ${ported.length} of ${componentNames.size}</b> @cloudflare/kumo components and blocks render in the Effect UI port (any score).</p>
<table><tr><th>Group</th><th>Pixel score</th></tr>${groupRows}</table>${sections}`;
}

function proof(r: StateResult): string {
  const ref = r.images?.reference && img(r.images.reference);
  const cand = r.images?.candidate && img(r.images.candidate);
  const diff = r.images?.diff && img(r.images.diff);
  const missing = (label: string) =>
    `<div class="ph">${r.status === "missing" ? "not ported" : r.status === "error" ? "render error" : label}</div>`;
  const shot = (src: string | undefined, label: string) =>
    `<figure><figcaption>${label}</figcaption>${src ? `<a href="${src}" target="_blank"><img loading="lazy" decoding="async" src="${src}"></a>` : missing("no screenshot")}</figure>`;
  if (!ref && !cand)
    return `<div class="proof"><small>No screenshots saved for this state. Run <code>pnpm parity --all-images</code>.</small></div>`;
  const onion =
    ref && cand
      ? `<figure><figcaption>onion skin: <input type="range" min="0" max="100" value="50" data-onion> Effect over kumo</figcaption><div class="stack"><img loading="lazy" decoding="async" src="${ref}"><img class="top" loading="lazy" decoding="async" src="${cand}" style="opacity:.5"></div></figure>`
      : `<figure><figcaption>onion skin</figcaption>${missing("needs both screenshots")}</figure>`;
  const overlay = ref
    ? `<figure><figcaption>diff overlay${r.diffPixels ? ` (${r.diffPixels} px)` : ""}</figcaption>${
        diff
          ? `<div class="stack"><img loading="lazy" decoding="async" src="${ref}"><img class="diff" loading="lazy" decoding="async" src="${diff}"></div>`
          : r.status === "identical"
            ? `<div class="stack"><img loading="lazy" decoding="async" src="${ref}"><div class="ok">no differing pixels</div></div>`
            : missing("no diff")
      }</figure>`
    : "";
  return `<div class="proof">${shot(ref, "@cloudflare/kumo@latest")}${shot(cand, "Effect UI")}${onion}${overlay}</div>`;
}

function component(d: Data, suite: string, name: string): string {
  const list = d.results
    .filter((r) => r.suite === suite && r.component === name)
    .sort(
      (a, b) =>
        Number(a.status === "identical") - Number(b.status === "identical") ||
        a.key.localeCompare(b.key),
    );
  const t = tally(list);
  const states = list
    .map(
      (
        r,
      ) => `<div class="state"><code>${esc(r.fixtureId)}</code> · ${esc(r.theme)} · ${esc(r.viewport)} · <b>${esc(r.state)}</b> <span class="tag ${esc(r.status)}">${esc(r.status)}</span>
${r.diffPixels ? ` ${r.diffPixels} px differ (${((r.diffRatio ?? 0) * 100).toFixed(3)}%)` : ""} ${r.message ? `<small>${esc(r.message)}</small>` : ""}
${proof(r)}
${r.ariaEqual === false ? `<details><summary>ARIA tree differs</summary><div class="cols"><pre>${esc(r.candidateAria)}</pre><pre>${esc(r.referenceAria)}</pre></div></details>` : ""}
${r.focusEqual === false ? `<details><summary>Focus differs</summary><div class="cols"><pre>${esc(r.candidateFocus)}</pre><pre>${esc(r.referenceFocus)}</pre></div></details>` : ""}</div>`,
    )
    .join("");
  return `<p><a href="/">← all components</a></p><h1>${esc(name)}: <b>${list.length ? pct(t) : "not ported"}</b></h1><p>${t.identical}/${t.total} states identical. Reference @cloudflare/kumo@${esc(d.summary.kumoVersion)}.</p>${states || "<p>No fixtures for this component yet: it is listed from the @cloudflare/kumo registry.</p>"}`;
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
