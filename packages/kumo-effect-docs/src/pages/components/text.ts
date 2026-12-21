// Port of kumo-docs-astro/src/pages/components/text.mdx (drafted by scripts/port-mdx.mjs).
import { Text } from "@kumo-effect/kumo";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import { TextTruncateDemo, TextVariantsDemo } from "../../demos/TextDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          highlight(
            "tsx",
            `import { Text } from "@cloudflare/kumo";

export default function Example() {
  return <Text>Your content here</Text>;
}`,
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
            highlight(
              "tsx",
              `// Real section headings (contribute to the document outline)
<Text variant="heading" size="lg" as="h1">Page Title</Text>
<Text variant="heading" as="h2">Section Title</Text>

// Decorative heading-styled text that is NOT a section heading
<Text variant="heading">Card label</Text> // Renders <span>

// Visually one size, semantically another
<Text variant="heading" size="lg" as="h3">Visually large, but semantically h3</Text>

// Deprecated heading variants still require \`as\`
<Text variant="heading1">Page Title</Text> // Doesn't compile`,
            ),
          ),
          Text(h, {}),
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
            "\nvariants have no default and require ",
            h.code("as"),
            ".",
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
            highlight(
              "tsx",
              `<Text size="sm" bold>Body</Text>
<Text variant="secondary" bold>Body secondary</Text>
<Text variant="success" size="lg">Success</Text>
<Text variant="error">Error</Text>`,
            ),
          ),
          Text(h, {}),
          h.p.children(
            "Monospace variants (",
            h.code("mono"),
            " and ",
            h.code("mono-secondary"),
            ") can only set ",
            h.code("size"),
            " to ",
            h.code("lg"),
            "\nand cannot use the ",
            h.code("bold"),
            " prop:",
          ),
          h.p,
          d.code(
            highlight(
              "tsx",
              `<Text variant="mono">Monospace</Text>
<Text variant="mono" size="lg">Monospace</Text>
<Text variant="mono" bold>Monospace</Text> // Doesn't compile`,
            ),
          ),
          Text(h, {}),
          h.p.children(
            "The ",
            h.code("heading"),
            " variant can only set ",
            h.code("size"),
            " to ",
            h.code("lg"),
            " and cannot use ",
            h.code("bold"),
            ". The\ndeprecated ",
            h.code("heading1"),
            ", ",
            h.code("heading2"),
            ", and ",
            h.code("heading3"),
            " variants cannot use either\nprop:",
          ),
          h.p,
          d.code(
            highlight(
              "tsx",
              `<Text variant="heading" size="lg" as="h2">Heading</Text>
<Text variant="heading" as="h2" bold>Heading</Text> // Doesn't compile
<Text variant="heading1" as="h1" bold>Heading 1</Text> // Doesn't compile`,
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
            highlight(
              "tsx",
              `<Text as="h2" variant="secondary" size="base" bold>
  Payment method
</Text>`,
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
          highlight(
            "tsx",
            `<Text truncate>This is a long piece of text that will be truncated...</Text>`,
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
