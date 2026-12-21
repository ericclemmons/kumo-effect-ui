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
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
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
          code: effectDemoCode("BannerVariantsDemo"),
          children: [BannerVariantsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Banner } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Banner } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Banner, Icon } from "@kumo-effect/kumo";
import { InfoIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Banner(h, {
    icon: Icon(h, InfoIcon, { weight: "fill" }),
    title: "Update available",
    description: "A new version is ready to install.",
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Variants"),
        d.h4("Default"),
        ComponentExample(h, {
          code: effectDemoCode("BannerDefaultDemo"),
          children: [BannerDefaultDemo(h)],
        }),
        d.h4("Alert"),
        ComponentExample(h, {
          code: effectDemoCode("BannerAlertDemo"),
          children: [BannerAlertDemo(h)],
        }),
        d.h4("Error"),
        ComponentExample(h, {
          code: effectDemoCode("BannerErrorDemo"),
          children: [BannerErrorDemo(h)],
        }),
        d.h4("Secondary"),
        ComponentExample(h, {
          code: effectDemoCode("BannerSecondaryDemo"),
          children: [BannerSecondaryDemo(h)],
        }),
        d.h3("With icon"),
        ComponentExample(h, {
          code: effectDemoCode("BannerWithIconDemo"),
          children: [BannerWithIconDemo(h)],
        }),
        d.h3("With action"),
        ComponentExample(h, {
          code: effectDemoCode("BannerWithActionDemo"),
          children: [BannerWithActionDemo(h)],
        }),
        d.h3("With multiple actions"),
        ComponentExample(h, {
          code: effectDemoCode("BannerWithActionsDemo"),
          children: [BannerWithActionsDemo(h)],
        }),
        d.h3("With link actions"),
        effectOnly(
          h.p.children(
            "Pass ",
            h.code("href"),
            " to render a ",
            h.code("Banner.Action"),
            " as a link. It renders a plain ",
            h.code("<a href>"),
            ": ",
            h.code("LinkProvider"),
            " isn’t ported, so client-side routing is up to your app (for example, intercepting same-origin clicks). Use ",
            h.code("external"),
            " to open the link in a new tab.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("BannerWithLinksDemo"),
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
          code: effectDemoCode("BannerCompactDemo"),
          children: [BannerCompactDemo(h)],
        }),
        d.h4("With CTA"),
        ComponentExample(h, {
          code: effectDemoCode("BannerCompactWithCtaDemo"),
          children: [BannerCompactWithCtaDemo(h)],
        }),
        d.h4("Without action"),
        ComponentExample(h, {
          code: effectDemoCode("BannerCompactWithoutActionDemo"),
          children: [BannerCompactWithoutActionDemo(h)],
        }),
        d.h3("Custom content"),
        ComponentExample(h, {
          code: effectDemoCode("BannerCustomContentDemo"),
          children: [BannerCustomContentDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Banner", effect: effectProps("Banner") }),
      ]),
    ];
  },
});
