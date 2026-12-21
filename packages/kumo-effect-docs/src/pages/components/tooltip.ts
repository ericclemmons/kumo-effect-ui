// Port of kumo-docs-astro/src/pages/components/tooltip.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  TooltipBasicDemo,
  TooltipDelayDemo,
  TooltipHeroDemo,
  TooltipMultipleDemo,
  TooltipOverflowDemo,
} from "../../demos/TooltipDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "tooltip",
  title: "Tooltip",
  description:
    "A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.",
  sourceFile: "components/tooltip",
  baseUIComponent: "tooltip",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("TooltipHeroDemo"),
          children: [TooltipHeroDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Tooltip, TooltipProvider } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Tooltip, TooltipProvider } from "@kumo-effect/kumo";`,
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
              `import { Button, Tooltip } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Tooltip(h, {
    content: "Tooltip text",
    render: Button(h, { children: "Hover me" }),
  });`,
            ),
          ),
        ),
        h.p.children(
          "For delay grouping across multiple tooltips, see ",
          h.a.attr("href", "#tooltipprovider").children("TooltipProvider"),
          ".",
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic Tooltip"),
        ComponentExample(h, {
          code: effectDemoCode("TooltipBasicDemo"),
          children: [TooltipBasicDemo(h)],
        }),
        d.h3("Multiple Tooltips"),
        ComponentExample(h, {
          code: effectDemoCode("TooltipMultipleDemo"),
          children: [TooltipMultipleDemo(h)],
        }),
        d.h3("Long Content / Overflow"),
        h.p,
        effectOnly(
          h.p.children(
            "Tooltips with long content automatically constrain their width to the available\nviewport space using ",
            h.code("--available-width"),
            " from the positioner of the headless ",
            h.code("Tooltip"),
            " in ",
            h.code("effect/ui/kit"),
            ". Hover over\nthe edge buttons to see the tooltip wrap instead of overflowing the viewport.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("TooltipOverflowDemo"),
          children: [TooltipOverflowDemo(h)],
        }),
        d.h3("Delay Control"),
        h.p,
        h.p.children(
          "Use ",
          h.code("delay"),
          " to control how long to wait before opening (default: 600ms) and\n",
          h.code("closeDelay"),
          " to control how long to wait before closing (default: 0ms).",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("TooltipDelayDemo"),
          children: [TooltipDelayDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("TooltipProvider"),
        h.p,
        effectOnly(
          h.p.children(
            h.code("TooltipProvider"),
            " groups the tooltips drawn by its ",
            h.code("view"),
            " function, so that after the first tooltip has\nbeen shown, switching to another skips the open delay. Every tooltip in it\nre-renders when the group changes, so wrap a toolbar or a row of buttons, not\na whole page or table. A ",
            h.code("Tooltip"),
            " outside a provider works on its own.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Wrap a toolbar or a row of buttons
TooltipProvider(h, {
  view: () =>
    h.div.class("flex gap-2").children(
      // Then use Tooltip anywhere inside
      Tooltip(h, {
        key: "add",
        content: "Add",
        render: Button(h, { shape: "square", icon: PlusIcon, "aria-label": "Add" }),
      }),
      Tooltip(h, {
        key: "language",
        content: "Change language",
        render: Button(h, {
          shape: "square",
          icon: TranslateIcon,
          "aria-label": "Change language",
        }),
      }),
    ),
});`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Tooltip"),
        PropsTable(h, { component: "Tooltip", effect: effectProps("Tooltip") }),
        d.h3("TooltipProvider"),
        effectOnly(
          PropsTable(h, {
            documentedProps: {
              view: {
                type: "() => View",
                required: true,
                description:
                  "Draws the content of the group. The tooltips it draws share the open delay.",
              },
              timeout: {
                type: "number",
                optional: true,
                default: 400,
                description:
                  "Milliseconds after the last tooltip in the group closes during which hovering another opens it at once.",
              },
            },
          }),
        ),
      ]),
    ];
  },
});
