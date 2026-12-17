# Kumo parity oracle (`@kumo-effect/parity`)

Scores the Effect UI port of Kumo against the latest published `@cloudflare/kumo`. Every component state is rendered by both, then compared in headless Chromium: pixels (pixelmatch, threshold 0), the ARIA tree, the focused element, Tab focus order, and the result of scripted keyboard and pointer flows. Docs pages from [kumo-ui.com](https://kumo-ui.com) are compared as full-page screenshots.

Score = identical states / total states. A state is identical only when the pixels, ARIA tree and focus all match. Missing candidate components count as failing.

```bash
pnpm parity                          # everything: components + docs
pnpm parity --component button       # one component (repeat or comma-separate)
pnpm parity --suite components       # skip docs pages
pnpm parity --self                   # reference vs reference: must be 100%
pnpm parity --fixtures-only          # only write the fixture inventory
pnpm parity --check-baseline         # exit 1 if the score is below baseline.json
pnpm parity --update-baseline        # record the current full-run score
pnpm parity --all-images             # also save screenshots of identical states
pnpm --filter @kumo-effect/parity dashboard [--report DIR] [--port 4520]   # live dashboard over a report
```

Other flags: `--themes light,dark`, `--viewports desktop,mobile`, `--workers N`, `--limit N`, `--out DIR`, `--docs-reference URL`, `--docs-candidate URL`.

The report is written to `packages/kumo-parity/report/`: `index.html` (score, per-component table, diff PNGs, ARIA and focus diffs), `summary.json`, `results.json` and the `fixtures.json` that was used.

## How it works

```
npm @cloudflare/kumo@latest ─┐
                             ├─ fixtures/build.ts ─ fixtures.json ─┬─ apps/reference (React + Kumo from npm) ─┐
docs demos (*Demo.tsx) ──────┘                                     └─ apps/candidate (Effect UI port) ───────┴─ src/run.ts (Playwright) ─ report/
```

1. `src/reference.ts` resolves the npm `latest` tag. This package depends on `@cloudflare/kumo@latest`, and `pnpm-workspace.yaml` exempts `@cloudflare/kumo` from `minimumReleaseAge`, so a new release installs the moment it is published. If the installed copy is older than `latest`, the run updates it (and the lockfile) first. Every report records the version.
2. `fixtures/build.ts` builds the inventory:
   - **Matrix** fixtures from the published `ai/component-registry.json`: every `variant × size × shape × appearance` combination, each with every boolean state prop (`disabled`, `loading`, `checked`, …) and each other enum value once. Interactive components also get `hover`, `focus-visible` and `active` states, driven by real input events.
   - **Example** fixtures from every docs demo in `packages/kumo-docs-astro/src/components/demos`. `fixtures/demos.ts` turns each demo function into a static tree: it resolves module constants and `useState` initial values, inlines local helper components, and turns controlled props into `default*` props. Demos that need runtime code (`.map()`, render functions, charts) are listed as skipped in `fixtures.json`.
   - **Scripts** from `fixtures/recipes.ts`: open/close, arrow keys, typeahead, Escape, Tab trapping and so on, attached to the first demo of each component.
3. Both apps render `/?fixture=<id>&theme=<light|dark>` and signal readiness through `window.__parity`.
4. `src/run.ts` loads each state on both sides in parallel and compares them.

## Fixture contract

See [`fixtures/spec.ts`](fixtures/spec.ts). Fixtures are JSON element trees with React prop names. The candidate implements:

```ts
// packages/kumo-effect: package.json exports "./parity" (and optionally "./parity.css")
export function mount(
  root: HTMLElement,
  tree: FixtureNode,
): void | Promise<void>;
```

- `tree.type` is an intrinsic tag (`div`), a Kumo export path (`Button`, `Select.Option`, `Dialog.Root`), `Fragment`, or a Phosphor icon name.
- `{ $icon: "PlusIcon" }` is an icon component; `{ $element: tree }` is an element prop (for example `render`).
- Throw an error with `name === "MissingComponentError"` for types you do not implement yet; that fixture counts as missing.
- `./parity.css` is a Tailwind v4 entry with everything the port needs, including `@import "tailwindcss"`. The harness adds `@source` for the fixture class names.

Override the candidate with `PARITY_CANDIDATE=/path/to/module.ts` (and `PARITY_CANDIDATE_CSS`). Without a candidate every state is missing, so the score is 0%.

The docs candidate is any URL serving the port's docs site: `--docs-candidate` or `PARITY_DOCS_CANDIDATE`.

## Determinism

Both sides run with DPR 1, fixed viewports, `prefers-reduced-motion: reduce`, UTC, `en-US`, a fixed clock (`2026-01-15T12:00:00Z`), seeded `Math.random`, CSS animations and transitions collapsed to their end state, SMIL animations paused at t=0, hidden scrollbars and carets. `pnpm parity --self` checks this: the reference compared with itself must score 100%, and CI fails otherwise.

Docs pages are live pages on kumo-ui.com and are not fully deterministic (charts with random data, sticky headers measured during scroll). Each docs page is captured twice on the reference side; when the two captures differ, the state is marked `invalid` and left out of the score instead of failing the candidate.

## CI

[`.github/workflows/parity.yml`](../../.github/workflows/parity.yml) runs on every PR to `main` and nightly, on the fork only. It runs the self-check, then the full score, and fails if the score is below `baseline.json`. Raise the baseline with `pnpm parity --update-baseline` in the PR that raises the score.
