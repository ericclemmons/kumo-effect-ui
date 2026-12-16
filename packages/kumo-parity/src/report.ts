import fs from "node:fs";
import path from "node:path";
import type { StateResult, StateStatus } from "./run.ts";

export interface Tally {
  identical: number;
  total: number;
  invalid: number;
  byStatus: Record<StateStatus, number>;
  /** identical / total, as a percentage with two decimals. Invalid states are excluded. */
  score: number;
}

export interface Summary {
  generatedAt: string;
  kumoVersion: string;
  docsVersion?: Record<string, string>;
  mode: "candidate" | "self";
  candidate: string;
  fixtures: number;
  overall: Tally;
  suites: Record<string, Tally>;
  components: Record<string, Tally & { suite: string; meanDiffRatio: number }>;
}

export function tally(results: StateResult[]): Tally {
  const byStatus: Record<StateStatus, number> = {
    identical: 0,
    different: 0,
    missing: 0,
    error: 0,
    invalid: 0,
  };
  for (const result of results) byStatus[result.status]++;
  const total = results.length - byStatus.invalid;
  return {
    identical: byStatus.identical,
    total,
    invalid: byStatus.invalid,
    byStatus,
    score: total ? Math.floor((byStatus.identical / total) * 10_000) / 100 : 0,
  };
}

export function summarize(
  results: StateResult[],
  meta: Omit<Summary, "overall" | "suites" | "components" | "generatedAt">,
): Summary {
  const group = <K extends string>(keyOf: (r: StateResult) => K) => {
    const map = new Map<K, StateResult[]>();
    for (const result of results)
      map.set(keyOf(result), [...(map.get(keyOf(result)) ?? []), result]);
    return map;
  };
  const suites = Object.fromEntries(
    [...group((r) => r.suite)].map(([key, list]) => [key, tally(list)]),
  );
  const components = Object.fromEntries(
    [...group((r) => `${r.suite}:${r.component}`)]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, list]) => {
        const ratios = list
          .filter((r) => r.diffRatio !== undefined)
          .map((r) => r.diffRatio!);
        return [
          key,
          {
            ...tally(list),
            suite: list[0]!.suite,
            meanDiffRatio: ratios.length
              ? ratios.reduce((a, b) => a + b, 0) / ratios.length
              : 0,
          },
        ];
      }),
  );
  return {
    generatedAt: new Date().toISOString(),
    ...meta,
    overall: tally(results),
    suites,
    components,
  };
}

const escape = (value: string) =>
  value.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );
const pct = (ratio: number) => `${(ratio * 100).toFixed(3)}%`;

export function writeReport(
  outDir: string,
  results: StateResult[],
  summary: Summary,
) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "results.json"),
    JSON.stringify(results, null, 2),
  );
  fs.writeFileSync(
    path.join(outDir, "summary.json"),
    JSON.stringify(summary, null, 2),
  );

  const rows = Object.entries(summary.components)
    .map(
      ([key, t]) =>
        `<tr class="${t.identical === t.total ? "pass" : "fail"}"><td>${escape(t.suite)}</td><td><a href="#${escape(key)}">${escape(key.split(":")[1]!)}</a></td><td>${t.identical}/${t.total}</td><td>${t.score}%</td><td>${t.byStatus.different}</td><td>${t.byStatus.missing}</td><td>${t.byStatus.error}</td><td>${t.invalid}</td><td>${pct(t.meanDiffRatio)}</td></tr>`,
    )
    .join("\n");

  const failing = results.filter((r) => r.status !== "identical");
  const details = Object.keys(summary.components)
    .map((key) => {
      const list = failing.filter((r) => `${r.suite}:${r.component}` === key);
      if (!list.length) return "";
      const items = list
        .slice(0, 400)
        .map((r) => {
          const images = r.images
            ? `<div class="imgs">${(["reference", "candidate", "diff"] as const)
                .filter((k) => r.images![k])
                .map(
                  (k) =>
                    `<figure><figcaption>${k}</figcaption><a href="${r.images![k]}"><img loading="lazy" src="${r.images![k]}"></a></figure>`,
                )
                .join("")}</div>`
            : "";
          const aria =
            r.ariaEqual === false
              ? `<details><summary>ARIA tree differs</summary><div class="cols"><pre>${escape(r.referenceAria ?? "")}</pre><pre>${escape(r.candidateAria ?? "")}</pre></div></details>`
              : "";
          const focus =
            r.focusEqual === false
              ? `<details><summary>Focus differs</summary><div class="cols"><pre>${escape(r.referenceFocus ?? "")}</pre><pre>${escape(r.candidateFocus ?? "")}</pre></div></details>`
              : "";
          const diff = r.diffPixels
            ? ` · ${r.diffPixels} px (${pct(r.diffRatio ?? 0)})`
            : "";
          return `<li><code>${escape(r.fixtureId)}</code> ${r.theme} ${r.viewport} <b>${escape(r.state)}</b> <span class="tag ${r.status}">${r.status}</span>${diff}${r.message ? ` <small>${escape(r.message)}</small>` : ""}${images}${aria}${focus}</li>`;
        })
        .join("\n");
      return `<section id="${escape(key)}"><h3>${escape(key)} (${list.length} not identical)</h3><ul>${items}</ul>${list.length > 400 ? "<p>… truncated, see results.json</p>" : ""}</section>`;
    })
    .join("\n");

  const suites = Object.entries(summary.suites)
    .map(
      ([key, t]) =>
        `<li><b>${escape(key)}</b>: ${t.score}% (${t.identical}/${t.total}, ${t.invalid} invalid)</li>`,
    )
    .join("");

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Kumo parity ${summary.overall.score}%</title>
<style>
body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#222}h1{margin:0 0 4px}table{border-collapse:collapse;margin:16px 0}td,th{border:1px solid #ddd;padding:4px 8px;text-align:right}td:nth-child(-n+2),th:nth-child(-n+2){text-align:left}
tr.pass td:nth-child(4){color:#0a7d32}tr.fail td:nth-child(4){color:#b3261e}.tag{padding:1px 6px;border-radius:4px;font-size:12px;background:#eee}.tag.different{background:#fde2e1}.tag.missing{background:#fff3cd}.tag.error{background:#f8d7da}.tag.invalid{background:#e2e3e5}
.imgs{display:flex;gap:8px;margin:6px 0}.imgs img{max-width:320px;border:1px solid #ccc}figure{margin:0}figcaption{font-size:12px;color:#666}.cols{display:grid;grid-template-columns:1fr 1fr;gap:8px}pre{background:#f6f6f6;padding:6px;overflow:auto;max-height:300px;font-size:12px}li{margin:8px 0}
</style></head><body>
<h1>Kumo parity: ${summary.overall.score}%</h1>
<p>${summary.overall.identical} of ${summary.overall.total} states identical (${summary.overall.invalid} invalid states excluded). Reference <b>@cloudflare/kumo@${escape(summary.kumoVersion)}</b>${summary.docsVersion ? ` · docs ${escape(JSON.stringify(summary.docsVersion))}` : ""}. Candidate: <b>${escape(summary.candidate)}</b> (${summary.mode}). ${summary.fixtures} fixtures. ${escape(summary.generatedAt)}</p>
<ul>${suites}</ul>
<table><thead><tr><th>Suite</th><th>Component</th><th>Identical</th><th>Score</th><th>Different</th><th>Missing</th><th>Error</th><th>Invalid</th><th>Mean diff</th></tr></thead><tbody>${rows}</tbody></table>
${details}
</body></html>`;
  fs.writeFileSync(path.join(outDir, "index.html"), html);
}
