// Live parity dashboard. Serves a report directory written by `pnpm parity` and
// re-reads it on every request, so a new run shows up on refresh.
//
//   node src/dashboard.ts [--report DIR] [--port N]
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { parseArgs } from "node:util";
import { DEFAULT_OUT_DIR, PACKAGE_DIR } from "./paths.ts";
import type { StateResult } from "./run.ts";

const { values: args } = parseArgs({
  options: {
    report: { type: "string" },
    port: { type: "string", default: "4520" },
  },
});
const reportDir = path.resolve(args.report ?? DEFAULT_OUT_DIR);

/** Port groups, from packages/kumo-parity/SCOREBOARD.md. */
const GROUPS: Record<string, string[]> = {
  action: ["Button", "LinkButton", "RefreshButton", "ButtonGroup"],
  display: [
    "Loader",
    "Badge",
    "Banner",
    "Text",
    "Meter",
    "Empty",
    "Surface",
    "LayerCard",
    "Link",
    "Code",
    "CodeHighlighted",
    "ClipboardText",
    "InlineCopyText",
    "CloudflareLogo",
    "Collapsible",
    "SkeletonLine",
    "Flow",
    "Toolbar",
    "Label",
    "Color",
    "Colors",
  ],
  overlays: [
    "Tooltip",
    "Popover",
    "Dialog",
    "LayerDialog",
    "DropdownMenu",
    "MenuBar",
    "Toasty",
  ],
  forms: [
    "Field",
    "Input",
    "InputArea",
    "InputGroup",
    "SensitiveInput",
    "Checkbox",
    "Radio",
    "Switch",
    "Select",
    "SelectStressTest",
    "Combobox",
    "Autocomplete",
    "TagInput",
    "Slider",
    "DatePicker",
    "DateRangePicker",
  ],
  data: [
    "Table",
    "Pagination",
    "Grid",
    "Chart",
    "TimeseriesChart",
    "SankeyChart",
    "BubbleMap",
    "ChoroplethMap",
    "GlobeMap",
    "ResourceList",
  ],
  navigation: [
    "Tabs",
    "Sidebar",
    "Breadcrumbs",
    "TableOfContents",
    "CommandPalette",
    "PageHeader",
  ],
  blocks: ["Artifacts", "DeleteResource", "ResourceListPage"],
};
const groupOf = (component: string, suite: string) =>
  suite === "docs"
    ? "docs pages"
    : (Object.entries(GROUPS).find(([, list]) =>
        list.includes(component),
      )?.[0] ?? "other");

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
const cell = (t: Tally) =>
  t.ported
    ? `${pct(t)} <small>${t.identical}/${t.total}</small>`
    : `<span class="np">not ported</span> <small>0/${t.total}</small>`;

class NoReport extends Error {}

function load() {
  for (const name of ["summary.json", "results.json"])
    if (!fs.existsSync(path.join(reportDir, name)))
      throw new NoReport(
        `${path.join(reportDir, name)} is missing: this is not a finished parity run. Run \`pnpm parity --all-images --out ${reportDir}\` and refresh.`,
      );
  const summary = JSON.parse(
    fs.readFileSync(path.join(reportDir, "summary.json"), "utf8"),
  );
  const results = JSON.parse(
    fs.readFileSync(path.join(reportDir, "results.json"), "utf8"),
  ) as StateResult[];
  if (!results.length)
    throw new NoReport(`${reportDir}/results.json has no results.`);
  if (
    summary.candidate === "reference" ||
    /self-check/.test(String(summary.candidate))
  )
    throw new NoReport(
      `${reportDir} is a reference self-check, not a candidate run. Point --report at a candidate run.`,
    );
  return {
    summary,
    results,
    mtime: fs.statSync(path.join(reportDir, "summary.json")).mtime,
  };
}

