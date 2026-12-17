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
  // kumo-docs-astro's `src/pages/charts`: `index` serves `/charts`.
  Charts: Route.make("/charts"),
  Chart: Route.make("/charts/:name", {
    params: { name: Schema.String },
  }),
  // kumo-docs-astro's `changelog/[...page].astro`: page 1 is `/changelog`.
  Changelog: Route.make("/changelog"),
  ChangelogPage: Route.make("/changelog/:page", {
    params: { page: Schema.FiniteFromString },
  }),
  // kumo-docs-astro's top-level pages, such as `/installation`.
  Guide: Route.make("/:name", {
    params: { name: Schema.String },
  }),
  NotFound: Route.make("/*"),
});
