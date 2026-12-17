// Parity tests in Vitest Browser Mode (real Chromium through Playwright).
//
//   pnpm parity:test Button        # one component (any case; comma-separate several)
//   pnpm parity:test               # every component
//
// Each test mounts one fixture state twice, from @cloudflare/kumo (React) and from
// the Effect UI port, in two iframes served by this Vite server (the same pages
// the dashboard shows), then compares a CDP element screenshot of each and
// their DOM and computed styles. Results go to .vitest-parity/<Component>.<shard>.json,
// which the dashboard reads.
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
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        launchOptions: { args: ["--disable-partial-raster"] },
      }),
      instances: [{ browser: "chromium" }],
      viewport: { width: 1280, height: 900 },
      screenshotFailures: false,
    },
  },
});
