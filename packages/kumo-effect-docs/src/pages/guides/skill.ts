// Port of kumo-docs-astro/src/pages/skill.astro.
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { designTips, DesignTips } from "../../components/skill/DesignTips.ts";
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "skill",
  title: "Design skill",
  description:
    "Cloudflare product design guidance for building and reviewing Kumo interfaces.",
  content: (d) => {
    const { h } = d;
    const installation = d.h2("Installation", "mt-0");
    const rules = d.h2("Rules");
    for (const { id, title } of designTips) {
      d.toc({ depth: 3, slug: id, text: title });
    }
    return [
      h.div.children(
        h.section.children(
          installation,
          CodeBlock(h, {
            code: highlight(
              "bash",
              "npx skills add cloudflare/kumo@kumo-design",
            ),
          }),
        ),
        h.section.children(
          rules,
          h.div.class("not-prose grid gap-16").children(DesignTips(h)),
        ),
      ),
    ];
  },
});
