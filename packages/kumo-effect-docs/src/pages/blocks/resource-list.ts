// Port of kumo-docs-astro/src/pages/blocks/resource-list.mdx.
import { Callout } from "../../components/docs/Callout.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ResourceListBasicDemo,
  ResourceListCompleteDemo,
  ResourceListWithUsageDemo,
} from "../../demos/ResourceListDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "resource-list",
  title: "Resource List",
  description:
    "A layout component for resource list pages with optional sidebar content.",
  sourceFile: "blocks/resource-list",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("ResourceListCompleteDemo"),
          children: [ResourceListCompleteDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        ...d.jsxP(
          "ResourceListPage is a **block** - a CLI-installed component\nthat you own and can customize. Unlike regular components, blocks are copied\ninto your project so you have full control over the code.",
        ),
        h.div.class("space-y-4").children(
          h.div.children(
            d.p("**1. Initialize Kumo config (first time only)**"),
            d.code(highlight("bash", `npx @cloudflare/kumo init`)),
          ),
          h.div.children(
            d.p("**2. Install the block**"),
            d.code(
              highlight("bash", `npx @cloudflare/kumo add ResourceListPage`),
            ),
          ),
          h.div.children(
            d.p("**3. Import from your local path**"),
            d.code(
              highlight(
                "tsx",
                `// The path depends on your kumo.json blocksDir setting
// Default: src/components/kumo/
import { ResourceListPage } from "./components/kumo/resource-list/resource-list";`,
              ),
            ),
          ),
        ),
        Callout(h, {
          type: "info",
          children: [
            d.p(
              "**Why blocks?** Blocks give you full ownership of the code,\nallowing you to customize layouts to fit your specific needs. They’re ideal\nfor page-level patterns that often need project-specific modifications.",
            ),
          ],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { ResourceListPage } from "./components/kumo/resource-list/resource-list";
import { Surface } from "@cloudflare/kumo";
import { DatabaseIcon } from "@phosphor-icons/react";

export default function DatabasesPage() {
  return (
    <ResourceListPage
      title="Databases"
      description="Manage your database instances and configurations"
      icon={<DatabaseIcon size={32} className="text-kumo-strong" />}
    >
      <Surface className="p-6">{/* Your resource list content */}</Surface>
    </ResourceListPage>
  );
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        d.p("A minimal resource list page with title, description, and icon."),
        ComponentExample(h, {
          code: demoCode("ResourceListBasicDemo"),
          children: [ResourceListBasicDemo(h)],
        }),
        d.h3("With Usage Sidebar"),
        d.p("Include a sidebar with usage examples or quick start guides."),
        ComponentExample(h, {
          code: demoCode("ResourceListWithUsageDemo"),
          children: [ResourceListWithUsageDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "ResourceListPage" }),
        d.p(
          "Use `children` for the main content, `usage` for sidebar examples or a quick-start guide,\nand `additionalContent` for other sidebar resources.",
        ),
      ]),
    ];
  },
});
