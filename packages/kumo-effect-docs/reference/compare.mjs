// Screenshots a fixture in the React reference (:4401) and the Effect UI docs
// app (:4400) after its steps, diffs the pixels, and prints both body DOMs.
// EFFECT_PORT and REACT_PORT override the ports.
//
//   pnpm --filter @kumo-effect/docs compare <fixture-id> [theme] [--dom]
//
// Fixture steps run in order: { hover }, { click }, { press }, { focus }
// (CSS selectors inside #fixture-root, or keys), then { wait: ms }.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const kumo = createRequire(
  fileURLToPath(new URL("../../kumo/package.json", import.meta.url)),
);
const { chromium } = kumo("playwright");
const { PNG } = kumo("pngjs");
const pixelmatch = (await import(kumo.resolve("pixelmatch"))).default;

const [id, theme = "light", ...flags] = process.argv.slice(2);
const { fixtureById } = await import("../src/fixtures/index.ts");
const steps = process.env.STEPS
  ? JSON.parse(process.env.STEPS)
  : (fixtureById.get(id)?.steps ?? []);
const out = new URL(`../.compare/`, import.meta.url);
mkdirSync(out, { recursive: true });

const effectPort = process.env.EFFECT_PORT ?? "4400";
const reactPort = process.env.REACT_PORT ?? "4401";
const browser = await chromium.launch();
const shoot = async (url) => {
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
    viewport: fixtureById.get(id)?.viewport ?? { width: 480, height: 320 },
  });
  page.on(
    "console",
    (m) =>
      (m.type() === "error" || m.type() === "warning") &&
      console.error(
        `[${url.includes(`:${effectPort}/`) ? "effect" : "react"}] ${m.text()}`,
      ),
  );
  page.on("pageerror", (e) => console.error(`[pageerror] ${e.message}`));
  await page.goto(url, { timeout: 90000 });
  await page.waitForSelector("#fixture-root[data-fixture-id]", {
    timeout: 90000,
  });
  await page.waitForTimeout(300);
  for (const step of steps) {
    if (step.hover) await page.hover(`#fixture-root ${step.hover}`);
    if (step.click) await page.click(`#fixture-root ${step.click}`);
    if (step.focus) await page.focus(`#fixture-root ${step.focus}`);
    if (step.hoverText)
      await page.getByText(step.hoverText, { exact: true }).first().hover();
    if (step.press) await page.keyboard.press(step.press);
    if (step.type) await page.keyboard.type(step.type);
    if (step.mouse) await page.mouse.move(...step.mouse);
    await page.waitForTimeout(step.wait ?? (step.hover ? 900 : 100));
  }
  await page.waitForTimeout(400);
  const png = await page.screenshot();
  const dom = flags.includes("--dom")
    ? await page.evaluate(() => document.body.innerHTML.replace(/></g, ">\n<"))
    : "";
  await page.close();
  return { png: PNG.sync.read(png), dom };
};
const react = await shoot(
  `http://localhost:${reactPort}/?id=${encodeURIComponent(id)}&theme=${theme}`,
);
const effect = await shoot(
  `http://localhost:${effectPort}/fixture/${theme}/${id}`,
);
const { width, height } = react.png;
const diff = new PNG({ width, height });
const changed = pixelmatch(
  react.png.data,
  effect.png.data,
  diff.data,
  width,
  height,
  { threshold: 0.1 },
);
const name = id.replaceAll("/", "_") + "." + theme;
writeFileSync(new URL(`${name}.react.png`, out), PNG.sync.write(react.png));
writeFileSync(new URL(`${name}.effect.png`, out), PNG.sync.write(effect.png));
writeFileSync(new URL(`${name}.diff.png`, out), PNG.sync.write(diff));
if (react.dom)
  console.log(`--- react\n${react.dom}\n--- effect\n${effect.dom}`);
console.log(
  `${id} ${theme}: ${changed} px differ (${((1 - changed / (width * height)) * 100).toFixed(2)}% match)`,
);
await browser.close();
