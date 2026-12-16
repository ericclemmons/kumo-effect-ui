import type { DocPage } from "../lib/page.ts";

// Every `src/pages/components/<slug>.ts` default-exports a `definePage(...)`.
// Adding a file adds the `/components/<slug>` route and its prerendered page.
const modules = import.meta.glob<DocPage>("./components/*.ts", {
  eager: true,
  import: "default",
});

export const componentPages: ReadonlyArray<DocPage> = Object.values(
  modules,
).sort((a, b) => a.slug.localeCompare(b.slug));

export const componentPageBySlug: ReadonlyMap<string, DocPage> = new Map(
  componentPages.map((page) => [page.slug, page]),
);