const STYLE = `body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#1d1d1f;background:#fafafa}a{color:#0051c3}
h1{margin:0}h1 b{font-size:40px}table{border-collapse:collapse;background:#fff;margin:12px 0}td,th{border:1px solid #e3e3e3;padding:5px 10px;text-align:left}
small{color:#777}.np{color:#a15c00}.bar{height:8px;background:#eee;border-radius:4px;width:160px;display:inline-block;vertical-align:middle;margin-right:6px}
.bar i{display:block;height:8px;background:#2e7d32;border-radius:4px}.tag{padding:1px 6px;border-radius:4px;font-size:12px;background:#e8f5e9}
.tag.different{background:#fde2e1}.tag.missing{background:#fff3cd}.tag.error{background:#f8d7da}.tag.invalid{background:#e2e3e5}
.imgs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.imgs img{width:100%;border:1px solid #ccc;background:#fff}figure{margin:0}
figcaption{font-size:12px;color:#555}.state{background:#fff;border:1px solid #e3e3e3;border-radius:6px;padding:10px;margin:10px 0}
pre{background:#f4f4f4;padding:6px;overflow:auto;max-height:260px;font-size:12px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.proof{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px}.proof img{width:100%;display:block;border:1px solid #ccc;background:#fff}
.stack{position:relative}.stack img+img{position:absolute;inset:0}.stack .diff{mix-blend-mode:multiply;opacity:.85}
.stack .ok{position:absolute;inset:auto 0 0 0;background:#e8f5e9cc;font-size:12px;padding:2px 6px}
.ph{aspect-ratio:4/3;display:grid;place-items:center;border:1px dashed #ccc;color:#a15c00;background:#fff}
figcaption input{vertical-align:middle;width:90px}`;

const bar = (t: Tally) =>
  `<span class="bar"><i style="width:${t.total ? (t.identical / t.total) * 100 : 0}%"></i></span>`;

/** Every component and block in the installed @cloudflare/kumo@latest registry. */
function registryNames(): string[] {
  try {
    const file = path.join(
      PACKAGE_DIR,
      "node_modules/@cloudflare/kumo/ai/component-registry.json",
    );
    const registry = JSON.parse(fs.readFileSync(file, "utf8")) as {
      components?: object;
      blocks?: object;
    };
    return [
      ...Object.keys(registry.components ?? {}),
      ...Object.keys(registry.blocks ?? {}),
    ];
  } catch {
    return [];
  }
}

function home(): string {
  const { summary, results: scored, mtime } = load();
  // Registry components with no fixtures still show, as not ported, so the breadth goal is visible.
  const seen = new Set(
    scored.filter((r) => r.suite === "components").map((r) => r.component),
  );
  const unlisted = registryNames().filter((name) => !seen.has(name));
  const results = scored;
  const overall = tally(results);
  const byGroup = new Map<string, StateResult[]>();
  for (const r of results)
    byGroup.set(groupOf(r.component, r.suite), [
      ...(byGroup.get(groupOf(r.component, r.suite)) ?? []),
      r,
    ]);
  const groupOrder = [
    "action",
    "display",
    "overlays",
    "forms",
    "data",
    "navigation",
    "blocks",
    "other",
    "docs pages",
  ];
  const groupRows = groupOrder
    .map((g) => {
      const list = byGroup.get(g);
      const t = list ? tally(list) : { identical: 0, total: 0, ported: false };
      return `<tr><td><a href="#g-${esc(g)}">${esc(g)}</a></td><td>${bar(t)}${list ? cell(t) : '<span class="np">not ported</span>'}</td></tr>`;
    })
    .join("");
  const unlistedByGroup = new Map<string, string[]>();
  for (const name of unlisted)
    unlistedByGroup.set(groupOf(name, "components"), [
      ...(unlistedByGroup.get(groupOf(name, "components")) ?? []),
      name,
    ]);
  const componentNames = new Set([...seen, ...unlisted]);
  const portedNames = [...componentNames].filter((name) =>
    scored.some(
      (r) =>
        r.suite === "components" &&
        r.component === name &&
        r.status !== "missing",
    ),
  );
  const sections = groupOrder
    .filter((g) => byGroup.has(g) || unlistedByGroup.has(g))
    .map((g) => {
      const comps = new Map<string, StateResult[]>();
      for (const name of unlistedByGroup.get(g) ?? []) comps.set(name, []);
      for (const r of byGroup.get(g) ?? [])
        comps.set(r.component, [...(comps.get(r.component) ?? []), r]);
      const rows = [...comps]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([c, list]) => {
          const t = tally(list);
          const fixtures = new Set(list.map((r) => r.fixtureId)).size;
          const suite = list[0]?.suite ?? "components";
          return `<tr><td><a href="/c/${encodeURIComponent(suite)}/${encodeURIComponent(c)}">${esc(c)}</a></td><td>${bar(t)}${list.length ? cell(t) : '<span class="np">not ported</span> <small>no fixtures yet</small>'}</td><td>${fixtures}</td></tr>`;
        })
        .join("");
      return `<h3 id="g-${esc(g)}">${esc(g)}</h3><table><tr><th>Component</th><th>Pixel score</th><th>Fixtures</th></tr>${rows}</table>`;
    })
    .join("");
  return page(
    `Kumo parity ${pct(overall)}`,
    `<h1>Kumo parity: <b>${pct(overall)}</b></h1>
<p>${overall.identical} of ${overall.total} states identical (pixels + ARIA + focus). Effect UI port vs <b>@cloudflare/kumo@${esc(summary.kumoVersion)}</b> (npm latest). Candidate: ${esc(summary.candidate)}. Data from ${esc(reportDir)}, written ${esc(mtime.toISOString())}. Refresh to reload.</p>
<p><b>Ported: ${portedNames.length} of ${componentNames.size}</b> @cloudflare/kumo components and blocks render in the Effect UI port (any score).</p>
<table><tr><th>Group</th><th>Pixel score</th></tr>${groupRows}</table>${sections}`,
  );
}

