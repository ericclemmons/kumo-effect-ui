// Port of kumo-docs-astro/src/pages/components/breadcrumbs.mdx (drafted by scripts/port-mdx.mjs).
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  BreadcrumbsDemo,
  BreadcrumbsLoadingDemo,
  BreadcrumbsRootDemo,
  BreadcrumbsWithClipboardDemo,
  BreadcrumbsWithIconsDemo,
} from "../../demos/BreadcrumbsDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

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
          code: demoCode("BreadcrumbsDemo"),
          key: "BreadcrumbsDemo-2",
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
        h.p.children(
          "Breadcrumbs renders three strings of its own. Configure their application-wide defaults with ",
          h.code("KumoLocaleProvider"),
          ":",
        ),
        h.ul.children(
          h.li.children(
            h.code("breadcrumbs.label"),
            " names the ",
            h.code("nav"),
            " landmark. Default: “breadcrumb”.",
          ),
          h.li.children(
            h.code("breadcrumbs.copy"),
            " names the ",
            h.code("Breadcrumbs.Clipboard"),
            " button. Default: “Copy”.",
          ),
          h.li.children(
            h.code("breadcrumbs.copyTooltip"),
            " is the tooltip on the ",
            h.code("Breadcrumbs.Clipboard"),
            " button. Default: “Click to copy”.",
          ),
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
        h.p.children(
          "Pass ",
          h.code("aria-label"),
          " to ",
          h.code("Breadcrumbs"),
          " when one trail needs a different landmark name; it overrides the provider default.",
        ),
        h.p.children(
          "In a right-to-left layout (",
          h.code('dir="rtl"'),
          "), the separators point left, toward the current page, and the trail’s end margin moves to the left.",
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
