import { Schema } from "effect";
import { Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { FixturePage } from "./pages/FixturePage.ts";
import { AppRoute } from "./routes.ts";

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
});

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
}).make({
  init: ($) => ({ route: $.props.route }),
  update: ($, { route }) => $.set({ route }),
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) =>
      AppMessage.ChangedRoute({ route }),
    ),
  ],
  view: (h, { route }) =>
    AppRoute.match(route, {
      Fixture: (route) =>
        FixturePage(h, {
          key: AppRoute.printPath(route),
          props: { id: route.params["*"], theme: route.params.theme },
        }),
      Home: () => h.main("Kumo"),
      Component: (route) => h.main(`TODO ${route.params.name}`),
      NotFound: () => h.main("Not found"),
    }),
});
