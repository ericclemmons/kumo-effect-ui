// Port of kumo-docs-astro/src/pages/colors.mdx (drafted by scripts/port-mdx.mjs).
import { ComponentExample } from "../../components/docs/ComponentExample.ts";
import {
  StatusBannerDemo,
  TailwindColorTokens,
} from "../../demos/ColorsDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "colors",
  title: "Colors",
  description:
    "Kumo uses semantic color tokens that automatically adapt to light and dark mode. Use these classes in your Tailwind CSS instead of raw color values.",
  content: (d) => {
    const { h } = d;
    return [
      d.h2("Usage"),
      h.p.children(
        "Always use semantic tokens instead of raw Tailwind colors. This ensures your UI automatically adapts to light and dark mode, and that your components remain consistent across themes.",
      ),
      d.h4("Correct"),
      d.code(
        highlight(
          "tsx",
          `<div className="bg-kumo-base text-kumo-default border-kumo-hairline">
  <button className="bg-kumo-brand text-white">Primary</button>
  <button className="bg-kumo-control text-kumo-default">Secondary</button>
</div>`,
        ),
      ),
      d.h4("Incorrect"),
      d.code(
        highlight(
          "tsx",
          // oxlint-disable-next-line kumo/no-tailwind-dark-variant -- the "Incorrect" example
          `{
  /* Never use raw Tailwind colors */
}
<div className="bg-white dark:bg-gray-900 text-black dark:text-white">
  <button className="bg-blue-500">Primary</button>
</div>;`,
        ),
      ),
      h.blockquote.children(
        h.p.children(
          "Lint rules enforce this: The ",
          h.code("no-primitive-colors"),
          " rule will flag any raw Tailwind colors like ",
          h.code("bg-blue-500"),
          ".",
        ),
      ),
      d.h2("Mode"),
      h.p.children(
        "Set ",
        h.code("data-mode"),
        " on a parent element to control light/dark mode. Never use Tailwind’s ",
        h.code("dark:"),
        " variant — semantic tokens handle dark mode automatically via CSS ",
        h.code("light-dark()"),
        ".",
      ),
      d.code(
        highlight(
          "tsx",
          `// Set mode on html or body
<html data-mode="light">  // Light mode
<html data-mode="dark">   // Dark mode

// Components automatically adapt - no dark: variants needed
<div className="bg-kumo-base text-kumo-default" />`,
        ),
      ),
      d.h2("Themes"),
      h.p.children(
        "Themes override semantic token values while preserving the same token names. Set ",
        h.code("data-theme"),
        " on a parent element to apply a theme.",
      ),
      d.h3("Available Themes"),
      h.ul.children(
        h.li.children(h.code("kumo"), " — Default theme (no attribute needed)"),
        h.li.children(h.code("fedramp"), " — Government compliance styling"),
      ),
      d.code(
        highlight(
          "tsx",
          `// Apply a theme to a section or the whole app
<div data-theme="fedramp">
  {/* All Kumo components inside use fedramp token overrides */}
  <Button>FedRAMP Styled</Button>
</div>

// Themes work with both light and dark mode
<html data-mode="dark" data-theme="fedramp">`,
        ),
      ),
      d.h3("Theme Generator"),
      h.p.children(
        "Themes are defined in a centralized config and generated as CSS files. The theme generator ensures consistency across all themes.",
      ),
      d.code(
        highlight(
          "bash",
          `
# List all tokens and their theme overrides

pnpm --filter @cloudflare/kumo codegen:themes --list

# Generate theme CSS files

pnpm --filter @cloudflare/kumo codegen:themes

# Preview changes without writing files

pnpm --filter @cloudflare/kumo codegen:themes --dry-run`,
        ),
      ),
      h.p.children(
        "Theme config: ",
        h.code("packages/kumo/scripts/theme-generator/config.ts"),
      ),
      d.h3("Creating a New Theme"),
      h.p.children(
        "Add theme overrides in the config file. Only override tokens that need to change — all other tokens inherit from the base kumo theme.",
      ),
      d.code(
        highlight(
          "ts",
          `// In scripts/theme-generator/config.ts
export const THEME_CONFIG: ThemeConfig = {
  color: {
    "kumo-base": {
      newName: "",
      theme: {
        kumo: {
          light: "var(--color-white, #fff)",
          dark: "var(--color-black, #000)",
        },
        // Add your theme override
        myTheme: {
          light: "#f0f4f8",
          dark: "#1a1f2e",
        },
      },
    },
    // ... other tokens
  },
};

// Add to available themes
export const AVAILABLE_THEMES = ["kumo", "fedramp", "myTheme"] as const;`,
        ),
      ),
      h.p.children(
        "Then run ",
        h.code("pnpm codegen:themes"),
        " to generate the CSS.",
      ),
      d.h2("Semantic Tokens"),
      h.p.children(
        "We use semantic tokens to group colors by purpose. Use the token that matches the role of the element, not the color you want to achieve.",
      ),
      h.p.children(
        "Semantic tokens are named by ",
        h.strong.children("role"),
        ", not by hue. A token like ",
        h.code("bg-kumo-danger"),
        " communicates intent — it doesn’t imply a specific shade of red, and its exact value can change per theme or color mode without touching your component code.",
      ),
      d.h3("Surface Hierarchy"),
      h.p.children(
        "Surfaces establish depth and layering in the UI. Use them in order from the outermost background inward.",
      ),
      h.div
        .attrs({ style: "overflow-x: auto;" })
        .children(
          h.table.children(
            h.colgroup.children(h.col.attrs({ style: "width: 22ch;" }), h.col),
            h.thead.children(
              h.tr.children(h.th.children("Token"), h.th.children("Purpose")),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-canvas")),
                h.td.children(
                  "The outermost page background — sits behind everything",
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-base")),
                h.td.children("Default component background"),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-elevated")),
                h.td.children(
                  "Slightly elevated surface, e.g. ",
                  h.code.children("LayerCard.Secondary"),
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-recessed")),
                h.td.children(
                  "Recessed surface with a subtly darker fill, e.g. segmented ",
                  h.code.children("Tabs"),
                  " background",
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-tint")),
                h.td.children(
                  "Subtle tinted background for tables or hover states",
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-contrast")),
                h.td.children("High-contrast, inverted background"),
              ),
            ),
          ),
        ),
      d.h3("Brand"),
      h.div
        .attrs({ style: "overflow-x: auto;" })
        .children(
          h.table.children(
            h.colgroup.children(h.col.attrs({ style: "width: 22ch;" }), h.col),
            h.thead.children(
              h.tr.children(h.th.children("Token"), h.th.children("Purpose")),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-brand")),
                h.td.children("Primary brand background"),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-brand-hover")),
                h.td.children("Hover state for brand backgrounds"),
              ),
            ),
          ),
        ),
      d.h3("Semantic Status Colors"),
      h.p.children(
        "Each status color comes in two variants: a solid color for icons and indicators, and a ",
        h.code("-tint"),
        " variant for background fills behind content (i.e. ",
        h.code("Badge"),
        " or ",
        h.code("Banner"),
        ").",
      ),
      h.div
        .attrs({ style: "overflow-x: auto;" })
        .children(
          h.table.children(
            h.colgroup.children(h.col.attrs({ style: "width: 22ch;" }), h.col),
            h.thead.children(
              h.tr.children(h.th.children("Token"), h.th.children("Purpose")),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-info")),
                h.td.children("Info indicator"),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-success")),
                h.td.children("Success indicator"),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-warning")),
                h.td.children("Warning indicator"),
              ),
              h.tr.children(
                h.td.children(h.code.children("bg-kumo-danger")),
                h.td.children("Error/destructive indicator"),
              ),
            ),
          ),
        ),
      h.p.children(
        "Use the solid token ",
        h.code("bg-kumo-*"),
        " for status dots, ",
        h.code("fill-kumo-*"),
        " for icons, and ",
        h.code("border-kumo-*"),
        ", ",
        h.code("ring-kumo-*"),
        " for borders and rings. Banners and badges use the ",
        h.code("-tint"),
        " variant with varying opacity values.",
      ),
      ComponentExample(h, {
        code: demoCode("StatusBannerDemo"),
        children: [StatusBannerDemo(h)],
      }),
      d.h3("Text Colors"),
      h.div
        .attrs({ style: "overflow-x: auto;" })
        .children(
          h.table.children(
            h.colgroup.children(h.col.attrs({ style: "width: 22ch;" }), h.col),
            h.thead.children(
              h.tr.children(h.th.children("Token"), h.th.children("Purpose")),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children(h.code.children("text-kumo-default")),
                h.td.children("Primary body text"),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-strong")),
                h.td.children(
                  "Stronger text contrast than default for headers and important labels",
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-subtle")),
                h.td.children(
                  "Muted text for descriptions, captions, or secondary labels",
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-inactive")),
                h.td.children("Disabled or inactive text"),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-placeholder")),
                h.td.children("Placeholder text in inputs"),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-inverse")),
                h.td.children(
                  "Text intended for use on high-contrast or inverted backgrounds",
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-link")),
                h.td.children("Link text"),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-info")),
                h.td.children("Info-colored text"),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-success")),
                h.td.children("Success-colored text"),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-warning")),
                h.td.children("Warning-colored text"),
              ),
              h.tr.children(
                h.td.children(h.code.children("text-kumo-danger")),
                h.td.children("Error/destructive text"),
              ),
            ),
          ),
        ),
      h.blockquote.children(
        h.p.children(
          "Semantic text colors (i.e. ",
          h.code.children("text-kumo-success"),
          ") are darker by default to provide better contrast and readability against ",
          h.code.children("tint-*"),
          " backgrounds.",
        ),
      ),
      d.h3("Borders & Rings"),
      h.div
        .attrs({ style: "overflow-x: auto;" })
        .children(
          h.table.children(
            h.colgroup.children(h.col.attrs({ style: "width: 22ch;" }), h.col),
            h.thead.children(
              h.tr.children(h.th.children("Token"), h.th.children("Purpose")),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children(
                  h.span
                    .attrs({ class: "inline-flex items-center gap-2" })
                    .children(h.code.children("kumo-hairline")),
                ),
                h.td.children(
                  "A border/ring color to distinguish between flat surfaces where no shadow is present (i.e. ",
                  h.code.children("LayerCard"),
                  ").",
                ),
              ),
              h.tr.children(
                h.td.children(h.code.children("kumo-line")),
                h.td.children(
                  "A thicker border/ring color that defines the edge of an elevated surface alongside a shadow.",
                ),
              ),
            ),
          ),
        ),
      d.h2("Token Reference"),
      h.p.children(
        "Toggle the theme in the header to see how tokens adapt. Tokens marked as “global” are explicit opt-in classes available regardless of theme.",
      ),
      TailwindColorTokens(h),
    ];
  },
});
