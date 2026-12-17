import type { Theme, ViewportName } from "../fixtures/spec.ts";
import type { Unit } from "./run.ts";

export const DEFAULT_DOCS_REFERENCE = "https://kumo-ui.com";

/** Every page in the reference docs sitemap, as paths. */
export async function docsPaths(referenceBase: string): Promise<string[]> {
  const index = await (
    await fetch(`${referenceBase}/sitemap-index.xml`)
  ).text();
  const sitemaps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1]!,
  );
  const paths = new Set<string>();
  for (const sitemap of sitemaps) {
    const xml = await (await fetch(sitemap)).text();
    for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g))
      paths.add(new URL(loc!).pathname);
  }
  return [...paths].sort();
}

export async function docsVersion(
  referenceBase: string,
): Promise<Record<string, string> | undefined> {
  try {
    return (await (
      await fetch(`${referenceBase}/api/version`)
    ).json()) as Record<string, string>;
  } catch {
    return undefined;
  }
}

export function docsUnits(
  paths: string[],
  referenceBase: string,
  candidateBase: string | undefined,
  themes: Theme[],
  viewports: ViewportName[],
): Unit[] {
  return paths.flatMap((pathname) =>
    themes.flatMap((theme) =>
      viewports.map((viewport): Unit => ({
        suite: "docs",
        fixtureId:
          pathname === "/"
            ? "home"
            : pathname.replace(/^\/|\/$/g, "").replace(/\//g, "~"),
        component: pathname.split("/").filter(Boolean)[0] ?? "home",
        source: "docs",
        title: pathname,
        theme,
        viewport,
        referenceUrl: referenceBase + pathname,
        candidateUrl: candidateBase && candidateBase + pathname,
        fixtureApp: false,
        interactions: [],
        focusOrder: false,
      })),
    ),
  );
}
