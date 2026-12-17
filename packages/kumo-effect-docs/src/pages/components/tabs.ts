// Port of kumo-docs-astro/src/pages/components/tabs.mdx.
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
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

const tabsItemProps: ReadonlyArray<readonly [string, string, string]> = [
  ["value", "string", "Yes"],
  ["label", "ReactNode", "Yes"],
  ["className", "string", "No"],
  ["render", "TabsTab.Props[“render”]", "No"],
  ["nativeButton", "boolean", "No"],
  ["disabled", "boolean", "No"],
];

export default definePage({
  slug: "tabs",
  title: "Tabs",
  description:
    "A set of layered sections of content, known as tab panels, displayed one at a time.",
  sourceFile: "components/tabs",
  content: (d) => {
    const { h } = d;
    const cell = "px-4 py-3 font-mono text-xs";
    const head = "px-4 py-3 text-left font-semibold";
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("TabsDefaultDemo"),
          children: [TabsDefaultDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(highlight("tsx", `import { Tabs } from "@cloudflare/kumo";`)),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { Tabs } from "@cloudflare/kumo/components/tabs";`,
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
        d.p(
          "A pill-shaped indicator slides between tabs on a subtle background.",
        ),
        ComponentExample(h, {
          code: demoCode("TabsSegmentedDemo"),
          children: [TabsSegmentedDemo(h)],
        }),
        d.h4("Underline"),
        ...d.jsxP(
          "A bottom border with a primary-colored indicator. The active tab has bolder\ntext for emphasis.",
        ),
        ComponentExample(h, {
          code: demoCode("TabsUnderlineDemo"),
          children: [TabsUnderlineDemo(h)],
        }),
        d.h3("Small Size"),
        ...d.jsxP(
          'Use `size="sm"` for a compact tab bar (`h-5.5` / 22px segmented, `h-6.5` /\n26px underline). Useful inside toolbars and filter rows.',
        ),
        ComponentExample(h, {
          code: demoCode("TabsSmDemo"),
          children: [TabsSmDemo(h)],
        }),
        d.h3("Controlled"),
        d.p("Use the `value` and `onValueChange` props for controlled state."),
        ComponentExample(h, {
          code: demoCode("TabsControlledDemo"),
          children: [TabsControlledDemo(h)],
        }),
        d.h3("Many Tabs"),
        d.p(
          "Tabs automatically scroll horizontally when there are many items.",
        ),
        ComponentExample(h, {
          code: demoCode("TabsManyDemo"),
          children: [TabsManyDemo(h)],
        }),
        d.h3("Horizontal Overflow"),
        ...d.jsxP(
          "When segmented tabs overflow their container, scroll buttons appear at the\nclipped edge. Use them, horizontal scrolling, or mouse drag to reveal\noff-screen tabs. In a right-to-left layout (`dir=“rtl”`), the\nbuttons and the edge fades mirror, and the default button labels name the\nside each button is on.",
        ),
        ComponentExample(h, {
          code: demoCode("TabsOverflowDemo"),
          children: [TabsOverflowDemo(h)],
        }),
        d.h3("Dynamic Tab Count"),
        ...d.jsxP(
          "This example toggles between an overflowing tab set and the production-like\nseven-tab set. When the extra tabs disappear, the end overflow control should\nhide once the remaining tabs fit.",
        ),
        ComponentExample(h, {
          code: demoCode("TabsDynamicCountDemo"),
          children: [TabsDynamicCountDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Tabs" }),
        d.h3("TabsItem"),
        h.div
          .class("overflow-x-auto")
          .children(
            h.table
              .class("w-full text-sm")
              .children(
                h.thead.children(
                  h.tr
                    .class("border-b border-kumo-hairline")
                    .children(
                      h.th.class(head).children("Property"),
                      h.th.class(head).children("Type"),
                      h.th.class(head).children("Required"),
                    ),
                ),
                h.tbody
                  .class("text-kumo-subtle")
                  .children(
                    ...tabsItemProps.map(([name, type, required]) =>
                      h.tr
                        .class("border-b border-kumo-hairline")
                        .children(
                          h.td.class(cell).children(name),
                          h.td.class(cell).children(type),
                          h.td.class(cell).children(required),
                        ),
                    ),
                  ),
              ),
          ),
      ]),
    ];
  },
});
