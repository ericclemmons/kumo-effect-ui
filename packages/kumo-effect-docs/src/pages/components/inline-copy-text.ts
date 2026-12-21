// Port of kumo-docs-astro/src/pages/components/inline-copy-text.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  InlineCopyTextBasicDemo,
  InlineCopyTextResourceRowDemo,
  InlineCopyTextRichContentDemo,
} from "../../demos/InlineCopyTextDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "inline-copy-text",
  title: "Inline Copy Text",
  description: "A compact, borderless copy control for short inline values.",
  sourceFile: "components/inline-copy-text",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("InlineCopyTextBasicDemo"),
          children: [InlineCopyTextBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { InlineCopyText } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { InlineCopyText } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        h.p.children(
          "Use ",
          h.code("InlineCopyText"),
          " for short identifiers and values in dense interfaces such as table cells. Use ",
          h.a
            .attr("href", "/components/clipboard-text")
            .children(h.code("ClipboardText")),
          " when the value should appear in a read-only, input-like field with an always-visible copy button.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { InlineCopyText } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  InlineCopyText(h, {
    labels: { copyAction: "Copy database ID", copied: "Database ID copied" },
    children: "f86b3f10-32e9-4db7-ae95-84a1b2c3d4e5",
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Resource row"),
        h.p.children(
          "An enclosing Tailwind ",
          h.code("group"),
          " can reveal the copy icon when the entire row is hovered or receives focus within.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InlineCopyTextResourceRowDemo"),
          children: [InlineCopyTextResourceRowDemo(h)],
        }),
        d.h3("Rich content"),
        h.p.children(
          "String children are copied by default. When the children are not a string, provide the required ",
          h.code("value"),
          " prop with the value to copy. ",
          h.code("InlineCopyText"),
          " also accepts Text props such as ",
          h.code("variant"),
          ", ",
          h.code("size"),
          ", ",
          h.code("bold"),
          ", ",
          h.code("truncate"),
          ", and ",
          h.code("as"),
          "; heading variants are not supported.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InlineCopyTextRichContentDemo"),
          children: [InlineCopyTextRichContentDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "InlineCopyText",
          effect: effectProps("InlineCopyText"),
        }),
      ]),
    ];
  },
});
