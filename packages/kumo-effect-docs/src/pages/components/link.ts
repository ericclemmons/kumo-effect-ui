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
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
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
          effectCode(
            highlight(
              "ts",
              `import { Link } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  h.p.children(
    "Read our ",
    Link(h, { href: "/docs", children: "documentation" }),
    " for more details.",
  );`,
            ),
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
          effectCode(
            highlight(
              "ts",
              `import { Link } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Link(h, {
    href: "https://cloudflare.com",
    target: "_blank",
    rel: "noopener noreferrer",
    children: ["Visit Cloudflare ", Link.ExternalIcon(h)],
  });`,
            ),
          ),
        ),
        d.h3("Framework Integration (LinkProvider)"),
        h.p,
        effectOnly(
          h.p.children(
            h.code("LinkProvider"),
            " isn’t ported. ",
            h.code("Link"),
            " always renders a plain ",
            h.code("<a href>"),
            ", so use ",
            h.code("href"),
            " everywhere and let your app’s router handle same-origin clicks on links.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Link } from "@kumo-effect/kumo";

// LinkProvider isn't ported: every Link is a plain <a href>.
// Internal and external links take the same props.
Link(h, { href: "/dashboard", children: "Dashboard" });
Link(h, { href: "https://cloudflare.com", children: "Cloudflare" });`,
            ),
          ),
        ),
        d.h3("Composition with render prop"),
        h.p,
        effectOnly(
          h.p.children(
            "For exceptional cases where you need direct control over the rendered element, pass an element builder as ",
            h.code("render"),
            ". Link adds its classes and the props you set (",
            h.code("href"),
            ", ",
            h.code("target"),
            ", ",
            h.code("className"),
            ", etc.) to it; attributes already on the element stay.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Link } from "@kumo-effect/kumo";

// An anchor with your router's own attributes
Link(h, {
  render: h.a.attr("data-router-link", "true").attr("href", "/dashboard"),
  variant: "inline",
  children: "Dashboard",
});

// Link's props are added to the element
Link(h, {
  render: h.a,
  href: "https://example.com",
  target: "_blank",
  rel: "noopener noreferrer",
  children: ["External Site ", Link.ExternalIcon(h)],
});`,
            ),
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
        effectOnly(
          h.p.children(
            "The ",
            h.code("render"),
            " prop takes an element builder, such as ",
            h.code("h.a"),
            " with your own attributes, and puts Link styling on it.",
          ),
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
        effectOnly(
          h.p.children(
            "Pass anchor attributes that aren’t listed in ",
            h.code("attrs"),
            ".",
          ),
        ),
        PropsTable(h, { component: "Link", effect: effectProps("Link") }),
        effectOnly(
          h.p.children(
            "There’s no ",
            h.code("to"),
            " prop. Use ",
            h.code("href"),
            " for both internal and external links.",
          ),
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
        effectOnly(
          h.p.children(
            "SVG icon to indicate external links. Takes ",
            h.code("className"),
            ", and other SVG attributes in ",
            h.code("attrs"),
            ".",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `Link(h, {
  href: "https://example.com",
  target: "_blank",
  rel: "noopener noreferrer",
  children: ["External Site ", Link.ExternalIcon(h)],
});`,
            ),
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
              effectOnly(
                h.ul
                  .attrs({ class: "ml-4 list-disc space-y-1" })
                  .children(
                    h.li.children(
                      h.p.children(
                        h.code("LinkProvider"),
                        " isn’t ported: every ",
                        h.code("Link"),
                        " renders a plain anchor",
                      ),
                    ),
                    h.li.children(
                      h.p.children(
                        "Let your app’s client-side router handle same-origin clicks on ",
                        h.code("href"),
                        " links",
                      ),
                    ),
                    h.li.children(
                      h.p.children(
                        "External URLs need nothing extra: they stay plain ",
                        h.code("<a>"),
                        " links",
                      ),
                    ),
                    h.li.children(
                      h.p.children(
                        "Use the ",
                        h.code("render"),
                        " prop as an escape hatch for exceptional cases that need direct control over the rendered element",
                      ),
                    ),
                    h.li.children(
                      h.p.children(
                        "There’s no ",
                        h.code("to"),
                        " prop — use ",
                        h.code("href"),
                        " for all link destinations",
                      ),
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
