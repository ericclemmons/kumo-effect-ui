import { Effect, Layer } from "effect";
import { Router } from "effect/ui";
import { BrowserRouter, HtmlHydrate } from "effect/ui/html";
import { App } from "./App.ts";
import { AppRoute } from "./routes.ts";
import "./scripts/code-block-copy.ts";

const state = JSON.parse(
  document.getElementById("state")?.textContent ?? "null",
);

HtmlHydrate.hydrate(
  App,
  Router.props(AppRoute),
  document.getElementById("app")!,
  state,
).pipe(
  Layer.provide(
    BrowserRouter.layer({ routes: AppRoute, base: import.meta.env.BASE_URL }),
  ),
  Layer.launch,
  Effect.runFork,
);
