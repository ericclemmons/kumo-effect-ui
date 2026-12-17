// Port of kumo-docs-astro/src/pages/blocks/page-header.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  PageHeaderBasicDemo,
  PageHeaderCompleteDemo,
  PageHeaderHeroDemo,
  PageHeaderWithActionsDemo,
  PageHeaderWithIconsDemo,
  PageHeaderWithTabsDemo,
  PageHeaderWithTitleDemo,
  PageHeaderWithTitleDescriptionDemo,
} from "../../demos/PageHeaderDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

const CELL = "px-4 py-3";

export default definePage({
  slug: "page-header",
  title: "Page Header",
  description:
    "A composite component that combines breadcrumbs and tabs for page navigation.",
  sourceFile: "blocks/page-header",
  content: (d) => {
    const { h } = d;
    const row = (property: string, type: string) =>
      h.tr
        .class("border-b border-kumo-hairline")
        .children(
          h.td.class(`${CELL} font-mono text-xs`).children(property),
          h.td.class(`${CELL} font-mono text-xs`).children(type),
        );
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("PageHeaderHeroDemo"),
          children: [PageHeaderHeroDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        ...d.jsxP(
          "PageHeader is a **block** - a CLI-installed component that you\nown and can customize. Unlike regular components, blocks are copied into\nyour project so you have full control over the code.",
        ),
        h.div.class("space-y-4").children(
          h.div.children(
            d.p("**1. Initialize Kumo config (first time only)**"),
            d.code(highlight("bash", `npx @cloudflare/kumo init`)),
          ),
          h.div.children(
            d.p("**2. Install the block**"),
            d.code(highlight("bash", `npx @cloudflare/kumo add PageHeader`)),
          ),
          h.div.children(
            d.p("**3. Import from your local path**"),
            d.code(
              highlight(
                "tsx",
                `// The path depends on your kumo.json blocksDir setting
// Default: src/components/kumo/
import { PageHeader } from "./components/kumo/page-header/page-header";`,
              ),
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { PageHeader } from "./components/kumo/page-header/page-header";
import { Breadcrumbs } from "@cloudflare/kumo";

export default function Example() {
  return (
    <PageHeader
      breadcrumbs={
        <Breadcrumbs>
          <Breadcrumbs.Link href="#">Home</Breadcrumbs.Link>
          <Breadcrumbs.Separator />
          <Breadcrumbs.Link href="#">Projects</Breadcrumbs.Link>
          <Breadcrumbs.Separator />
          <Breadcrumbs.Current>My Project</Breadcrumbs.Current>
        </Breadcrumbs>
      }
      tabs={[
        { label: "Overview", value: "overview" },
        { label: "Settings", value: "settings" },
      ]}
      defaultTab="overview"
      onValueChange={(value) => {
        console.log(value);
      }}
    />
  );
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        ComponentExample(h, {
          code: demoCode("PageHeaderBasicDemo"),
          children: [PageHeaderBasicDemo(h)],
        }),
        d.h3("With Icons"),
        ComponentExample(h, {
          code: demoCode("PageHeaderWithIconsDemo"),
          children: [PageHeaderWithIconsDemo(h)],
        }),
        d.h3("With Tabs"),
        ComponentExample(h, {
          code: demoCode("PageHeaderWithTabsDemo"),
          children: [PageHeaderWithTabsDemo(h)],
        }),
        d.h3("With Actions"),
        ComponentExample(h, {
          code: demoCode("PageHeaderWithActionsDemo"),
          children: [PageHeaderWithActionsDemo(h)],
        }),
        d.h3("With Title"),
        ComponentExample(h, {
          code: demoCode("PageHeaderWithTitleDemo"),
          children: [PageHeaderWithTitleDemo(h)],
        }),
        d.h3("With Title and Description"),
        ComponentExample(h, {
          code: demoCode("PageHeaderWithTitleDescriptionDemo"),
          children: [PageHeaderWithTitleDescriptionDemo(h)],
        }),
        d.h3("Complete Example"),
        d.p("Combining breadcrumbs, title, description, tabs, and actions."),
        ComponentExample(h, {
          code: demoCode("PageHeaderCompleteDemo"),
          children: [PageHeaderCompleteDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "PageHeader" }),
        d.h3("TabsItem"),
        h.div
          .class("overflow-x-auto")
          .children(
            h.table
              .class("w-full text-sm")
              .children(
                h.thead.children(
                  h.tr
                    .class("border-b border-kumo-hairline")
                    .children(
                      h.th
                        .class(`${CELL} text-left font-semibold`)
                        .children("Property"),
                      h.th
                        .class(`${CELL} text-left font-semibold`)
                        .children("Type"),
                    ),
                ),
                h.tbody.children(
                  row("label", "string"),
                  row("value", "string"),
                ),
              ),
          ),
      ]),
    ];
  },
});
