// Runs one interaction script against the React reference (:4401) and the
// Effect UI app (:4400) and prints, after each step, the focused element and
// the open overlay popups, so keyboard, focus and dismissal can be compared.
//
//   STEPS='[{"click":"button"},{"press":"Tab"},{"press":"Escape"}]' \
//     node reference/behavior.mjs <fixture-id> [popupSelector]
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const kumo = createRequire(
  fileURLToPath(new URL("../../kumo/package.json", import.meta.url)),
);
const { chromium } = kumo("playwright");

const [
  id,
  popupSelector = "[role=dialog],[role=menu],[role=alertdialog],.kumo-tooltip-popup,[role=menubar] [role=menu]",
] = process.argv.slice(2);
const steps = JSON.parse(process.env.STEPS ?? "[]");
const browser = await chromium.launch();

const run = async (name, url) => {
  const page = await browser.newPage({
    viewport: { width: 640, height: 480 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  page.on("pageerror", (e) => console.log(`[${name} pageerror] ${e.message}`));
  await page.goto(url, { timeout: 90000 });
  await page.waitForSelector("#fixture-root[data-fixture-id]", {
    timeout: 90000,
  });
  await page.waitForTimeout(300);
  const lines = [];
  const snapshot = () =>
    page.evaluate((selector) => {
      const describe = (el) => {
        if (!el || el === document.body) return "body";
        const text = (el.getAttribute("aria-label") ?? el.textContent ?? "")
          .trim()
          .slice(0, 24);
        return `${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[role=${el.getAttribute("role")}]` : ""} "${text}"`;
      };
      const popups = [...document.querySelectorAll(selector)].map((el) => {
        const flags = [
          "data-open",
          "data-closed",
          "data-starting-style",
          "data-ending-style",
        ].filter((a) => el.hasAttribute(a));
        return `${describe(el)}{${flags.join(",")}${el.getAttribute("data-side") ? ` side=${el.getAttribute("data-side")}` : ""}}`;
      });
      return `focus=${describe(document.activeElement)} popups=[${popups.join(" ")}]`;
    }, popupSelector);
  for (const step of steps) {
    if (step.click)
      await page
        .click(`#fixture-root ${step.click}`, { timeout: 5000 })
        .catch((e) => lines.push(`click failed ${e.message.split("\n")[0]}`));
    if (step.clickText)
      await page
        .getByText(step.clickText, { exact: true })
        .first()
        .click({ timeout: 5000 })
        .catch((e) => lines.push(`click failed ${e.message.split("\n")[0]}`));
    if (step.hover) await page.hover(`#fixture-root ${step.hover}`);
    if (step.hoverText)
      await page.getByText(step.hoverText, { exact: true }).first().hover();
    if (step.press) await page.keyboard.press(step.press);
    if (step.mouse) await page.mouse.click(...step.mouse);
    await page.waitForTimeout(step.wait ?? 400);
    lines.push(`${JSON.stringify(step)} → ${await snapshot()}`);
  }
  await page.close();
  return lines;
};

const react = await run(
  "react",
  `http://localhost:4401/?id=${encodeURIComponent(id)}&theme=light`,
);
const effect = await run("effect", `http://localhost:4400/fixture/light/${id}`);
let same = 0;
for (let i = 0; i < react.length; i++) {
  if (react[i] === effect[i]) {
    same++;
    console.log(`  = ${react[i]}`);
  } else console.log(`  - react:  ${react[i]}\n  + effect: ${effect[i]}`);
}
console.log(`${id}: ${same}/${react.length} steps match`);
await browser.close();
