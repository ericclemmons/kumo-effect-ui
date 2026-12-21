// Port of kumo-docs-astro/src/pages/components/cloudflare-logo.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  CloudflareLogoBasicDemo,
  CloudflareLogoColorVariantsDemo,
  CloudflareLogoCopyDemo,
  CloudflareLogoGlyphDemo,
  CloudflareLogoGlyphVariantsDemo,
  CloudflareLogoSizesDemo,
  PoweredByCloudflareBasicDemo,
  PoweredByCloudflareFooterDemo,
  PoweredByCloudflareVariantsDemo,
} from "../../demos/CloudflareLogoDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "cloudflare-logo",
  title: "CloudflareLogo",
  description:
    "Official Cloudflare logo component with glyph and full logo variants.",
  sourceFile: "components/cloudflare-logo",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("CloudflareLogoBasicDemo"),
          children: [CloudflareLogoBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import {
  CloudflareLogo,
  PoweredByCloudflare,
  generateCloudflareLogoSvg,
} from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import {
  CloudflareLogo,
  PoweredByCloudflare,
  generateCloudflareLogoSvg,
} from "@kumo-effect/kumo";`,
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
              `import { CloudflareLogo } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  CloudflareLogo(h, { className: "w-36" });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Glyph Only"),
        h.p,
        h.p.children(
          "Use ",
          h.code.children("variant=“glyph”"),
          " to display just the cloud icon without the\nwordmark.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("CloudflareLogoGlyphDemo"),
          children: [CloudflareLogoGlyphDemo(h)],
        }),
        d.h3("Color Variants"),
        h.p.children(
          "The logo supports three color schemes: brand colors, black, and white.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CloudflareLogoColorVariantsDemo"),
          children: [CloudflareLogoColorVariantsDemo(h)],
        }),
        d.h3("Glyph Color Variants"),
        ComponentExample(h, {
          code: effectDemoCode("CloudflareLogoGlyphVariantsDemo"),
          children: [CloudflareLogoGlyphVariantsDemo(h)],
        }),
        d.h3("Sizing"),
        h.p,
        h.p.children(
          "Size the logo using CSS width classes. The height adjusts automatically to\nmaintain aspect ratio.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("CloudflareLogoSizesDemo"),
          children: [CloudflareLogoSizesDemo(h)],
        }),
        d.h3("Brand Assets Menu"),
        h.p,
        h.p.children(
          "Combine with DropdownMenu to create a brand assets menu. Use ",
          h.code.children("generateCloudflareLogoSvg()"),
          " to\nget copy-paste ready SVG markup.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("CloudflareLogoCopyDemo"),
          children: [CloudflareLogoCopyDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("PoweredByCloudflare"),
        h.p,
        h.p.children(
          "A pre-built “Powered by Cloudflare” badge component for footers and attribution.",
        ),
        h.p,
        d.h3("Basic Usage"),
        ComponentExample(h, {
          code: effectDemoCode("PoweredByCloudflareBasicDemo"),
          children: [PoweredByCloudflareBasicDemo(h)],
        }),
        d.h3("Color Variants"),
        ComponentExample(h, {
          code: effectDemoCode("PoweredByCloudflareVariantsDemo"),
          children: [PoweredByCloudflareVariantsDemo(h)],
        }),
        d.h3("Footer Example"),
        ComponentExample(h, {
          code: effectDemoCode("PoweredByCloudflareFooterDemo"),
          children: [PoweredByCloudflareFooterDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("SVG Generation"),
        h.p,
        effectOnly(
          h.p.children(
            "Use ",
            h.code.children("generateCloudflareLogoSvg()"),
            " to get copy-paste ready SVG markup outside a view, such as for the clipboard.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { generateCloudflareLogoSvg } from "@kumo-effect/kumo";

// Generate glyph SVG (cloud only)
const glyphSvg = generateCloudflareLogoSvg({ variant: "glyph" });

// Generate full logo SVG
const fullSvg = generateCloudflareLogoSvg({ variant: "full" });

// Generate black logo
const blackSvg = generateCloudflareLogoSvg({ color: "black" });

// Copy to clipboard
await navigator.clipboard.writeText(
  generateCloudflareLogoSvg({ variant: "glyph", color: "color" }),
);`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        h.p,
        effectOnly(
          h.p.children(
            "Use ",
            h.code.children("className"),
            " to set the width (for example, ",
            h.code.children("w-36"),
            "); the height adjusts automatically. ",
            "Other SVG attributes go in ",
            h.code.children("attrs"),
            ".",
          ),
        ),
        h.p,
        PropsTable(h, {
          component: "CloudflareLogo",
          effect: effectProps("CloudflareLogo"),
        }),
        d.h3("PoweredByCloudflare"),
        h.p,
        effectOnly(
          h.p.children(
            "Renders an anchor. Besides the props below, it takes ",
            h.code.children("className"),
            ", ",
            h.code.children("style"),
            ", and other anchor attributes in ",
            h.code.children("attrs"),
            ".",
          ),
        ),
        h.p,
        h.div.attrs({ class: "overflow-x-auto" }).children(
          h.table.attrs({ class: "w-full text-left text-sm" }).children(
            h.thead.children(
              h.tr
                .attrs({ class: "border-b border-kumo-hairline" })
                .children(
                  h.th
                    .attrs({ class: "py-3 pr-4 font-medium" })
                    .children("Prop"),
                  h.th
                    .attrs({ class: "py-3 pr-4 font-medium" })
                    .children("Type"),
                  h.th
                    .attrs({ class: "py-3 pr-4 font-medium" })
                    .children("Default"),
                  h.th
                    .attrs({ class: "py-3 font-medium" })
                    .children("Description"),
                ),
            ),
            h.tbody.attrs({ class: "text-kumo-subtle" }).children(
              h.tr.attrs({ class: "border-b border-kumo-hairline" }).children(
                h.td
                  .attrs({
                    class: "py-3 pr-4 font-mono text-kumo-default",
                  })
                  .children("color"),
                h.td
                  .attrs({ class: "py-3 pr-4 font-mono" })
                  .children('”color” | “black” | “white"'),
                h.td
                  .attrs({ class: "py-3 pr-4 font-mono" })
                  .children('"color”'),
                h.td
                  .attrs({ class: "py-3" })
                  .children("Color scheme for the logo and text."),
              ),
              h.tr.children(
                h.td
                  .attrs({
                    class: "py-3 pr-4 font-mono text-kumo-default",
                  })
                  .children("href"),
                h.td.attrs({ class: "py-3 pr-4 font-mono" }).children("string"),
                h.td
                  .attrs({ class: "py-3 pr-4 font-mono" })
                  .children(
                    "”",
                    h.a
                      .attr("href", "https://www.cloudflare.com")
                      .children("https://www.cloudflare.com"),
                    "”",
                  ),
                h.td
                  .attrs({ class: "py-3" })
                  .children("Link destination. Opens in a new tab by default."),
              ),
            ),
          ),
        ),
      ]),
    ];
  },
});
