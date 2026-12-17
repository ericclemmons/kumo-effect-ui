import { layerHttp } from "effect/ui/html/HtmlServerHttp";
import { document } from "virtual:effect/ui/document";
import { App } from "./App.ts";
import { fixtures } from "./fixtures/index.ts";
import {
  blockPageBySlug,
  blockPages,
  chartPageBySlug,
  chartPages,
  componentPageBySlug,
  componentPages,
  guidePageBySlug,
  guidePages,
} from "./pages/registry.ts";
import { changelogPage, changelogPageCount } from "./pages/changelog.ts";
import { AppRoute } from "./routes.ts";

export default layerHttp(App, {
  routes: AppRoute,
  document,
  base: import.meta.env.BASE_URL,
  status: (route) =>
    AppRoute.match(route, {
      Home: () => 200,
      Fixture: () => 200,
      Block: (route) => (blockPageBySlug.has(route.params.name) ? 200 : 404),
      Component: (route) =>
        componentPageBySlug.has(route.params.name) ? 200 : 404,
      Charts: () => (chartPageBySlug.has("index") ? 200 : 404),
      Chart: (route) =>
        route.params.name !== "index" && chartPageBySlug.has(route.params.name)
          ? 200
          : 404,
      Guide: (route) => (guidePageBySlug.has(route.params.name) ? 200 : 404),
      Changelog: () => 200,
      // Astro serves page 1 only at `/changelog`.
      ChangelogPage: (route) =>
        route.params.page > 1 && changelogPage(route.params.page) ? 200 : 404,
      NotFound: () => 404,
    }),
});

export const prerender = [
  AppRoute.Home.href(),
  ...blockPages.map((page) =>
    AppRoute.Block.href({ params: { name: page.slug } }),
  ),
  ...componentPages.map((page) =>
    AppRoute.Component.href({ params: { name: page.slug } }),
  ),
  ...chartPages.map((page) =>
    page.slug === "index"
      ? AppRoute.Charts.href()
      : AppRoute.Chart.href({ params: { name: page.slug } }),
  ),
  ...guidePages.map((page) =>
    AppRoute.Guide.href({ params: { name: page.slug } }),
  ),
  AppRoute.Changelog.href(),
  ...Array.from({ length: changelogPageCount - 1 }, (_, i) =>
    AppRoute.ChangelogPage.href({ params: { page: i + 2 } }),
  ),
  // Written to 404.html.
  "/404",
  ...fixtures.flatMap((fixture) =>
    (["light", "dark"] as const).map((theme) =>
      AppRoute.Fixture.href({ params: { theme, "*": fixture.id } }),
    ),
  ),
];