function proof(r: StateResult): string {
  const ref = r.images?.reference && `/img/${esc(r.images.reference)}`;
  const cand = r.images?.candidate && `/img/${esc(r.images.candidate)}`;
  const diff = r.images?.diff && `/img/${esc(r.images.diff)}`;
  const missing = (label: string) =>
    `<div class="ph">${r.status === "missing" ? "not ported" : r.status === "error" ? "render error" : label}</div>`;
  const shot = (src: string | undefined, label: string) =>
    `<figure><figcaption>${label}</figcaption>${src ? `<a href="${src}" target="_blank"><img loading="lazy" decoding="async" src="${src}"></a>` : missing("no screenshot")}</figure>`;
  if (!ref && !cand)
    return `<div class="proof"><small>No screenshots saved for this state. Run <code>pnpm parity --all-images</code>.</small></div>`;
  const onion =
    ref && cand
      ? `<figure><figcaption>onion skin: <input type="range" min="0" max="100" value="50" oninput="this.closest('figure').querySelector('.top').style.opacity=this.value/100"> Effect over kumo</figcaption><div class="stack"><img loading="lazy" decoding="async" src="${ref}"><img class="top" loading="lazy" decoding="async" src="${cand}" style="opacity:.5"></div></figure>`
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

function component(suite: string, name: string): string {
  const { results, summary } = load();
  const list = results.filter((r) => r.suite === suite && r.component === name);
  const t = tally(list);
  const states = list
    .sort(
      (a, b) =>
        Number(a.status === "identical") - Number(b.status === "identical") ||
        a.key.localeCompare(b.key),
    )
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
  return page(
    `${name} parity`,
    `<p><a href="/">← all components</a></p><h1>${esc(name)}: <b>${pct(t)}</b></h1><p>${t.identical}/${t.total} states identical. Reference @cloudflare/kumo@${esc(summary.kumoVersion)}.</p>${states || "<p>No fixtures for this component yet: it is listed from the @cloudflare/kumo registry.</p>"}`,
  );
}

const page = (title: string, body: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;

http
  .createServer((req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://x");
      if (url.pathname.startsWith("/img/")) {
        const file = path.join(
          reportDir,
          decodeURIComponent(url.pathname.slice(5)),
        );
        if (!file.startsWith(reportDir) || !fs.existsSync(file))
          return void res.writeHead(404).end();
        res.writeHead(200, { "content-type": "image/png" });
        return void fs.createReadStream(file).pipe(res);
      }
      const match = url.pathname.match(/^\/c\/([^/]+)\/([^/]+)$/);
      const html = match
        ? component(
            decodeURIComponent(match[1]!),
            decodeURIComponent(match[2]!),
          )
        : home();
      res
        .writeHead(200, { "content-type": "text/html; charset=utf-8" })
        .end(html);
    } catch (error) {
      // Never fall back to an empty page that reads as "not ported".
      const message = error instanceof Error ? error.message : String(error);
      res
        .writeHead(error instanceof NoReport ? 503 : 500, {
          "content-type": "text/html; charset=utf-8",
        })
        .end(
          page(
            "Parity dashboard: no data",
            `<h1 style="color:#b00020">No parity results to show</h1><p>${esc(message)}</p><p>Report directory: <code>${esc(reportDir)}</code></p>`,
          ),
        );
    }
  })
  .listen(Number(args.port), "127.0.0.1", () =>
    console.log(
      `Parity dashboard: http://localhost:${args.port}/ (${reportDir})`,
    ),
  );
