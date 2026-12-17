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
import { demoCode, highlight } from "../../lib/highlight.ts";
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
          code: demoCode("TooltipHeroDemo"),
          children: [TooltipHeroDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          highlight(
            "tsx",
            `import { Tooltip, TooltipProvider } from "@cloudflare/kumo";`,
          ),
        ),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { Tooltip, TooltipProvider } from "@cloudflare/kumo/components/tooltip";`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Tooltip, Button } from "@cloudflare/kumo";

export default function Example() {
  return (
    <Tooltip content="Tooltip text" render={<Button />}>
      Hover me
    </Tooltip>
  );
}`,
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
          code: demoCode("TooltipBasicDemo"),
          children: [TooltipBasicDemo(h)],
        }),
        d.h3("Multiple Tooltips"),
        ComponentExample(h, {
          code: demoCode("TooltipMultipleDemo"),
          children: [TooltipMultipleDemo(h)],
        }),
        d.h3("Long Content / Overflow"),
        h.p,
        h.p.children(
          "Tooltips with long content automatically constrain their width to the available\nviewport space using ",
          h.code("--available-width"),
          " from Base UI’s Positioner. Hover over\nthe edge buttons to see the tooltip wrap instead of overflowing the viewport.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("TooltipOverflowDemo"),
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
          code: demoCode("TooltipDelayDemo"),
          children: [TooltipDelayDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("TooltipProvider"),
        h.p,
        h.p.children(
          h.code("TooltipProvider"),
          " groups multiple tooltips so that after the first tooltip has\nbeen shown, switching to another skips the open delay. Place it once at your\napp root or layout — not around each individual ",
          h.code("Tooltip"),
          ".",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// Wrap your app or layout once
<TooltipProvider>
  <App />
</TooltipProvider>

// Then use Tooltip anywhere inside
<Tooltip content="Add" render={<Button shape="square" icon={PlusIcon} />} />`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Tooltip"),
        PropsTable(h, { component: "Tooltip" }),
        d.h3("TooltipProvider"),
        PropsTable(h, { component: "Tooltip.Provider" }),
      ]),
    ];
  },
});
