// Port of kumo-docs-astro/src/pages/components/breadcrumbs.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  BreadcrumbsDemo,
  BreadcrumbsLoadingDemo,
  BreadcrumbsRootDemo,
  BreadcrumbsWithClipboardDemo,
  BreadcrumbsWithIconsDemo,
} from "../../demos/BreadcrumbsDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

export default definePage({
  slug: "breadcrumbs",
  title: "Breadcrumbs",
  description:
    "A navigation component that shows the current page's location within a navigational hierarchy.",
  sourceFile: "components/breadcrumbs",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("BreadcrumbsWithIconsDemo"),
          children: [BreadcrumbsWithIconsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        CodeBlock(h, {
          code: highlight(
            "tsx",
            `import { Breadcrumbs } from "@cloudflare/kumo";`,
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        ComponentExample(h, {
          code: demoCode("BreadcrumbsDemo"),
          children: [BreadcrumbsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        ComponentExample(h, {
          key: "BreadcrumbsDemo:2",
          code: demoCode("BreadcrumbsDemo"),
          children: [BreadcrumbsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Loading"),
        ComponentExample(h, {
          code: demoCode("BreadcrumbsLoadingDemo"),
          children: [BreadcrumbsLoadingDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Root"),
        ComponentExample(h, {
          code: demoCode("BreadcrumbsRootDemo"),
          children: [BreadcrumbsRootDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Clipboard"),
        ComponentExample(h, {
          code: demoCode("BreadcrumbsWithClipboardDemo"),
          children: [BreadcrumbsWithClipboardDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Localization"),
        d.p(
          "Breadcrumbs renders three strings of its own. Configure their application-wide defaults with `KumoLocaleProvider`:",
        ),
        h.ul.children(
          "\n",
          h.li.children(
            ...inline(
              h,
              "`breadcrumbs.label` names the `nav` landmark. Default: “breadcrumb”.",
            ),
          ),
          "\n",
          h.li.children(
            ...inline(
              h,
              "`breadcrumbs.copy` names the `Breadcrumbs.Clipboard` button. Default: “Copy”.",
            ),
          ),
          "\n",
          h.li.children(
            ...inline(
              h,
              "`breadcrumbs.copyTooltip` is the tooltip on the `Breadcrumbs.Clipboard` button. Default: “Click to copy”.",
            ),
          ),
          "\n",
        ),
        d.code(
          highlight(
            "tsx",
            `<KumoLocaleProvider
  translations={{
    breadcrumbs: {
      label: "Fil d'Ariane",
      copy: "Copier",
      copyTooltip: "Cliquer pour copier",
    },
  }}
>
  <App />
</KumoLocaleProvider>`,
          ),
        ),
        d.p(
          "Pass `aria-label` to `Breadcrumbs` when one trail needs a different landmark name; it overrides the provider default.",
        ),
        d.p(
          'In a right-to-left layout (`dir="rtl"`), the separators point left, toward the current page, and the trail’s end margin moves to the left.',
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Breadcrumbs"),
        PropsTable(h, { component: "Breadcrumbs" }),
        d.h3("Breadcrumbs.Link"),
        PropsTable(h, { component: "Breadcrumbs.Link" }),
        d.h3("Breadcrumbs.Current"),
        PropsTable(h, { component: "Breadcrumbs.Current" }),
        d.h3("Breadcrumbs.Separator"),
        PropsTable(h, { component: "Breadcrumbs.Separator" }),
        d.h3("Breadcrumbs.Clipboard"),
        PropsTable(h, { component: "Breadcrumbs.Clipboard" }),
      ]),
    ];
  },
});
