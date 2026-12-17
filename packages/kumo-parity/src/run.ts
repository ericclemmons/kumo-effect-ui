import fs from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";
import {
  VIEWPORTS,
  type Fixture,
  type Interaction,
  type Theme,
  type ViewportName,
} from "../fixtures/spec.ts";
import {
  focusOrder,
  newSideContext,
  open,
  preparePage,
  reset,
  runStep,
  snapshot,
  type Snapshot,
} from "./capture.ts";
import { diffImages } from "./compare.ts";

export type StateStatus =
  | "identical"
  | "different"
  | "missing"
  | "error"
  | "invalid";

export interface StateResult {
  key: string;
  suite: "components" | "docs";
  fixtureId: string;
  component: string;
  source: string;
  title: string;
  theme: Theme;
  viewport: ViewportName;
  /** `base`, `<interaction>/<step>` or `focus-order`. */
  state: string;
  status: StateStatus;
  message?: string;
  diffPixels?: number;
  diffRatio?: number;
  ariaEqual?: boolean;
  focusEqual?: boolean;
  referenceAria?: string;
  candidateAria?: string;
  referenceFocus?: string;
  candidateFocus?: string;
  images?: { reference?: string; candidate?: string; diff?: string };
}

/** One page load on each side, compared state by state. */
export interface Unit {
  suite: "components" | "docs";
  fixtureId: string;
  component: string;
  source: string;
  title: string;
  theme: Theme;
  viewport: ViewportName;
  referenceUrl: string;
  /** Undefined when there is no candidate: every state counts as missing. */
  candidateUrl?: string;
  fixtureApp: boolean;
  interactions: Interaction[];
  focusOrder: boolean;
}

export function componentUnits(
  fixtures: Fixture[],
  referenceBase: string,
  candidateBase: string,
  themes: Theme[],
  viewports: ViewportName[] | undefined,
): Unit[] {
  return fixtures.flatMap((fixture) =>
    themes.flatMap((theme) =>
      (fixture.viewports ?? ["desktop"])
        .filter((viewport) => !viewports || viewports.includes(viewport))
        .map((viewport): Unit => {
          const query = `/?fixture=${encodeURIComponent(fixture.id)}&theme=${theme}`;
          return {
            suite: "components",
            fixtureId: fixture.id,
            component: fixture.component,
            source: fixture.source,
            title: fixture.title,
            theme,
            viewport,
            referenceUrl: referenceBase + query,
            candidateUrl: candidateBase + query,
            fixtureApp: true,
            interactions: fixture.interactions ?? [],
            // Focus order does not depend on theme or viewport: record it once.
            focusOrder:
              Boolean(fixture.focusOrder) &&
              theme === themes[0] &&
              viewport === "desktop",
          };
        }),
    ),
  );
}

interface Side {
  page: Page;
}

async function capture(
  side: Side,
  unit: Unit,
  url: string,
  steps: Interaction | undefined,
): Promise<Snapshot[]> {
  if (!unit.fixtureApp) {
    // Docs pages run on a fake clock, which can only be installed on a fresh page.
    const page = await preparePage(side.page.context(), "manual");
    try {
      return await captureOn({ page }, unit, url, steps);
    } finally {
      await page.close();
    }
  }
  return captureOn(side, unit, url, steps);
}

async function captureOn(
  side: Side,
  unit: Unit,
  url: string,
  steps: Interaction | undefined,
): Promise<Snapshot[]> {
  const viewport = VIEWPORTS[unit.viewport];
  const failed = await open(side.page, {
    url,
    theme: unit.theme,
    viewport,
    fixtureApp: unit.fixtureApp,
  });
  if (failed) return [failed];
  const fullPage = !unit.fixtureApp;
  if (!steps) return [await snapshot(side.page, fullPage)];
  const out: Snapshot[] = [];
  for (const step of steps.steps) {
    try {
      await runStep(side.page, step);
      out.push(await snapshot(side.page, fullPage));
    } catch (error) {
      out.push({
        error: `step ${step.kind}: ${(error as Error).message.split("\n")[0]}`,
      });
      break;
    }
  }
  await reset(side.page);
  return out;
}

async function captureFocus(
  side: Side,
  unit: Unit,
  url: string,
): Promise<Snapshot> {
  const failed = await open(side.page, {
    url,
    theme: unit.theme,
    viewport: VIEWPORTS[unit.viewport],
    fixtureApp: unit.fixtureApp,
  });
  if (failed) return failed;
  return { focus: (await focusOrder(side.page)).join("\n") };
}

