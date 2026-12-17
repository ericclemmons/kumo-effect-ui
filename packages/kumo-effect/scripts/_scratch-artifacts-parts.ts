// Scratch (not for commit): mounts the whole Artifacts block on both sides
// in happy-dom, waits for loads, and diffs the parts given by selector.
import { Effect, Schema, Scope, Exit } from "effect";
import { Html } from "effect/ui/html";
import * as BrowserHost from "effect/ui/html/BrowserHost";
import { Window } from "happy-dom";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const window = new Window({ url: "http://localhost/" });
for (const key of Object.getOwnPropertyNames(window)) {
  if (!(key in globalThis)) {
    try {
      (globalThis as any)[key] = (window as any)[key];
    } catch {}
  }
}
Object.assign(globalThis, {
  window,
  document: window.document,
  IS_REACT_ACT_ENVIRONMENT: true,
});
const kumoRequire = createRequire(
  fileURLToPath(new URL("../../kumo/package.json", import.meta.url)),
);
const React = kumoRequire("react") as typeof import("react");
const { createRoot } = kumoRequire(
  "react-dom/client",
) as typeof import("react-dom/client");

const { artifactsFixtureProps } = await import("../src/fixtures/artifacts-fixture.ts");
const { Artifacts: EffectArtifacts } = await import("../src/blocks/artifacts/_scratch-artifacts.ts");
const ArtifactsFixture = (h: any, p: any) => EffectArtifacts(h, artifactsFixtureProps(p) as never);
const { Artifacts: ReactArtifacts } =
  await import("../../kumo/src/blocks/artifacts/artifacts.tsx");
const { demoCommitHash } = await import("../src/fixtures/artifacts-mock.ts");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const canonical = (node: any, depth = 0): string => {
  const pad = "  ".repeat(depth);
  if (node.nodeType === 3)
    return node.textContent.trim() ? `${pad}"${node.textContent}"\n` : "";
  if (node.nodeType !== 1) return "";
  if (node.hasAttribute("data-kumo-fragment"))
    return [...node.childNodes].map((c: any) => canonical(c, depth)).join("");
  if (node.hasAttribute("data-base-ui-portal")) return "";
  const attrs = [...node.attributes]
    .filter(
      (a: any) =>
        !/^(id|aria-controls|aria-labelledby|aria-describedby|data-artifacts-view|for)$/.test(
          a.name,
        ) &&
        !a.name.startsWith("data-menu-") &&
        !a.name.startsWith("data-combobox-") &&
        !a.name.startsWith("data-dialog-") &&
        !a.name.startsWith("data-tooltip-") &&
        !a.name.startsWith("data-popover-"),
    )
    .map((a: any) => {
      let v = a.value;
      if (a.name === "style")
        v = v
          .replace(/\s*([:;,])\s*/g, "$1")
          .replace(/;$/, "")
          .replace(
            /(--skeleton-width|--shimmer-duration|--shimmer-delay):[^;]*/g,
            "$1:*",
          );
      return `${a.name}="${v}"`;
    })
    .sort();
  return `${pad}<${node.tagName.toLowerCase()} ${attrs.join(" ")}>\n${[
    ...node.childNodes,
  ]
    .map((c: any) => canonical(c, depth + 1))
    .join("")}`;
};

const cases: Array<{ name: string; props: any; select: string[] }> = [
  {
    name: "commits",
    props: {
      defaultLocation: { repo: "agent-checkout-app", tab: "commits" },
    },
    select: ['[data-artifacts-part="commits"]'],
  },
  {
    name: "commit-view",
    props: {
      defaultLocation: {
        repo: "agent-checkout-app",
        tab: "commits",
        commit: demoCommitHash("agent-checkout-app", 1),
      },
    },
    select: ['[data-artifacts-part="commit-view"]'],
  },
  {
    name: "commit-view-paths",
    props: {
      without: ["commitDiff"],
      defaultLocation: {
        repo: "agent-checkout-app",
        tab: "commits",
        commit: demoCommitHash("agent-checkout-app", 1),
      },
    },
    select: ['[data-artifacts-part="commit-view"]'],
  },
  {
    name: "compare",
    props: {
      defaultLocation: {
        repo: "agent-checkout-app",
        tab: "compare",
        base: "main",
        head: "feature/stripe-webhooks",
      },
    },
    select: ['[data-artifacts-part="compare"]'],
  },
  {
    name: "compare-empty",
    props: {
      defaultLocation: { repo: "agent-checkout-app", tab: "compare" },
    },
    select: ['[data-artifacts-part="compare"]'],
  },
  {
    name: "tokens",
    props: {
      defaultLocation: { repo: "agent-checkout-app", tab: "tokens" },
    },
    select: ['[data-artifacts-part="tokens"]'],
  },
  {
    name: "files-header",
    props: { defaultLocation: { repo: "agent-checkout-app" } },
    select: ['[aria-label="Repository actions"]', '[data-kumo-component="Popover"]'],
  },
];

const only = process.argv[2];
for (const c of cases) {
  if (only && !c.name.startsWith(only)) continue;
  // React
  const rc = window.document.createElement("div");
  window.document.body.appendChild(rc);
  const root = createRoot(rc as any);
  await React.act(async () =>
    root.render(
      React.createElement(ReactArtifacts as any, artifactsFixtureProps(c.props)),
    ),
  );
  for (let i = 0; i < 10; i++)
    await React.act(async () => {
      await sleep(30);
    });
  // Effect
  const ec = window.document.createElement("div");
  window.document.body.appendChild(ec);
  const Root = Html.component({
    name: "Root",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $,
    view: (h) => h.div(ArtifactsFixture(h, c.props)),
  });
  const scope = Effect.runSync(Scope.make());
  await Effect.runPromise(
    BrowserHost.mountEffect(Root as any, {}, ec as any).pipe(
      Scope.provide(scope),
    ) as any,
  ).catch((e) => console.log("mount error", e));
  await sleep(400);
  if (process.env.DUMP) console.log("EFFECT HTML:", ec.innerHTML.replace(/<svg.*?<\/svg>/g,"").replace(/ class="[^"]*"/g,"").slice(-6000));
  for (const sel of c.select) {
    const r = rc.querySelector(sel);
    const e = ec.querySelector(sel);
    const a = r ? canonical(r) : "(missing)\n";
    const b = e ? canonical(e) : "(missing)\n";
    if (process.env.SHOW) console.log(`## react\n${a}## effect\n${b}`);
    if (a === b) {
      console.log(`✓ ${c.name} ${sel}`);
      continue;
    }
    const al = a.split("\n");
    const bl = b.split("\n");
    const lines: string[] = [];
    for (let i = 0; i < Math.max(al.length, bl.length); i++) {
      if (al[i] !== bl[i])
        lines.push(`  - react:  ${al[i] ?? ""}`, `  + effect: ${bl[i] ?? ""}`);
      if (lines.length > 16) break;
    }
    console.log(`✗ ${c.name} ${sel}\n${lines.join("\n")}`);
  }
  try { await React.act(async () => root.unmount()); } catch {}
  try { await Effect.runPromise(Scope.close(scope, Exit.void)); } catch {}
  rc.remove();
  ec.remove();
}
process.exit(0);
