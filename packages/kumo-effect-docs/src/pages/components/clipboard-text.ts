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
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          code: effectDemoCode("ClipboardTextBasicDemo"),
          children: [ClipboardTextBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { ClipboardText } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { ClipboardText } from "@kumo-effect/kumo";`,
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
              `import { ClipboardText } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  ClipboardText(h, { text: "Copy this text" });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Short Text"),
        ComponentExample(h, {
          code: effectDemoCode("ClipboardTextShortDemo"),
          children: [ClipboardTextShortDemo(h)],
        }),
        d.h3("API Key"),
        ComponentExample(h, {
          code: effectDemoCode("ClipboardTextApiKeyDemo"),
          children: [ClipboardTextApiKeyDemo(h)],
        }),
        d.h3("Masked Value"),
        ComponentExample(h, {
          code: effectDemoCode("ClipboardTextMaskedDemo"),
          children: [ClipboardTextMaskedDemo(h)],
        }),
        d.h3("Copy Alternate Text"),
        ComponentExample(h, {
          code: effectDemoCode("ClipboardTextAlternateTextToCopyDemo"),
          children: [ClipboardTextAlternateTextToCopyDemo(h)],
        }),
        d.h3("Long Text"),
        ComponentExample(h, {
          code: effectDemoCode("ClipboardTextLongDemo"),
          children: [ClipboardTextLongDemo(h)],
        }),
        d.h3("With Tooltip"),
        h.p.children(
          "Shows “Copy” tooltip on hover, “Copied!” toast on click.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ClipboardTextWithTooltipDemo"),
          children: [ClipboardTextWithTooltipDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "ClipboardText",
          effect: effectProps("ClipboardText"),
        }),
      ]),
    ];
  },
});
