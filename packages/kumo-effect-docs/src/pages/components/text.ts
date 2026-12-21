// Port of kumo-docs-astro/src/pages/components/text.mdx (drafted by scripts/port-mdx.mjs).
import { Text } from "@kumo-effect/kumo";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import { TextTruncateDemo, TextVariantsDemo } from "../../demos/TextDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "text",
  title: "Text",
  description: "A typography component for various heading and copy styles.",
  sourceFile: "components/text",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("TextVariantsDemo"),
          children: [TextVariantsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Text } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Text } from "@kumo-effect/kumo";`,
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
              `import { Text } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Text(h, { children: "Your content here" });`,
            ),
          ),
        ),
        h.section.attrs({ class: "mt-8 space-y-4" }).children(
          Text(h, {
            variant: "heading3",
            as: "h3",
            children: ["Semantic HTML"],
          }),
          Text(h, {}),
          h.p.children(
            "The ",
            h.code("variant"),
            " prop controls visual styling only—it does not determine the HTML element rendered.\nUse ",
            h.code("as"),
            " to choose the element. The ",
            h.code("heading"),
            " variant renders a ",
            h.code("<span>"),
            " unless you pass a\nheading element, so real section headings must set ",
            h.code("as"),
            " to join the document outline.",
          ),
          h.p,
          d.code(
            effectCode(
              highlight(
                "ts",
                `// Real section headings (contribute to the document outline)
Text(h, { variant: "heading", size: "lg", as: "h1", children: "Page Title" });
Text(h, { variant: "heading", as: "h2", children: "Section Title" });

// Decorative heading-styled text that is NOT a section heading
Text(h, { variant: "heading", children: "Card label" }); // Renders <span>

// Visually one size, semantically another
Text(h, {
  variant: "heading",
  size: "lg",
  as: "h3",
  children: "Visually large, but semantically h3",
});

// Deprecated heading variants also render a <span> without \`as\`
Text(h, { variant: "heading1", as: "h1", children: "Page Title" });`,
              ),
            ),
          ),
          Text(h, {}),
          effectOnly(
            h.p.children(
              "The ",
              h.code("as"),
              " prop accepts headings (",
              h.code('"h1"'),
              "–",
              h.code('"h6"'),
              "), block text (",
              h.code('"p"'),
              ", ",
              h.code('"pre"'),
              "),\ninline text (",
              h.code('"span"'),
              ", ",
              h.code('"code"'),
              ", ",
              h.code('"em"'),
              ", ",
              h.code('"strong"'),
              ", ",
              h.code('"small"'),
              ", ",
              h.code('"abbr"'),
              ",\n",
              h.code('"time"'),
              "), and structural text (",
              h.code('"label"'),
              ", ",
              h.code('"dt"'),
              ", ",
              h.code('"dd"'),
              ", ",
              h.code('"li"'),
              ",\n",
              h.code('"figcaption"'),
              ", ",
              h.code('"legend"'),
              "). Body variants default to ",
              h.code('"p"'),
              "; monospace and\n",
              h.code("heading"),
              " variants default to ",
              h.code('"span"'),
              ". The deprecated ",
              h.code("heading1"),
              "–",
              h.code("heading3"),
              "\nvariants default to ",
              h.code('"span"'),
              " too, so pass ",
              h.code("as"),
              " when they are real headings.",
            ),
          ),
          h.p,
        ),
        h.section.attrs({ class: "mt-8 space-y-4" }).children(
          Text(h, {
            variant: "heading3",
            as: "h3",
            children: ["Restrictions"],
          }),
          Text(h, {}),
          h.p.children(
            "The ",
            h.code("bold"),
            " and ",
            h.code("size"),
            " props are fully available only on the copy variants: ",
            h.code("body"),
            ", ",
            h.code("secondary"),
            ", ",
            h.code("success"),
            ", and ",
            h.code("error"),
            ".",
          ),
          h.p,
          d.code(
            effectCode(
              highlight(
                "ts",
                `Text(h, { size: "sm", bold: true, children: "Body" });
Text(h, { variant: "secondary", bold: true, children: "Body secondary" });
Text(h, { variant: "success", size: "lg", children: "Success" });
Text(h, { variant: "error", children: "Error" });`,
              ),
            ),
          ),
          Text(h, {}),
          effectOnly(
            h.p.children(
              "Monospace variants (",
              h.code("mono"),
              " and ",
              h.code("mono-secondary"),
              ") only tell ",
              h.code("size"),
              " ",
              h.code("lg"),
              " apart from the other sizes, and ignore ",
              h.code("bold"),
              ". Unlike React, the types don’t reject these props:",
            ),
          ),
          h.p,
          d.code(
            effectCode(
              highlight(
                "ts",
                `Text(h, { variant: "mono", children: "Monospace" });
Text(h, { variant: "mono", size: "lg", children: "Monospace" });
Text(h, { variant: "mono", bold: true, children: "Monospace" }); // bold is ignored`,
              ),
            ),
          ),
          Text(h, {}),
          effectOnly(
            h.p.children(
              "The ",
              h.code("heading"),
              " variant only tells ",
              h.code("size"),
              " ",
              h.code("lg"),
              " apart and ignores ",
              h.code("bold"),
              ". The deprecated ",
              h.code("heading1"),
              ", ",
              h.code("heading2"),
              ", and ",
              h.code("heading3"),
              " variants ignore both props:",
            ),
          ),
          h.p,
          d.code(
            effectCode(
              highlight(
                "ts",
                `Text(h, { variant: "heading", size: "lg", as: "h2", children: "Heading" });
Text(h, { variant: "heading", as: "h2", bold: true, children: "Heading" }); // bold is ignored
Text(h, { variant: "heading1", as: "h1", bold: true, children: "Heading 1" }); // bold is ignored`,
              ),
            ),
          ),
          Text(h, {}),
          h.p.children(
            "These restrictions apply to the visual variant, not the HTML element. When a\nheading needs copy sizing or weight, such as a compact, muted card title, use\na copy variant and set the element with ",
            h.code("as"),
            ":",
          ),
          h.p,
          d.code(
            effectCode(
              highlight(
                "ts",
                `Text(h, {
  as: "h2",
  variant: "secondary",
  size: "base",
  bold: true,
  children: "Payment method",
});`,
              ),
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Truncate"),
        Text(h, {}),
        h.p.children(
          "Use the ",
          h.code("truncate"),
          " prop to clip overflowing text with an ellipsis. This adds ",
          h.code("truncate min-w-0"),
          " classes, which is useful when ",
          h.code("Text"),
          " is inside a flex or grid container.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("TextTruncateDemo"),
          children: [TextTruncateDemo(h)],
        }),
        d.code(
          effectCode(
            highlight(
              "ts",
              `Text(h, {
  truncate: true,
  children: "This is a long piece of text that will be truncated...",
});`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Text", effect: effectProps("Text") }),
      ]),
    ];
  },
});
