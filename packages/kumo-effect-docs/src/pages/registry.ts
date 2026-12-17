import type { DocPage } from "../lib/page.ts";

// Every `src/pages/components/<slug>.ts` default-exports a `definePage(...)`.
// Adding a file adds the `/components/<slug>` route and its prerendered page;
// `src/pages/blocks/<slug>.ts` adds `/blocks/<slug>`.
const sorted = (modules: Record<string, DocPage>): ReadonlyArray<DocPage> =>
  Object.values(modules).sort((a, b) => a.slug.localeCompare(b.slug));
const bySlug = (pages: ReadonlyArray<DocPage>) =>
  new Map(pages.map((page) => [page.slug, page]));

export const blockPages = sorted(
  import.meta.glob<DocPage>("./blocks/*.ts", {
    eager: true,
    import: "default",
  }),
);

export const blockPageBySlug: ReadonlyMap<string, DocPage> = bySlug(blockPages);

export const componentPages = sorted(
  import.meta.glob<DocPage>("./components/*.ts", {
    eager: true,
    import: "default",
  }),
);

export const componentPageBySlug: ReadonlyMap<string, DocPage> =
  bySlug(componentPages);

// Every `src/pages/charts/<slug>.ts`; `index.ts` serves `/charts`.
export const chartPages = sorted(
  import.meta.glob<DocPage>("./charts/*.ts", {
    eager: true,
    import: "default",
  }),
);

export const chartPageBySlug: ReadonlyMap<string, DocPage> = bySlug(chartPages);

// Every `src/pages/guides/<slug>.ts` serves `/<slug>`.
export const guidePages = sorted(
  import.meta.glob<DocPage>("./guides/*.ts", {
    eager: true,
    import: "default",
  }),
);

export const guidePageBySlug: ReadonlyMap<string, DocPage> = bySlug(guidePages);
