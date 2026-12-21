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
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          code: effectDemoCode("ResourceListCompleteDemo"),
          children: [ResourceListCompleteDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        ...d.effectJsxP(
          "ResourceListPage is a **block**, a page-level layout. In Effect UI it ships\nin the package: there is no `kumo add` CLI, so import it from the\n`blocks/resource-list` entry point.",
        ),
        h.div
          .class("space-y-4")
          .children(
            h.div.children(
              d.effectP("**1. Install the package**"),
              d.code(
                effectCode(
                  highlight(
                    "bash",
                    `npm install @ericclemmons/kumo-effect-ui effect`,
                  ),
                ),
              ),
            ),
            h.div.children(
              d.effectP("**2. Import it**"),
              d.code(
                effectCode(
                  highlight(
                    "ts",
                    `import { ResourceListPage } from "@kumo-effect/kumo/blocks/resource-list";`,
                  ),
                ),
              ),
            ),
          ),
        Callout(h, {
          type: "info",
          children: [
            d.effectP(
              "**Why blocks?** Blocks are page-level patterns. In Effect UI they ship\nin the package like components. To change the layout, copy\n`resource-list.ts` from the package source into your project and edit it.",
            ),
          ],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Icon, Surface } from "@kumo-effect/kumo";
import { ResourceListPage } from "@kumo-effect/kumo/blocks/resource-list";
import { DatabaseIcon } from "@kumo-effect/kumo/icons/Database";
import type { Html } from "effect/ui/html";

export const DatabasesPage = <M>(h: Html.H<M>) =>
  ResourceListPage(h, {
    title: "Databases",
    description: "Manage your database instances and configurations",
    icon: Icon(h, DatabaseIcon, { size: 32, className: "text-kumo-strong" }),
    children: Surface(h, {
      className: "p-6",
      children: [/* Your resource list content */],
    }),
  });`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        d.p("A minimal resource list page with title, description, and icon."),
        ComponentExample(h, {
          code: effectDemoCode("ResourceListBasicDemo"),
          children: [ResourceListBasicDemo(h)],
        }),
        d.h3("With Usage Sidebar"),
        d.p("Include a sidebar with usage examples or quick start guides."),
        ComponentExample(h, {
          code: effectDemoCode("ResourceListWithUsageDemo"),
          children: [ResourceListWithUsageDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "ResourceListPage",
          effect: effectProps("ResourceListPage"),
        }),
        d.p(
          "Use `children` for the main content, `usage` for sidebar examples or a quick-start guide,\nand `additionalContent` for other sidebar resources.",
        ),
      ]),
    ];
  },
});
