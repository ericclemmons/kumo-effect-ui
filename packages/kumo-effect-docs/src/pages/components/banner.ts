// Port of kumo-docs-astro/src/pages/components/banner.mdx (drafted by scripts/port-mdx.mjs).
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  BannerAlertDemo,
  BannerCompactDemo,
  BannerCompactWithCtaDemo,
  BannerCompactWithoutActionDemo,
  BannerCustomContentDemo,
  BannerDefaultDemo,
  BannerErrorDemo,
  BannerSecondaryDemo,
  BannerVariantsDemo,
  BannerWithActionDemo,
  BannerWithActionsDemo,
  BannerWithIconDemo,
  BannerWithLinksDemo,
} from "../../demos/BannerDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "banner",
  title: "Banner",
  description:
    "Displays contextual inline messages for informational, alert, or error states.",
  sourceFile: "components/banner",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("BannerVariantsDemo"),
          children: [BannerVariantsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: highlight("tsx", `import { Banner } from "@cloudflare/kumo";`),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: highlight(
            "tsx",
            `import { Banner } from "@cloudflare/kumo/components/banner";`,
          ),
        }),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Banner } from "@cloudflare/kumo";
import { Info } from "@phosphor-icons/react";

export default function Example() {
  return (
    <Banner
      icon={<Info weight="fill" />}
      title="Update available"
      description="A new version is ready to install."
    />
  );
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Variants"),
        d.h4("Default"),
        ComponentExample(h, {
          code: demoCode("BannerDefaultDemo"),
          children: [BannerDefaultDemo(h)],
        }),
        d.h4("Alert"),
        ComponentExample(h, {
          code: demoCode("BannerAlertDemo"),
          children: [BannerAlertDemo(h)],
        }),
        d.h4("Error"),
        ComponentExample(h, {
          code: demoCode("BannerErrorDemo"),
          children: [BannerErrorDemo(h)],
        }),
        d.h4("Secondary"),
        ComponentExample(h, {
          code: demoCode("BannerSecondaryDemo"),
          children: [BannerSecondaryDemo(h)],
        }),
        d.h3("With icon"),
        ComponentExample(h, {
          code: demoCode("BannerWithIconDemo"),
          children: [BannerWithIconDemo(h)],
        }),
        d.h3("With action"),
        ComponentExample(h, {
          code: demoCode("BannerWithActionDemo"),
          children: [BannerWithActionDemo(h)],
        }),
        d.h3("With multiple actions"),
        ComponentExample(h, {
          code: demoCode("BannerWithActionsDemo"),
          children: [BannerWithActionsDemo(h)],
        }),
        d.h3("With link actions"),
        h.p.children(
          "Pass ",
          h.code("href"),
          " to render a ",
          h.code("Banner.Action"),
          " as a link. It renders through your app’s ",
          h.a
            .attr("href", "/components/link#framework-integration-linkprovider")
            .children(h.code("LinkProvider")),
          " component, so it uses client-side routing once ",
          h.code("LinkProvider"),
          " is configured with your router’s link. Use ",
          h.code("external"),
          " to open the link in a new tab.",
        ),
        ComponentExample(h, {
          code: demoCode("BannerWithLinksDemo"),
          children: [BannerWithLinksDemo(h)],
        }),
        h.p.children(
          "Disabled link actions render a disabled button, preventing navigation.",
        ),
        d.h3("Compact size"),
        h.p.children(
          "Use ",
          h.code('size="sm"'),
          " in dialogs and other space-constrained contexts. Here, a banner should support the surrounding experience without competing with its primary action, so prefer a Kumo ",
          h.code("Link"),
          " that renders inline with the description. When greater emphasis is warranted, use ",
          h.code("Banner.Action"),
          ", which renders at the trailing end.",
        ),
        d.h4("With inline link"),
        ComponentExample(h, {
          code: demoCode("BannerCompactDemo"),
          children: [BannerCompactDemo(h)],
        }),
        d.h4("With CTA"),
        ComponentExample(h, {
          code: demoCode("BannerCompactWithCtaDemo"),
          children: [BannerCompactWithCtaDemo(h)],
        }),
        d.h4("Without action"),
        ComponentExample(h, {
          code: demoCode("BannerCompactWithoutActionDemo"),
          children: [BannerCompactWithoutActionDemo(h)],
        }),
        d.h3("Custom content"),
        ComponentExample(h, {
          code: demoCode("BannerCustomContentDemo"),
          children: [BannerCustomContentDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Banner" }),
      ]),
    ];
  },
});