function judge(
  unit: Unit,
  state: string,
  reference: Snapshot | undefined,
  candidate: Snapshot | undefined,
  outDir: string,
  allImages = false,
): StateResult {
  const key = `${unit.suite}/${unit.fixtureId}/${unit.theme}/${unit.viewport}/${state}`;
  const base: StateResult = {
    key,
    suite: unit.suite,
    fixtureId: unit.fixtureId,
    component: unit.component,
    source: unit.source,
    title: unit.title,
    theme: unit.theme,
    viewport: unit.viewport,
    state,
    status: "identical",
  };
  if (!reference || reference.error)
    return {
      ...base,
      status: "invalid",
      message: `reference: ${reference?.error ?? "step did not run"}`,
    };
  // Without a candidate screenshot, still keep kumo's so the dashboard shows the target.
  const referenceOnly = (): StateResult["images"] => {
    if (!allImages || !reference.png) return undefined;
    const file = path.join(
      "images",
      `${key.replace(/[^a-zA-Z0-9-]+/g, "_")}.reference.png`,
    );
    fs.writeFileSync(path.join(outDir, file), reference.png);
    return { reference: file };
  };
  if (!unit.candidateUrl || !candidate)
    return {
      ...base,
      status: "missing",
      message: "no candidate",
      images: referenceOnly(),
    };
  if (candidate.missing)
    return {
      ...base,
      status: "missing",
      message: candidate.error,
      images: referenceOnly(),
    };
  if (candidate.error)
    return {
      ...base,
      status: "error",
      message: candidate.error,
      images: referenceOnly(),
    };

  const result: StateResult = { ...base };
  let identical = true;
  if (reference.png && candidate.png) {
    const diff = diffImages(reference.png, candidate.png, true);
    result.diffPixels = diff.diffPixels;
    result.diffRatio = diff.ratio;
    const name = key.replace(/[^a-zA-Z0-9-]+/g, "_");
    const write = (suffix: string, data: Buffer) => {
      const file = path.join("images", `${name}.${suffix}.png`);
      fs.writeFileSync(path.join(outDir, file), data);
      return file;
    };
    if (diff.diffPixels === 0 && allImages) {
      // Identical: one file serves as both sides.
      const file = write("both", reference.png);
      result.images = { reference: file, candidate: file };
    }
    if (diff.diffPixels > 0) {
      identical = false;
      result.images = {
        reference: write("reference", reference.png),
        candidate: write("candidate", candidate.png),
        diff: diff.diffPng && write("diff", diff.diffPng),
      };
    }
  }
  if (reference.aria !== undefined || candidate.aria !== undefined) {
    result.ariaEqual = reference.aria === candidate.aria;
    if (!result.ariaEqual) {
      identical = false;
      result.referenceAria = reference.aria;
      result.candidateAria = candidate.aria;
    }
  }
  result.focusEqual = reference.focus === candidate.focus;
  if (!result.focusEqual) {
    identical = false;
    result.referenceFocus = reference.focus;
    result.candidateFocus = candidate.focus;
  }
  result.status = identical ? "identical" : "different";
  return result;
}

export interface RunOptions {
  units: Unit[];
  outDir: string;
  workers: number;
  /** Also save screenshots of identical states (for the dashboard). */
  allImages?: boolean;
  onProgress?: (done: number, total: number) => void;
}

export async function runUnits({
  units,
  outDir,
  workers,
  allImages,
  onProgress,
}: RunOptions): Promise<StateResult[]> {
  fs.mkdirSync(path.join(outDir, "images"), { recursive: true });
  const browser = await chromium.launch({
    args: [
      "--font-render-hinting=none",
      "--disable-lcd-text",
      "--force-color-profile=srgb",
      "--disable-skia-runtime-opts",
      "--disable-partial-raster",
    ],
  });
  const results: StateResult[] = [];
  let next = 0;
  let done = 0;

  const worker = async () => {
    const referenceContext = await newSideContext(browser);
    const candidateContext = await newSideContext(browser);
    const reference: Side = { page: await preparePage(referenceContext) };
    const candidate: Side = { page: await preparePage(candidateContext) };
    while (next < units.length) {
      const unit = units[next++]!;
      const jobs: Array<{ name: string; interaction?: Interaction }> = [
        { name: "base" },
        ...unit.interactions.map((interaction) => ({
          name: interaction.name,
          interaction,
        })),
      ];
      for (const job of jobs) {
        const [refShots, candShots] = await Promise.all([
          capture(reference, unit, unit.referenceUrl, job.interaction),
          unit.candidateUrl
            ? capture(candidate, unit, unit.candidateUrl, job.interaction)
            : Promise.resolve([]),
        ]);
        const names = job.interaction
          ? job.interaction.steps.map(
              (step, i) =>
                `${job.name}/${i + 1}-${step.kind}${"key" in step ? `-${step.key}` : ""}`,
            )
          : ["base"];
        names.forEach((name, i) => {
          // A page that failed to open yields one error snapshot: apply it to every step.
          const ref =
            refShots.length === 1 && refShots[0]!.error
              ? refShots[0]
              : refShots[i];
          const cand =
            candShots.length === 1 && candShots[0]!.error
              ? candShots[0]
              : candShots[i];
          results.push(judge(unit, name, ref, cand, outDir, allImages));
        });
      }
      if (unit.focusOrder) {
        const [ref, cand] = await Promise.all([
          captureFocus(reference, unit, unit.referenceUrl),
          unit.candidateUrl
            ? captureFocus(candidate, unit, unit.candidateUrl)
            : Promise.resolve(undefined),
        ]);
        results.push(judge(unit, "focus-order", ref, cand, outDir, allImages));
      }
      onProgress?.(++done, units.length);
    }
    await referenceContext.close();
    await candidateContext.close();
  };

  try {
    await Promise.all(Array.from({ length: Math.max(1, workers) }, worker));
  } finally {
    await browser.close();
  }
  return results.sort((a, b) => a.key.localeCompare(b.key));
}
