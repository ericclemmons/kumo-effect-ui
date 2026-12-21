// Port of kumo-docs-astro/src/pages/components/badge.mdx (drafted by scripts/port-mdx.mjs).
import { ComponentExample } from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  BadgeColorVariantsDemo,
  BadgeDotDemo,
  BadgeIconDemo,
  BadgeInSentenceDemo,
  BadgeLinkDemo,
  BadgeSemanticVariantsDemo,
} from "../../demos/BadgeDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "badge",
  title: "Badge",
  description:
    "Displays a small label for status, categorization, or metadata.",
  sourceFile: "components/badge",
  content: (d) => {
    const { h } = d;
    return [
      ComponentExample(h, {
        code: effectDemoCode("BadgeSemanticVariantsDemo"),
        children: [BadgeSemanticVariantsDemo(h)],
      }),
      d.h2("Installation"),
      d.h3("Barrel"),
      d.code(
        effectCode(
          highlight("ts", `import { Badge } from "@kumo-effect/kumo";`),
        ),
      ),
      d.h3("Granular"),
      d.code(
        effectCode(
          highlight(
            "ts",
            `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Badge } from "@kumo-effect/kumo";`,
          ),
        ),
      ),
      d.h2("Usage"),
      d.code(
        effectCode(
          highlight(
            "ts",
            `import { Badge } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Badge(h, { variant: "secondary", children: "New" });`,
          ),
        ),
      ),
      d.h2("Examples"),
      d.h3("Primary Badges"),
      ComponentExample(h, {
        code: effectDemoCode("BadgeSemanticVariantsDemo"),
        key: "BadgeSemanticVariantsDemo-2",
        children: [BadgeSemanticVariantsDemo(h)],
      }),
      d.h3("Other color variants"),
      h.p.children(
        "Other color variants for specific products/use cases where the semantic badges aren’t enough to convey intended meaning or status.",
      ),
      ComponentExample(h, {
        code: effectDemoCode("BadgeColorVariantsDemo"),
        children: [BadgeColorVariantsDemo(h)],
      }),
      d.h3("Dot badges"),
      h.p.children(
        "Use ",
        h.code('appearance="dot"'),
        " for a subtle status indicator with a colored dot. Supported with ",
        h.code("success"),
        ", ",
        h.code("warning"),
        ", ",
        h.code("error"),
        ", and ",
        h.code("neutral"),
        " variants.",
      ),
      ComponentExample(h, {
        code: effectDemoCode("BadgeDotDemo"),
        children: [BadgeDotDemo(h)],
      }),
      d.h3("In a sentence"),
      ComponentExample(h, {
        code: effectDemoCode("BadgeInSentenceDemo"),
        children: [BadgeInSentenceDemo(h)],
      }),
      d.h3("With an icon"),
      effectOnly(
        h.p.children(
          "Filled badges accept icon data from ",
          h.code("@ericclemmons/kumo-effect-ui/icons"),
          " or a view function through ",
          h.code("icon"),
          ". Dot badges use their status dot and do not accept icons.",
        ),
      ),
      ComponentExample(h, {
        code: effectDemoCode("BadgeIconDemo"),
        children: [BadgeIconDemo(h)],
      }),
      d.h3("Linked badge"),
      h.p.children(
        "Wrap a badge in ",
        h.a.attr("href", "/components/link").children(h.code("Link")),
        " to make it navigable. The badge adds a ring when its ancestor link is hovered.",
      ),
      ComponentExample(h, {
        code: effectDemoCode("BadgeLinkDemo"),
        children: [BadgeLinkDemo(h)],
      }),
      d.h2("API Reference"),
      PropsTable(h, { component: "Badge", effect: effectProps("Badge") }),
    ];
  },
});
