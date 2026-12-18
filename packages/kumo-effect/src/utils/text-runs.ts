import { Schema } from "effect";
import { View } from "effect/ui";
import { Html } from "effect/ui/html";

const TextRun = Html.component({
  name: "KumoTextRun",
  props: Schema.Struct({ text: Schema.String }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: ($) => $,
  view: (h) => View.text(h.props.text),
});

/**
 * Text as separate DOM text nodes, where React splits text at each JSX
 * expression (`{count}/{max} days` is four nodes). `View.children` merges
 * adjacent text into one node, and Chromium kerns across a merged node where
 * it doesn't across React's, so the glyphs shift. A child component places
 * its text straight into the parent, so each run keeps its own node.
 * `key` must be unique among the caller's children.
 */
export const textRuns = <M>(
  h: Html.H<M>,
  key: string,
  ...runs: ReadonlyArray<string | number>
) =>
  runs.map((run, i) =>
    TextRun(h, { key: `${key}/${i}`, props: { text: String(run) } }),
  );
