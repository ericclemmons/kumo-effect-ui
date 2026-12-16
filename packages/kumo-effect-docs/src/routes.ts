import { Effect, Schema } from "effect";
import { Route } from "effect/ui";

export const Theme = Schema.Literals(["light", "dark"]);

export const AppRoute = Route.union({
  Home: Route.make("/"),
  Fixture: Route.make("/fixture/:id", {
    params: { id: Schema.String },
    search: {
      theme: Theme.pipe(Schema.withDecodingDefaultKey(Effect.succeed("light" as const))),
    },
  }),
  Component: Route.make("/components/:name", { params: { name: Schema.String } }),
  NotFound: Route.make("/*"),
});
