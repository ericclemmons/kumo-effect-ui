// Port of kumo-docs-astro/src/pages/components/link.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  LinkBasicDemo,
  LinkCurrentVariantDemo,
  LinkExternalDemo,
  LinkInParagraphDemo,
  LinkRenderDemo,
} from "../../demos/LinkDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "link",
  title: "Link",
  description:
    "A styled anchor component for inline text links with multiple variants and composition support.",
  sourceFile: "components/link",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("LinkBasicDemo"),
          children: [LinkBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Link } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Link } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.h3("Basic Link"),
        h.p,
        h.p.children(
          "The default Link component renders an underlined anchor with primary color styling.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { Link } from "@cloudflare/kumo";

export default function Example() {
  return (
    <p>
      Read our <Link href="/docs">documentation</Link> for more details.
    </p>
  );
}`,
          ),
        ),
        d.h3("External Links"),
        h.p,
        h.p.children(
          "Use the ",
          h.code("Link.ExternalIcon"),
          " subcomponent to indicate links that open in a new\ntab.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { Link } from "@cloudflare/kumo";

export default function Example() {
  return (
    <Link
      href="https://cloudflare.com"
      target="_blank"
      rel="noopener noreferrer"
    >
      Visit Cloudflare <Link.ExternalIcon />
    </Link>
  );
}`,
          ),
        ),
        d.h3("Framework Integration (LinkProvider)"),
        h.p,
        h.p.children(
          "For app-wide router integration, configure a ",
          h.code("LinkProvider"),
          " at your app root.\nYour wrapper component receives ",
          h.code("href"),
          " and is responsible for bridging to your\nrouter’s API. This lets engineers use ",
          h.code('<Link href="...">'),
          " everywhere without\nthinking about routing internals.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { forwardRef } from "react";
import { LinkProvider } from "@cloudflare/kumo";
import { Link as RouterLink } from "react-router-dom";

// Your app's wrapper maps href to the router's navigation prop
// and handles external URLs with a plain <a>
const AppLink = forwardRef(({ href, to, ...rest }, ref) => {
  const destination = href ?? to;
  const isExternal =
    destination?.startsWith("http") &&
    new URL(destination).origin !== window.location.origin;

  if (isExternal) {
    return <a ref={ref} href={destination} {...rest} />;
  }
  return <RouterLink ref={ref} to={destination} {...rest} />;
});

// Wrap your app once
export function App() {
  return (
    <LinkProvider component={AppLink}>
      {/* All <Link href="..."> calls go through AppLink */}
      <YourApp />
    </LinkProvider>
  );
}`,
          ),
        ),
        d.h3("Composition with render prop"),
        h.p,
        h.p.children(
          "For exceptional cases where you need direct control over the rendered element,\nuse the ",
          h.code("render"),
          " prop. This bypasses the ",
          h.code("LinkProvider"),
          " entirely — all other\nprops (",
          h.code("href"),
          ", ",
          h.code("target"),
          ", ",
          h.code("className"),
          ", etc.) are merged onto the provided element\nautomatically.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { Link } from "@cloudflare/kumo";
import { Link as RouterLink } from "react-router-dom";

export default function Example() {
  return (
    <>
      {/* Force a specific router link (bypasses LinkProvider) */}
      <Link render={<RouterLink to="/dashboard" />} variant="inline">
        Dashboard
      </Link>

      {/* Force a plain anchor (bypasses LinkProvider) */}
      <Link render={<a />} href="https://example.com" target="_blank" rel="noopener noreferrer">
        External Site <Link.ExternalIcon />
      </Link>
    </>
  );
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Inline in Paragraph"),
        h.p.children(
          "Links flow naturally within paragraph text with proper underline offset.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LinkInParagraphDemo"),
          children: [LinkInParagraphDemo(h)],
        }),
        d.h3("External Link with Icon"),
        h.p,
        h.p.children(
          "Use ",
          h.code("Link.ExternalIcon"),
          " to visually indicate links that navigate away from\nyour site.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("LinkExternalDemo"),
          children: [LinkExternalDemo(h)],
        }),
        d.h3("Current Variant (Color Inheritance)"),
        h.p,
        h.p.children(
          "The ",
          h.code("current"),
          " variant inherits color from its parent, useful for links within\ncolored contexts like alerts.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("LinkCurrentVariantDemo"),
          children: [LinkCurrentVariantDemo(h)],
        }),
        d.h3("Composition with render prop"),
        h.p,
        h.p.children(
          "The ",
          h.code("render"),
          " prop lets you compose Link styling onto any element, enabling\nintegration with framework routing components.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("LinkRenderDemo"),
          children: [LinkRenderDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Link Props"),
        h.p.children("Extends all native anchor element attributes."),
        PropsTable(h, { component: "Link", effect: effectProps("Link") }),
        h.p.children(
          h.code("to"),
          " is deprecated. Use ",
          h.code("href"),
          " for both internal and external links.\nConfigure a ",
          h.code("LinkProvider"),
          " to bridge ",
          h.code("href"),
          " to your router.",
        ),
        d.h3("Variants"),
        h.div
          .attrs({ class: "overflow-x-auto" })
          .children(
            h.table
              .attrs({ class: "w-full text-sm" })
              .children(
                h.thead.children(
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline" })
                    .children(
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-semibold" })
                        .children("Variant"),
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-semibold" })
                        .children("Description"),
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-semibold" })
                        .children("Use Case"),
                    ),
                ),
                h.tbody.children(
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline" })
                    .children(
                      h.td
                        .attrs({ class: "px-4 py-3 font-mono text-xs" })
                        .children("inline"),
                      h.td
                        .attrs({ class: "px-4 py-3 text-xs" })
                        .children("Primary color with underline"),
                      h.td
                        .attrs({ class: "px-4 py-3 text-xs" })
                        .children("Default for inline text links"),
                    ),
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline" })
                    .children(
                      h.td
                        .attrs({ class: "px-4 py-3 font-mono text-xs" })
                        .children("current"),
                      h.td
                        .attrs({ class: "px-4 py-3 text-xs" })
                        .children(
                          h.p.children(
                            "Inherits parent text color with underline",
                          ),
                        ),
                      h.td
                        .attrs({ class: "px-4 py-3 text-xs" })
                        .children(
                          h.p.children(
                            "Links within colored contexts (alerts, errors)",
                          ),
                        ),
                    ),
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline" })
                    .children(
                      h.td
                        .attrs({ class: "px-4 py-3 font-mono text-xs" })
                        .children("plain"),
                      h.td
                        .attrs({ class: "px-4 py-3 text-xs" })
                        .children("Primary color without underline"),
                      h.td
                        .attrs({ class: "px-4 py-3 text-xs" })
                        .children("Navigation links, menus, footers"),
                    ),
                ),
              ),
          ),
        d.h3("Link.ExternalIcon"),
        h.p,
        h.p.children(
          "SVG icon component to indicate external links. Accepts all SVG element\nattributes.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `<Link href="https://example.com" target="_blank" rel="noopener noreferrer">
  External Site <Link.ExternalIcon />
</Link>`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Design Guidelines"),
        h.div
          .attrs({ class: "space-y-4 text-sm" })
          .children(
            h.div.children(
              d.h3("When to Use Each Variant"),
              h.ul
                .attrs({ class: "ml-4 list-disc space-y-1" })
                .children(
                  h.li.children(
                    h.p.children(
                      h.strong.children("inline"),
                      ": Default choice for links within body text",
                    ),
                  ),
                  h.li.children(
                    h.p.children(
                      h.strong.children("current"),
                      ": Links inside alerts, banners, or other\ncolored containers",
                    ),
                  ),
                  h.li.children(
                    h.p.children(
                      h.strong.children("plain"),
                      ": Navigation menus, footers, or where underlines\nare distracting",
                    ),
                  ),
                ),
            ),
            h.div.children(
              d.h3("External Link Indicators"),
              h.ul
                .attrs({ class: "ml-4 list-disc space-y-1" })
                .children(
                  h.li.children(
                    "Always use ",
                    h.code("Link.ExternalIcon"),
                    " for links that open in new tabs",
                  ),
                  h.li.children(
                    h.p.children(
                      "Set ",
                      h.code('target="_blank"'),
                      " and ",
                      h.code('rel="noopener noreferrer"'),
                      " for security",
                    ),
                  ),
                  h.li.children(
                    h.p.children(
                      "The icon provides a visual cue that users will leave the current site",
                    ),
                  ),
                ),
            ),
            h.div.children(
              d.h3("Framework Integration"),
              h.ul
                .attrs({ class: "ml-4 list-disc space-y-1" })
                .children(
                  h.li.children(
                    h.p.children(
                      "Configure a ",
                      h.code("LinkProvider"),
                      " at your app root to integrate with your\nclient-side router",
                    ),
                  ),
                  h.li.children(
                    h.p.children(
                      "Your wrapper receives ",
                      h.code("href"),
                      " and maps it to your router’s\nnavigation prop (e.g. React Router’s ",
                      h.code("to"),
                      ")",
                    ),
                  ),
                  h.li.children(
                    h.p.children(
                      "The wrapper should handle external URLs by rendering a plain\n",
                      h.code("&lt;a&gt;"),
                      " instead of routing them",
                    ),
                  ),
                  h.li.children(
                    h.p.children(
                      "Use the ",
                      h.code("render"),
                      " prop as an escape hatch for exceptional cases\nthat need direct control over the rendered element",
                    ),
                  ),
                  h.li.children(
                    h.p.children(
                      "The ",
                      h.code("to"),
                      " prop is deprecated — use ",
                      h.code("href"),
                      " for all link destinations",
                    ),
                  ),
                ),
            ),
            h.div.children(
              d.h3("Accessibility"),
              h.ul
                .attrs({ class: "ml-4 list-disc space-y-1" })
                .children(
                  h.li.children("Links are keyboard focusable by default"),
                  h.li.children(
                    h.p.children(
                      "The external icon has ",
                      h.code('aria-hidden="true"'),
                      " - add descriptive text for\nscreen readers",
                    ),
                  ),
                  h.li.children(
                    "Ensure sufficient color contrast for all variants",
                  ),
                  h.li.children(
                    "Use descriptive link text (avoid “click here”)",
                  ),
                ),
            ),
          ),
      ]),
    ];
  },
});
