import { afterAll, expect, test } from "vite-plus/test";
import { commands as vitestCommands } from "vite-plus/test/browser";
import type { DocsPageResult } from "../src/docs-parity.ts";

// Registered in vitest.config.ts from src/docs-parity.ts.
const commands = vitestCommands as unknown as {
  docsPage: (
    route: string,
    theme: "light" | "dark",
    width: number,
  ) => Promise<DocsPageResult>;
  docsRoutes: () => Promise<string[]>;
};

// `pnpm parity:test docs` runs every docs page, `pnpm parity:test /components/button`
// one; any other filter (component names) skips docs.
const wanted = String(import.meta.env.PARITY_COMPONENTS ?? "")
  .split(",")
  .map((name) => name.trim().toLowerCase())
  .filter(Boolean);
const docsWanted =
  !wanted.length || wanted.some((w) => w === "docs" || w.startsWith("/"));
const onlyRoutes = wanted.filter((w) => w.startsWith("/"));
const routes = docsWanted
  ? (await commands.docsRoutes()).filter(
      (r) => !onlyRoutes.length || onlyRoutes.includes(r),
    )
  : [];

const cases = routes.flatMap((route) =>
  (["light", "dark"] as const).flatMap((theme) =>
    [1440, 390].map((width) => ({ route, theme, width })),
  ),
);

/** One row per docs state in `.vitest-parity/docs.<shard>.json`, for agents without a browser. */
interface DocsRow {
  route: string;
  theme: "light" | "dark";
  width: number;
  status: "identical" | "different" | "error";
  diffPixels?: number;
  /** [kumo-docs-astro, Effect UI] full-page heights. */
  heights?: [number, number];
  /** The whole canonical-DOM line diff (light 1440 only, as page-parity does). */
  domDiff?: string[];
  images?: { astro: string; effect: string; diff: string };
  /** Effect-only elements (`data-parity-skip`) with no kumo-ui.com counterpart, compared unblanked. */
  effectOnlyUnmatched?: number;
  message?: string;
}

/**
 * Docs pages, kumo-docs-astro against the Effect UI docs, with page-parity's
 * checks. Test names start with `docs:`, so the component score leaves them out.
 */
export function docsTests(shard: number, shards: number) {
  const rows: DocsRow[] = [];
  afterAll(async () => {
    if (!rows.length) return;
    await vitestCommands.writeFile(
      `.vitest-parity/docs.${shard}.json`,
      JSON.stringify(
        { finishedAt: new Date().toISOString(), results: rows },
        null,
        2,
      ),
    );
  });
  for (const { route, theme, width } of cases.filter(
    (_, i) => i % shards === shard,
  ))
    test(
      `docs: ${route} ${theme} ${width}`,
      { timeout: 300_000 },
      async (ctx) => {
        const row: DocsRow = { route, theme, width, status: "error" };
        rows.push(row);
        const result = await commands
          .docsPage(route, theme, width)
          .catch((error: Error) => {
            row.message = error.message;
            throw error;
          });
        row.diffPixels = result.diffPixels;
        row.heights = result.heights;
        if (result.domDiff?.length) row.domDiff = result.domDiff;
        if (result.effectOnlyUnmatched)
          row.effectOnlyUnmatched = result.effectOnlyUnmatched;
        row.status =
          result.diffPixels ||
          row.domDiff ||
          result.heights[0] !== result.heights[1]
            ? "different"
            : "identical";
        if (result.images) {
          const [astro, effect, diff] = result.images;
          // On disk too, beside the component failures, for agents without Vitest UI.
          const stem = `.vitest-parity/images/docs${route.replaceAll("/", "_")}.${theme}.${width}`;
          row.images = {
            astro: `${stem}.astro.png`,
            effect: `${stem}.effect.png`,
            diff: `${stem}.diff.png`,
          };
          await Promise.all(
            (
              [
                ["astro", astro],
                ["effect", effect],
                ["diff", diff],
              ] as const
            ).map(([side, body]) =>
              vitestCommands.writeFile(`${stem}.${side}.png`, body, "base64"),
            ),
          );
          for (const [name, body] of [
            ["kumo-docs-astro (baseline)", astro],
            ["Effect UI docs", effect],
            [`diff: ${result.diffPixels} px`, diff],
          ] as const)
            await ctx.annotate(name, "screenshot", {
              contentType: "image/png",
              body,
            });
        }
        if (result.domDiff)
          // A string, so the JSON report keeps the lines instead of `[ …(40) ]`.
          expect
            .soft(result.domDiff.slice(0, 40).join("\n"), "canonical DOM")
            .toBe("");
        expect.soft(result.heights[1], "page height").toBe(result.heights[0]);
        expect
          .soft(result.diffPixels, `${result.diffPixels} px differ`)
          .toBe(0);
      },
    );
}
