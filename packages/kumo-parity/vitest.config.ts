// Parity tests in Vitest Browser Mode (real Chromium through Playwright).
//
//   pnpm parity:test Button        # one component (any case; comma-separate several)
//   pnpm parity:test               # every component
//
//   pnpm parity:test --ui Button   # Vitest UI in watch mode: the parity dashboard
//
// Each test renders one fixture state twice, in two iframes so the two Tailwind
// builds never share a document: @cloudflare/kumo through vitest-browser-react and
// the Effect UI port through vitest-browser-effect-ui. It compares a screenshot of
// each (kumo is the baseline), their DOM, ARIA and computed styles, and their
// focus order. Score = passing / total. A summary goes to .vitest-parity/.
import { playwright } from "vite-plus/test/browser-playwright";
import { defineConfig } from "vite-plus";
import { renderConfig } from "./dashboard/vite.config.ts";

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
    // One worker per parity.shard-<n> file, so all 8 run at once.
    maxWorkers: 8,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        launchOptions: { args: ["--disable-partial-raster"] },
      }),
      instances: [{ browser: "chromium" }],
      viewport: { width: 1280, height: 900 },
      // Failures keep a Playwright trace (open it from Vitest UI or `npx playwright show-trace`).
      trace: { mode: "retain-on-failure", tracesDir: ".vitest-traces" },
      screenshotFailures: true,
    },
  },
});
