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
import { demoCode, highlight } from "../../lib/highlight.ts";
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
          code: demoCode("CloudflareLogoBasicDemo"),
          children: [CloudflareLogoBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          highlight(
            "tsx",
            `import {
  CloudflareLogo,
  PoweredByCloudflare,
  generateCloudflareLogoSvg,
} from "@cloudflare/kumo";`,
          ),
        ),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import {
  CloudflareLogo,
  PoweredByCloudflare,
  generateCloudflareLogoSvg,
} from "@cloudflare/kumo/components/cloudflare-logo";`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { CloudflareLogo } from "@cloudflare/kumo";

export default function Example() {
  return <CloudflareLogo className="w-36" />;
}`,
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
          code: demoCode("CloudflareLogoGlyphDemo"),
          children: [CloudflareLogoGlyphDemo(h)],
        }),
        d.h3("Color Variants"),
        h.p.children(
          "The logo supports three color schemes: brand colors, black, and white.",
        ),
        ComponentExample(h, {
          code: demoCode("CloudflareLogoColorVariantsDemo"),
          children: [CloudflareLogoColorVariantsDemo(h)],
        }),
        d.h3("Glyph Color Variants"),
        ComponentExample(h, {
          code: demoCode("CloudflareLogoGlyphVariantsDemo"),
          children: [CloudflareLogoGlyphVariantsDemo(h)],
        }),
        d.h3("Sizing"),
        h.p,
        h.p.children(
          "Size the logo using CSS width classes. The height adjusts automatically to\nmaintain aspect ratio.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("CloudflareLogoSizesDemo"),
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
          code: demoCode("CloudflareLogoCopyDemo"),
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
          code: demoCode("PoweredByCloudflareBasicDemo"),
          children: [PoweredByCloudflareBasicDemo(h)],
        }),
        d.h3("Color Variants"),
        ComponentExample(h, {
          code: demoCode("PoweredByCloudflareVariantsDemo"),
          children: [PoweredByCloudflareVariantsDemo(h)],
        }),
        d.h3("Footer Example"),
        ComponentExample(h, {
          code: demoCode("PoweredByCloudflareFooterDemo"),
          children: [PoweredByCloudflareFooterDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("SVG Generation"),
        h.p,
        h.p.children(
          "Use ",
          h.code.children("generateCloudflareLogoSvg()"),
          " to get copy-paste ready SVG markup for non-React contexts.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { generateCloudflareLogoSvg } from "@cloudflare/kumo";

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
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        h.p,
        h.p.children(
          "CloudflareLogo accepts standard SVG attributes. Use ",
          h.code.children("className"),
          " to set the width\n(for example, ",
          h.code.children("w-36"),
          "); the height adjusts automatically.",
        ),
        h.p,
        PropsTable(h, { component: "CloudflareLogo" }),
        d.h3("PoweredByCloudflare"),
        h.p,
        h.p.children(
          "Extends ",
          h.code.children("HTMLAnchorElement"),
          " and accepts all standard anchor attributes.",
        ),
        h.p,
        h.div
          .attrs({ class: "overflow-x-auto" })
          .children(
            h.table
              .attrs({ class: "w-full text-left text-sm" })
              .children(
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
                h.tbody
                  .attrs({ class: "text-kumo-subtle" })
                  .children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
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
                      h.td
                        .attrs({ class: "py-3 pr-4 font-mono" })
                        .children("string"),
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
                        .children(
                          "Link destination. Opens in a new tab by default.",
                        ),
                    ),
                  ),
              ),
          ),
      ]),
    ];
  },
});
