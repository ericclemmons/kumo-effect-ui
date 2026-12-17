// Port of kumo-docs-astro/src/pages/cli.mdx (drafted by scripts/port-mdx.mjs).
import { CLITerminal } from "../../demos/CLIDemo.ts";
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "cli",
  title: "CLI",
  description:
    "Install blocks, read component docs, export token rename maps, and get the AI usage guide from your terminal.",
  content: (d) => {
    const { h } = d;
    return [
      d.h2("Installation"),
      h.p.children(
        "The Kumo CLI is available via npx. No installation required.",
      ),
      d.code(highlight("bash", `npx @cloudflare/kumo help`)),
      d.h2("Commands"),
      d.h3("Blocks"),
      h.p.children(
        "Install copy-paste blocks into your project for full customization.",
      ),
      d.code(highlight("bash", `npx @cloudflare/kumo add PageHeader`)),
      h.p.children(
        "The default directory is ",
        h.code("src/components/kumo"),
        ". To choose another directory, run ",
        h.code("npx @cloudflare/kumo init"),
        " before adding a block. The CLI saves your choice in ",
        h.code("kumo.json"),
        ". Use ",
        h.code("npx @cloudflare/kumo blocks"),
        " to list available blocks.",
      ),
      d.h3("Component Registry"),
      h.p.children(
        "Access component documentation directly from your terminal.",
      ),
      d.code(
        highlight(
          "bash",
          `# List all Kumo components with categories
npx @cloudflare/kumo ls

# Get detailed documentation for a component
npx @cloudflare/kumo doc Button

# Get documentation for all components
npx @cloudflare/kumo docs`,
        ),
      ),
      d.h3("Token Migration"),
      h.p.children(
        "Use ",
        h.code("migrate"),
        " to export a rename map when a Kumo release changes token names. The command prints the map; it does not edit your files.",
      ),
      d.code(
        highlight(
          "bash",
          `# Save the rename map as JSON (the default format)
npx @cloudflare/kumo migrate --json > rename-map.json

# Print Tailwind class mappings as old-class -> new-class
npx @cloudflare/kumo migrate --classes

# Reverse the class mappings to go from new names to old names
npx @cloudflare/kumo migrate --classes --to-old

# Show migration help (also available as -h)
npx @cloudflare/kumo migrate --help`,
        ),
      ),
      h.p.children(
        "If the version you run has no pending token renames, the map is empty.",
      ),
      d.h3("AI Usage Guide"),
      h.p.children(
        "Use ",
        h.code("ai"),
        " to print the Markdown guide bundled with Kumo. It includes component APIs and usage conventions you can share with a coding assistant. The command reads a local file; it does not call an AI service.",
      ),
      d.code(highlight("bash", `npx @cloudflare/kumo ai`)),
      d.h2("Try it out"),
      h.p.children(
        "Try the block and component registry commands in the interactive terminal below. Run ",
        h.code("migrate"),
        " and ",
        h.code("ai"),
        " in your own terminal.",
      ),
      CLITerminal(h),
    ];
  },
});
