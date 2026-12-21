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
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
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
          code: effectDemoCode("PageHeaderHeroDemo"),
          children: [PageHeaderHeroDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        ...d.effectJsxP(
          "PageHeader is a **block**, a page-level pattern. In Effect UI it ships in\nthe package: there is no `kumo add` CLI, so import it from the\n`blocks/page-header` entry point.",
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
                    `import { PageHeader } from "@kumo-effect/kumo/blocks/page-header";`,
                  ),
                ),
              ),
            ),
          ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Breadcrumbs } from "@kumo-effect/kumo";
import { PageHeader } from "@kumo-effect/kumo/blocks/page-header";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
  ChangedTab: { value: Schema.String },
});

export const Example = Html.component({
  name: "Example",
  model: Schema.Struct({ tab: Schema.String }),
  message: Message,
}).make({
  init: () => ({ tab: "overview" }),
  update: {
    ChangedTab: ($, { value }) => $.evolve({ tab: value }),
  },
  view: (h, { tab }) =>
    PageHeader(h, {
      breadcrumbs: Breadcrumbs(h, {
        children: [
          Breadcrumbs.Link(h, { href: "#", children: "Home" }),
          Breadcrumbs.Separator(h),
          Breadcrumbs.Link(h, { href: "#", children: "Projects" }),
          Breadcrumbs.Separator(h),
          Breadcrumbs.Current(h, { children: "My Project" }),
        ],
      }),
      tabs: [
        { label: "Overview", value: "overview" },
        { label: "Settings", value: "settings" },
      ],
      defaultTab: tab,
      onValueChange: (value) => Message.ChangedTab({ value }),
    }),
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        ComponentExample(h, {
          code: effectDemoCode("PageHeaderBasicDemo"),
          children: [PageHeaderBasicDemo(h)],
        }),
        d.h3("With Icons"),
        ComponentExample(h, {
          code: effectDemoCode("PageHeaderWithIconsDemo"),
          children: [PageHeaderWithIconsDemo(h)],
        }),
        d.h3("With Tabs"),
        ComponentExample(h, {
          code: effectDemoCode("PageHeaderWithTabsDemo"),
          children: [PageHeaderWithTabsDemo(h)],
        }),
        d.h3("With Actions"),
        ComponentExample(h, {
          code: effectDemoCode("PageHeaderWithActionsDemo"),
          children: [PageHeaderWithActionsDemo(h)],
        }),
        d.h3("With Title"),
        ComponentExample(h, {
          code: effectDemoCode("PageHeaderWithTitleDemo"),
          children: [PageHeaderWithTitleDemo(h)],
        }),
        d.h3("With Title and Description"),
        ComponentExample(h, {
          code: effectDemoCode("PageHeaderWithTitleDescriptionDemo"),
          children: [PageHeaderWithTitleDescriptionDemo(h)],
        }),
        d.h3("Complete Example"),
        d.p("Combining breadcrumbs, title, description, tabs, and actions."),
        ComponentExample(h, {
          code: effectDemoCode("PageHeaderCompleteDemo"),
          children: [PageHeaderCompleteDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "PageHeader",
          effect: effectProps("PageHeader"),
        }),
        d.h3("TabsItem"),
        effectOnly(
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
                    row("value", "string"),
                    row("label", "Children<M>"),
                    row("className", "string | undefined"),
                    row(
                      "render",
                      'View.PartTarget<"a" | "button"> | undefined',
                    ),
                    row("disabled", "boolean | undefined"),
                  ),
                ),
            ),
        ),
      ]),
    ];
  },
});
