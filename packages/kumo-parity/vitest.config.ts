// Parity tests in Vitest Browser Mode (real Chromium through Playwright).
//
//   pnpm parity:test Button        # one component (any case; comma-separate several)
//   pnpm parity:test               # every component
//
//   pnpm parity:test --ui Button   # Vitest UI in watch mode: the parity dashboard
//   pnpm parity:test docs          # docs pages only (or one: /components/button)
//
// Each test renders one fixture state twice, in two iframes so the two Tailwind
// builds never share a document: @cloudflare/kumo through vitest-browser-react and
// the Effect UI port through vitest-browser-effect-ui. It compares a screenshot of
// each (kumo is the baseline), their DOM, ARIA and computed styles, and their
// focus order. Score = passing / total. A summary goes to .vitest-parity/.
//
// Docs-page tests (test/docs.ts, named `docs: <route> <theme> <width>`) compare
// kumo-docs-astro with the Effect UI docs, as page-parity does. They are not
// part of the component score.
import { playwright } from "vite-plus/test/browser-playwright";
import { defineConfig } from "vite-plus";
import { renderConfig } from "./dashboard/vite.config.ts";
import { docsCommands } from "./src/docs-parity.ts";

export default defineConfig({
  ...renderConfig,
  define: {
    "import.meta.env.PARITY_COMPONENTS": JSON.stringify(
      process.env.PARITY_COMPONENTS ?? "",
    ),
  },
  test: {
    include: ["test/**/*.browser.test.ts"],
    testTimeout: 120_000,
    // One worker per test file: 3 component shards and 3 docs-page shards.
    // More kept Eric's Mac above load 40 alongside the other agents. A docs
    // state takes ~6.5 s (mostly waiting on navigation and settling) against
    // ~0.45 s for a component state, so 4+2 left the docs shards on the
    // critical path (~15 min); 3+3 evens them out at ~8-10 min.
    maxWorkers: 6,
    // Starts both docs sites for test/docs.ts (skipped for a components-only filter).
    globalSetup: ["./src/docs-parity.ts"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        launchOptions: { args: ["--disable-partial-raster"] },
      }),
      instances: [{ browser: "chromium" }],
      commands: docsCommands,
      viewport: { width: 1280, height: 900 },
      // Failures keep a Playwright trace (open it from Vitest UI or `npx playwright show-trace`).
      trace: { mode: "retain-on-failure", tracesDir: ".vitest-traces" },
      // Off: tests attach both sides' screenshots and the diff themselves, and
      // a shot of the tester page (hidden iframes) shows nothing yet can time out
      // for seconds per failure.
      screenshotFailures: false,
    },
  },
});
