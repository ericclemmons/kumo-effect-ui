// Port of kumo-docs-astro/src/pages/figma.mdx (drafted by scripts/port-mdx.mjs).
import { Callout } from "../../components/docs/Callout.ts";
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "figma",
  title: "Figma Resources",
  description:
    "Generate Figma components from Kumo definitions using the Figma plugin.",
  content: (d) => {
    const { h } = d;
    return [
      d.h2("Kumo Figma Plugin"),
      h.p.children(
        "The Kumo Figma plugin generates production-quality Figma components directly from Kumo component definitions. This keeps design and code in sync — components in Figma are generated from the same source of truth as the React components you use in code.",
      ),
      h.p.children(
        "The plugin reads from ",
        h.code("component-registry.json"),
        " and creates Figma ComponentSets with proper auto-layout, semantic color variable bindings, and all variant combinations.",
      ),
      d.h2("Local Development Setup"),
      h.p.children(
        "Follow these steps to build and test the Figma plugin locally on any Figma file.",
      ),
      d.h3("1. Build the Plugin"),
      h.p.children("From the repository root, run:"),
      d.code(highlight("bash", `pnpm --filter @cloudflare/kumo-figma build`)),
      h.p.children(
        "This generates theme data, loader data, and icons, then bundles the plugin code into ",
        h.code("src/code.js"),
        ".",
      ),
      d.h3("2. Import the Plugin in Figma"),
      h.p.children(
        "Open Figma Desktop (plugin development requires the desktop app, not the web version).",
      ),
      h.ol.children(
        h.li.children(
          "Go to ",
          h.strong.children("Plugins"),
          " in the menu bar",
        ),
        h.li.children(
          "Select ",
          h.strong.children("Development"),
          " → ",
          h.strong.children("Import plugin from manifest…"),
        ),
        h.li.children(
          "Navigate to ",
          h.code("packages/kumo-figma/src/manifest.json"),
          " in your local kumo repository",
        ),
      ),
      d.h3("3. Run the Plugin"),
      h.p.children(
        "Once imported, the plugin appears in your development plugins list.",
      ),
      h.ol.children(
        h.li.children(
          "Open any Figma file (or the Kumo design file if you have access)",
        ),
        h.li.children(
          "Go to ",
          h.strong.children("Plugins"),
          " → ",
          h.strong.children("Development"),
          " → ",
          h.strong.children("Kumo UI Kit Generator"),
        ),
      ),
      d.h3("4. Use the Plugin UI"),
      h.p.children(
        "The plugin opens a panel where you can select which components to generate. Click the component buttons to generate their Figma equivalents.",
      ),
      Callout(h, {
        type: "info",
        children: [
          h.p.children(
            h.strong.children("Note:"),
            " For components to bind to semantic color variables correctly, the\ntarget Figma file must have the ",
            h.code("kumo-colors"),
            " variable collection. Run the\ntoken sync script first if you’re setting up a new file.",
          ),
        ],
      }),
      d.h2("Environment Variables"),
      h.p.children(
        "The token sync script requires environment variables to authenticate with the Figma API and target the correct file.",
      ),
      d.h3("Setup"),
      h.ol.children(
        h.li.children(
          "Get a ",
          h.a
            .attr("href", "https://www.figma.com/developers/api#authentication")
            .children("Figma personal access token"),
          " from Figma Settings → Personal Access Tokens",
        ),
        h.li.children("Copy the environment template:"),
      ),
      d.code(
        highlight(
          "bash",
          `cp packages/kumo-figma/scripts/.env.example packages/kumo-figma/scripts/.env`,
        ),
      ),
      h.ol
        .attr("start", "3")
        .children(
          h.li.children(
            "Configure the environment variables in ",
            h.code(".env"),
          ),
        ),
      d.h3("Required Variables"),
      h.div
        .attrs({ style: "overflow-x: auto;" })
        .children(
          h.table.children(
            h.thead.children(
              h.tr.children(
                h.th.children("Variable"),
                h.th.children("Required"),
                h.th.children("Description"),
              ),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children(h.code("FIGMA_TOKEN")),
                h.td.children("Yes"),
                h.td.children(
                  "Your Figma personal access token for API authentication",
                ),
              ),
              h.tr.children(
                h.td.children(h.code("FIGMA_FILE_KEY")),
                h.td.children("Yes"),
                h.td.children(
                  "The file key from your Figma URL: ",
                  h.code("figma.com/file/{FILE_KEY}/..."),
                ),
              ),
              h.tr.children(
                h.td.children(h.code("FIGMA_COLLECTION_NAME")),
                h.td.children("No"),
                h.td.children(
                  "Variable collection name in Figma. Defaults to ",
                  h.code("kumo-colors"),
                ),
              ),
            ),
          ),
        ),
      d.code(
        highlight(
          "bash",
          `
# packages/kumo-figma/scripts/.env

FIGMA_TOKEN=figd_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
FIGMA_FILE_KEY=sKKZc6pC6W1TtzWBLxDGSU
FIGMA_COLLECTION_NAME=kumo-colors`,
        ),
      ),
      Callout(h, {
        type: "warning",
        children: [
          h.p.children(
            h.strong.children("Security:"),
            " Never commit your Figma token. The ",
            h.code(".env"),
            " file is gitignored.",
          ),
        ],
      }),
      d.h2("Token Sync"),
      h.p.children(
        "Before generating components, sync Kumo’s semantic color tokens to Figma. This creates the ",
        h.code("kumo-colors"),
        " variable collection that components bind to for consistent theming.",
      ),
      d.h3("Run Token Sync"),
      d.code(
        highlight("bash", `pnpm --filter @cloudflare/kumo-figma figma:sync`),
      ),
      h.p.children(
        "This parses tokens from ",
        h.code("theme-kumo.css"),
        ", resolves ",
        h.code("light-dark()"),
        " values for both modes, and pushes them to Figma via the Variables API.",
      ),
      d.h2("What Gets Generated"),
      h.p.children(
        "The Kumo Figma workflow produces two types of output in your target Figma file:",
      ),
      d.h3("1. Figma Variables (Token Sync)"),
      h.p.children(
        "The token sync script creates a ",
        h.code("kumo-colors"),
        " variable collection containing:",
      ),
      h.ul.children(
        h.li.children(
          h.strong.children("Color variables"),
          " — All semantic tokens like ",
          h.code("color-primary"),
          ", ",
          h.code("color-surface"),
          ", ",
          h.code("text-color-muted"),
        ),
        h.li.children(
          h.strong.children("Light and dark modes"),
          " — Each variable has values for both color schemes",
        ),
        h.li.children(
          h.strong.children("Theme overrides"),
          " — Extended modes like FedRAMP with their specific color overrides",
        ),
      ),
      h.p.children(
        "Variables appear in Figma’s Variables panel and can be used throughout your design file. When you switch modes, all bound colors update automatically.",
      ),
      d.h3("2. Figma Components (Plugin)"),
      h.p.children(
        "The plugin generates a ",
        h.strong.children("“ui kit”"),
        " page containing ComponentSets for each Kumo component:",
      ),
      h.ul.children(
        h.li.children(
          h.strong.children("ComponentSets with variants"),
          " — Each component (Button, Badge, Input, etc.) becomes a ComponentSet with all its variant combinations",
        ),
        h.li.children(
          h.strong.children("Variable bindings"),
          " — Fills, strokes, and text colors are bound to ",
          h.code("kumo-colors"),
          " variables, not hardcoded values",
        ),
        h.li.children(
          h.strong.children("Auto-layout"),
          " — Components use Figma auto-layout matching the CSS flexbox behavior",
        ),
        h.li.children(
          h.strong.children("Proper sizing"),
          " — Spacing, padding, border-radius, and font sizes match the code implementation",
        ),
      ),
      d.h4("Currently Generated Components (30+)"),
      h.p.children(
        "Badge, Banner, Breadcrumbs, Button, Checkbox, ClipboardText, Code, CodeBlock, Collapsible, Combobox, CommandPalette, Dialog, Dropdown, Empty, Input, InputArea, Label, LayerCard, LinkButton, Loader, MenuBar, Meter, Pagination, Radio, RefreshButton, Select, SensitiveInput, Surface, Switch, Table, Tabs, Text, Toast, Tooltip",
      ),
      d.h3("Destructive Sync"),
      h.p.children(
        "The plugin uses ",
        h.strong.children("destructive sync"),
        " — it purges all existing generated content and recreates everything fresh on each run. This ensures the Figma file always matches the current state of the codebase. Don’t manually edit generated components; your changes will be overwritten on the next sync.",
      ),
      d.h2("Complete Workflow"),
      h.p.children("The typical workflow when updating components:"),
      d.code(
        highlight(
          "bash",
          `
# 1. Make changes to Kumo components

# ...edit packages/kumo/src/components/...

# 2. Regenerate component registry

pnpm --filter @cloudflare/kumo codegen:registry

# 3. Sync tokens to Figma (if colors changed)

pnpm --filter @cloudflare/kumo-figma figma:sync

# 4. Build the plugin

pnpm --filter @cloudflare/kumo-figma build

# 5. Run in Figma: Plugins > Development > Kumo UI Kit Generator

`,
        ),
      ),
      d.h2("Plugin Architecture"),
      h.table.children(
        h.thead.children(
          h.tr.children(h.th.children("Directory"), h.th.children("Purpose")),
        ),
        h.tbody.children(
          h.tr.children(
            h.td.children(h.code("src/code.ts")),
            h.td.children("Main plugin entry point, orchestrates generators"),
          ),
          h.tr.children(
            h.td.children(h.code("src/ui.html")),
            h.td.children("Plugin UI (component selection panel)"),
          ),
          h.tr.children(
            h.td.children(h.code("src/generators/")),
            h.td.children(
              "30+ component generators (badge.ts, button.ts, etc.)",
            ),
          ),
          h.tr.children(
            h.td.children(h.code("src/parsers/")),
            h.td.children("Tailwind-to-Figma converters, registry parsing"),
          ),
          h.tr.children(
            h.td.children(h.code("scripts/")),
            h.td.children("Token sync script for Figma Variables API"),
          ),
        ),
      ),
      d.h2("Adding a New Component Generator"),
      h.p.children(
        "When you add a new component to Kumo, create a corresponding Figma generator:",
      ),
      h.ol.children(
        h.li.children("Create ", h.code("src/generators/yourcomponent.ts")),
        h.li.children("Import shared utilities from ", h.code("shared.ts")),
        h.li.children(
          "Register in the ",
          h.code("GENERATORS"),
          " array in ",
          h.code("code.ts"),
        ),
        h.li.children(
          "Run ",
          h.code("pnpm --filter @cloudflare/kumo-figma validate"),
          " to verify drift detection passes",
        ),
      ),
      h.p.children(
        "If a component doesn’t need Figma representation (utility or layout-only), add it to ",
        h.code("EXCLUDED_COMPONENTS"),
        " in ",
        h.code("drift-detection.test.ts"),
        ".",
      ),
      d.h2("Troubleshooting"),
      d.h3("“kumo-colors collection not found”"),
      h.p.children(
        "The target Figma file needs the variable collection. Run the token sync script first:",
      ),
      d.code(
        highlight("bash", `pnpm --filter @cloudflare/kumo-figma figma:sync`),
      ),
      d.h3("“Variable not found: color-primary”"),
      h.p.children(
        "Variable names must match the kumo-colors collection. Verify tokens synced correctly by checking the Variables panel in Figma.",
      ),
      d.h3("“Font not found”"),
      h.p.children(
        "The plugin uses Inter font, which is a default Figma font. Ensure you have it available in your Figma fonts.",
      ),
      d.h3("Plugin not appearing in menu"),
      h.p.children(
        "Make sure you’re using Figma Desktop (not web) and that you imported the manifest from the correct path: ",
        h.code("packages/kumo-figma/src/manifest.json"),
      ),
      d.h2("Related"),
      h.ul.children(
        h.li.children(
          h.a.attr("href", "/colors").children("Colors"),
          " — Semantic color token reference",
        ),
        h.li.children(
          h.a.attr("href", "/registry").children("Registry"),
          " — Component registry that the plugin reads from",
        ),
        h.li.children(
          h.a.attr("href", "/contributing").children("Contributing"),
          " — Adding new components and generators",
        ),
      ),
    ];
  },
});
