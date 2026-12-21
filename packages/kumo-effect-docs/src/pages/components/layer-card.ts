// Port of kumo-docs-astro/src/pages/components/layer-card.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  LayerCardBasicDemo,
  LayerCardDemo,
  LayerCardMultipleDemo,
  LayerCardSurfaceDemo,
  LayerCardTestIdDemo,
} from "../../demos/LayerCardDemo.ts";
import { LayerCardFilterSubrequestsDemo } from "../../demos/LayerCardFilterMockupDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "layer-card",
  title: "Layer Card",
  description:
    "A card component with a layered visual effect, perfect for navigation or feature highlights.",
  sourceFile: "components/layer-card",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("LayerCardDemo"),
          children: [LayerCardDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { LayerCard } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { LayerCard } from "@kumo-effect/kumo";`,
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
              `import { LayerCard } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "w-[250px]",
    children: [
      LayerCard.Secondary(h, { children: "Documentation" }),
      LayerCard.Primary(h, { children: "Learn how to use Kumo components" }),
    ],
  });`,
            ),
          ),
        ),
        h.p,
        h.p.children(
          h.code.children("LayerCard"),
          " also supports a simple surface-style mode for cases\nwhere you do not need a secondary header row. In those cases, render content\ndirectly inside ",
          h.code.children("LayerCard"),
          " instead of wrapping it in\n",
          h.code.children("LayerCard.Primary"),
          ".",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { LayerCard } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  LayerCard(h, {
    className: "w-[250px] p-4",
    children: "Learn how to use Kumo components",
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic Card"),
        ComponentExample(h, {
          code: effectDemoCode("LayerCardBasicDemo"),
          children: [LayerCardBasicDemo(h)],
        }),
        d.h3("Surface-style Card"),
        h.p,
        h.p.children(
          "For simple card containers, render content directly inside ",
          h.code.children("LayerCard"),
          "\nwithout ",
          h.code.children("LayerCard.Primary"),
          ".",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("LayerCardSurfaceDemo"),
          children: [LayerCardSurfaceDemo(h)],
        }),
        d.h3("Multiple Cards"),
        ComponentExample(h, {
          code: effectDemoCode("LayerCardMultipleDemo"),
          children: [LayerCardMultipleDemo(h)],
        }),
        d.h3("Filter Toolbar with Small Tabs"),
        h.p,
        h.p.children(
          "Combine ",
          h.code.children("Tabs size=“sm”"),
          " with ",
          h.code.children("Input size=“sm”"),
          " inside a\nLayerCard for compact filter toolbars. Both share the same ",
          h.code.children("h-6.5"),
          " (26px) height.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("LayerCardFilterSubrequestsDemo"),
          children: [LayerCardFilterSubrequestsDemo(h)],
        }),
        d.h3("Test IDs"),
        h.p,
        effectOnly(
          h.p.children(
            h.code.children("LayerCard.Primary"),
            " and ",
            h.code.children("LayerCard.Secondary"),
            " accept ",
            h.code.children("aria-*"),
            " and ",
            h.code.children("data-*"),
            " props, such as ",
            h.code.children("data-testid"),
            " for testing, and any other attribute through ",
            h.code.children("attrs"),
            ".",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("LayerCardTestIdDemo"),
          children: [LayerCardTestIdDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "LayerCard",
          effect: effectProps("LayerCard"),
        }),
      ]),
    ];
  },
});
