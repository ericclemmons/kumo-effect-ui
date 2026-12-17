import { Schema } from "effect";
import { Route } from "effect/ui";

export const Theme = Schema.Literals(["light", "dark"]);

export const AppRoute = Route.union({
  Home: Route.make("/"),
  // `/fixture/<theme>/<fixture id>`, ids keep their slashes.
  Fixture: Route.make("/fixture/:theme/*", {
    params: { theme: Theme, "*": Schema.String },
  }),
  Block: Route.make("/blocks/:name", {
    params: { name: Schema.String },
  }),
  Component: Route.make("/components/:name", {
    params: { name: Schema.String },
  }),
  NotFound: Route.make("/*"),
});
