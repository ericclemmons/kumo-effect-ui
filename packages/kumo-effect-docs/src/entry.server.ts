import { layerHttp } from "effect/ui/html/HtmlServerHttp";
import { document } from "virtual:effect/ui/document";
import { App } from "./App.ts";
import { fixtures } from "./fixtures/index.ts";
import { AppRoute } from "./routes.ts";

export default layerHttp(App, { routes: AppRoute, document, base: import.meta.env.BASE_URL });

export const prerender = [
  AppRoute.Home.href(),
  ...fixtures.flatMap((fixture) =>
    (["light", "dark"] as const).map((theme) =>
      AppRoute.Fixture.href({ params: { id: fixture.id }, search: { theme } }),
    ),
  ),
];
