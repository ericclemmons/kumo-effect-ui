// Port of kumo-docs-astro/src/pages/registry.mdx (drafted by scripts/port-mdx.mjs).
import { Callout } from "../../components/docs/Callout.ts";
import { ComponentRegistryView } from "../../demos/RegistryDemo.ts";
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "registry",
  title: "Component Registry",
  description:
    "AI-readable component metadata for LLMs and code generation tools. Auto-generated from TypeScript types and component variants.",
  content: (d) => {
    const { h } = d;
    return [
      d.h2("Overview"),
      h.p.children(
        "The component registry is a machine-readable JSON file that describes all Kumo components, their props, variants, examples, and semantic tokens. It’s designed for AI agents, code generators, and other tooling.",
      ),
      h.p.children(
        h.a.attr("href", "/api/component-registry").children("View JSON API"),
      ),
      d.h2("Accessing the Registry"),
      d.h3("Via CLI"),
      d.code(
        highlight(
          "bash",
          `# List all components
npx @cloudflare/kumo ls

# Get docs for a specific component
npx @cloudflare/kumo doc Button`,
        ),
      ),
      d.h3("Via HTTP API"),
      d.code(
        highlight(
          "bash",
          `# JSON endpoint
curl https://kumo-ui.com/api/component-registry`,
        ),
      ),
      d.h3("Via jq (Local)"),
      d.code(
        highlight(
          "bash",
          `# Get Button props
jq '.components.Button.props' packages/kumo/ai/component-registry.json

# List components by category
jq '.search.byCategory' packages/kumo/ai/component-registry.json`,
        ),
      ),
      d.h2("Registry Contents"),
      Callout(h, {
        type: "info",
        children: [
          h.p.children(
            "The registry includes: component props with types and defaults, variant\noptions with descriptions, real code examples from stories, semantic color\ntokens used, and sub-components for compound patterns.",
          ),
        ],
      }),
      ComponentRegistryView(h),
    ];
  },
});
