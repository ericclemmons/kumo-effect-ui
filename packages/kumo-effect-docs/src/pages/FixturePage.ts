import { renderFixture, isRendered } from "@kumo-effect/kumo/fixtures";
import { Schema } from "effect";
import { HtmlHead, Html } from "effect/ui/html";
import fixtureCss from "../styles/fixture.css?url";
import { fixtureById } from "../fixtures/index.ts";
import { Theme } from "../routes.ts";

/** One oracle fixture, alone on the page, in `#fixture-root`. */
export const FixturePage = Html.component({
  name: "FixturePage",
  props: Schema.Struct({ id: Schema.String, theme: Theme }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $,
  head: ($) => [
    HtmlHead.link({ rel: "stylesheet", href: fixtureCss }),
    HtmlHead.htmlData("data-mode", $.props.theme),
    HtmlHead.bodyClass("bg-kumo-base"),
  ],
  view: (h) => {
    const fixture = fixtureById.get(h.props.id);
    const root = h.div.id("fixture-root").class("inline-block p-4");
    if (!fixture) return root.attr("data-missing", "unknown-fixture");
    if (!isRendered(fixture.component))
      return root.attr("data-missing", fixture.component);
    return root
      .attr("data-fixture-id", fixture.id)
      .children(renderFixture(h, fixture));
  },
});
