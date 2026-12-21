// Port of kumo-docs-astro/src/pages/components/tabs.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  TabsControlledDemo,
  TabsDefaultDemo,
  TabsDynamicCountDemo,
  TabsManyDemo,
  TabsOverflowDemo,
  TabsSegmentedDemo,
  TabsSmDemo,
  TabsUnderlineDemo,
} from "../../demos/TabsDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "tabs",
  title: "Tabs",
  description:
    "A set of layered sections of content, known as tab panels, displayed one at a time.",
  sourceFile: "components/tabs",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("TabsDefaultDemo"),
          children: [TabsDefaultDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Tabs } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Tabs } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Tabs } from "@cloudflare/kumo";

export default function Example() {
  return (
    <Tabs
      tabs={[
        { value: "overview", label: "Overview" },
        { value: "settings", label: "Settings" },
      ]}
      selectedValue="overview"
    />
  );
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Variants"),
        d.h4("Segmented (Default)"),
        h.p.children(
          "A pill-shaped indicator slides between tabs on a subtle background.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TabsSegmentedDemo"),
          children: [TabsSegmentedDemo(h)],
        }),
        d.h4("Underline"),
        h.p,
        h.p.children(
          "A bottom border with a primary-colored indicator. The active tab has bolder\ntext for emphasis.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("TabsUnderlineDemo"),
          children: [TabsUnderlineDemo(h)],
        }),
        d.h3("Small Size"),
        h.p,
        h.p.children(
          "Use ",
          h.code('size="sm"'),
          " for a compact tab bar (",
          h.code("h-5.5"),
          " / 22px segmented, ",
          h.code("h-6.5"),
          " /\n26px underline). Useful inside toolbars and filter rows.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("TabsSmDemo"),
          children: [TabsSmDemo(h)],
        }),
        d.h3("Controlled"),
        h.p.children(
          "Use the ",
          h.code("value"),
          " and ",
          h.code("onValueChange"),
          " props for controlled state.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TabsControlledDemo"),
          children: [TabsControlledDemo(h, {})],
        }),
        d.h3("Many Tabs"),
        h.p.children(
          "Tabs automatically scroll horizontally when there are many items.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TabsManyDemo"),
          children: [TabsManyDemo(h)],
        }),
        d.h3("Horizontal Overflow"),
        h.p,
        h.p.children(
          "When segmented tabs overflow their container, scroll buttons appear at the\nclipped edge. Use them, horizontal scrolling, or mouse drag to reveal\noff-screen tabs. In a right-to-left layout (",
          h.code.children("dir=“rtl”"),
          "), the\nbuttons and the edge fades mirror, and the default button labels name the\nside each button is on.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("TabsOverflowDemo"),
          children: [TabsOverflowDemo(h)],
        }),
        d.h3("Dynamic Tab Count"),
        h.p,
        h.p.children(
          "This example toggles between an overflowing tab set and the production-like\nseven-tab set. When the extra tabs disappear, the end overflow control should\nhide once the remaining tabs fit.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("TabsDynamicCountDemo"),
          children: [TabsDynamicCountDemo(h, {})],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Tabs", effect: effectProps("Tabs") }),
        d.h3("TabsItem"),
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
                        .children("Property"),
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-semibold" })
                        .children("Type"),
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-semibold" })
                        .children("Required"),
                    ),
                ),
                h.tbody
                  .attrs({ class: "text-kumo-subtle" })
                  .children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("value"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("string"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("Yes"),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("label"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("ReactNode"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("Yes"),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("className"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("string"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("No"),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("render"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("TabsTab.Props[“render”]"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("No"),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("nativeButton"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("boolean"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("No"),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("disabled"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("boolean"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono text-xs" })
                          .children("No"),
                      ),
                  ),
              ),
          ),
      ]),
    ];
  },
});
