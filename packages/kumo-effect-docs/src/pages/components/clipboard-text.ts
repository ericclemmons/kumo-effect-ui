// Port of kumo-docs-astro/src/pages/components/clipboard-text.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ClipboardTextAlternateTextToCopyDemo,
  ClipboardTextApiKeyDemo,
  ClipboardTextBasicDemo,
  ClipboardTextLongDemo,
  ClipboardTextMaskedDemo,
  ClipboardTextShortDemo,
  ClipboardTextWithTooltipDemo,
} from "../../demos/ClipboardTextDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "clipboard-text",
  title: "Clipboard Text",
  description: "A text component with a copy-to-clipboard button.",
  sourceFile: "components/clipboard-text",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("ClipboardTextBasicDemo"),
          children: [ClipboardTextBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          highlight("tsx", `import { ClipboardText } from "@cloudflare/kumo";`),
        ),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { ClipboardText } from "@cloudflare/kumo/components/clipboard-text";`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { ClipboardText } from "@cloudflare/kumo";

export default function Example() {
  return <ClipboardText text="Copy this text" />;
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Short Text"),
        ComponentExample(h, {
          code: demoCode("ClipboardTextShortDemo"),
          children: [ClipboardTextShortDemo(h)],
        }),
        d.h3("API Key"),
        ComponentExample(h, {
          code: demoCode("ClipboardTextApiKeyDemo"),
          children: [ClipboardTextApiKeyDemo(h)],
        }),
        d.h3("Masked Value"),
        ComponentExample(h, {
          code: demoCode("ClipboardTextMaskedDemo"),
          children: [ClipboardTextMaskedDemo(h)],
        }),
        d.h3("Copy Alternate Text"),
        ComponentExample(h, {
          code: demoCode("ClipboardTextAlternateTextToCopyDemo"),
          children: [ClipboardTextAlternateTextToCopyDemo(h)],
        }),
        d.h3("Long Text"),
        ComponentExample(h, {
          code: demoCode("ClipboardTextLongDemo"),
          children: [ClipboardTextLongDemo(h)],
        }),
        d.h3("With Tooltip"),
        h.p.children(
          "Shows “Copy” tooltip on hover, “Copied!” toast on click.",
        ),
        ComponentExample(h, {
          code: demoCode("ClipboardTextWithTooltipDemo"),
          children: [ClipboardTextWithTooltipDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "ClipboardText" }),
      ]),
    ];
  },
});
