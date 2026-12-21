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
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          code: effectDemoCode("BreadcrumbsWithIconsDemo"),
          children: [BreadcrumbsWithIconsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Breadcrumbs } from "@kumo-effect/kumo";`),
          ),
        }),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        ComponentExample(h, {
          code: effectDemoCode("BreadcrumbsDemo"),
          children: [BreadcrumbsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        ComponentExample(h, {
          code: effectDemoCode("BreadcrumbsDemo"),
          key: "BreadcrumbsDemo-2",
          children: [BreadcrumbsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h3("Loading"),
        ComponentExample(h, {
          code: effectDemoCode("BreadcrumbsLoadingDemo"),
          children: [BreadcrumbsLoadingDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h3("Root"),
        ComponentExample(h, {
          code: effectDemoCode("BreadcrumbsRootDemo"),
          children: [BreadcrumbsRootDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h3("Clipboard"),
        ComponentExample(h, {
          code: effectDemoCode("BreadcrumbsWithClipboardDemo"),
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
        PropsTable(h, {
          component: "Breadcrumbs",
          effect: effectProps("Breadcrumbs"),
        }),
        d.h3("Breadcrumbs.Link"),
        PropsTable(h, {
          component: "Breadcrumbs.Link",
          effect: effectProps("Breadcrumbs.Link"),
        }),
        d.h3("Breadcrumbs.Current"),
        PropsTable(h, {
          component: "Breadcrumbs.Current",
          effect: effectProps("Breadcrumbs.Current"),
        }),
        d.h3("Breadcrumbs.Separator"),
        PropsTable(h, {
          component: "Breadcrumbs.Separator",
          effect: effectProps("Breadcrumbs.Separator"),
        }),
        d.h3("Breadcrumbs.Clipboard"),
        PropsTable(h, {
          component: "Breadcrumbs.Clipboard",
          effect: effectProps("Breadcrumbs.Clipboard"),
        }),
      ]),
    ];
  },
});
