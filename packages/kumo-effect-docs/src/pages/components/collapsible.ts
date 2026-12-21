// Port of kumo-docs-astro/src/pages/components/collapsible.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  CollapsibleAccordionDemo,
  CollapsibleBasicDemo,
  CollapsibleCustomTriggerDemo,
  CollapsibleFormDemo,
  CollapsibleHeroDemo,
  CollapsibleKeepMountedDemo,
  CollapsibleMultipleDemo,
} from "../../demos/CollapsibleDemo.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "collapsible",
  title: "Collapsible",
  description:
    "A composable disclosure component for showing and hiding content.",
  sourceFile: "components/collapsible",
  baseUIComponent: "collapsible",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("CollapsibleHeroDemo"),
          children: [CollapsibleHeroDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Collapsible } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Collapsible } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        h.p.children(
          "Collapsible uses a compound component pattern for full composition control.",
        ),
        d.h3("With Default Styling"),
        h.p.children(
          "Use ",
          h.code("DefaultTrigger"),
          " and ",
          h.code("DefaultPanel"),
          " for the classic Kumo style:",
        ),
        d.code(
          highlight(
            "tsx",
            `import { Collapsible } from "@cloudflare/kumo";

export default function Example() {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible.Root open={open} onOpenChange={setOpen}>
      <Collapsible.DefaultTrigger>Show details</Collapsible.DefaultTrigger>
      <Collapsible.DefaultPanel>
        Content with border-left accent styling.
      </Collapsible.DefaultPanel>
    </Collapsible.Root>
  );
}`,
          ),
        ),
        d.h3("Custom Trigger"),
        h.p.children(
          "Use the ",
          h.code("render"),
          " prop on ",
          h.code("Trigger"),
          " for full control over the trigger element:",
        ),
        d.code(
          highlight(
            "tsx",
            `<Collapsible.Root open={open} onOpenChange={setOpen}>
  <Collapsible.Trigger render={<Button variant="ghost" />}>
    {open ? "Hide" : "Show"} details
  </Collapsible.Trigger>
  <Collapsible.Panel className="mt-2 p-4 bg-kumo-tint rounded-lg">
    Custom styled panel content.
  </Collapsible.Panel>
</Collapsible.Root>`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        ComponentExample(h, {
          code: effectDemoCode("CollapsibleBasicDemo"),
          children: [CollapsibleBasicDemo(h)],
        }),
        d.h3("Multiple Items"),
        ComponentExample(h, {
          code: effectDemoCode("CollapsibleMultipleDemo"),
          children: [CollapsibleMultipleDemo(h)],
        }),
        d.h3("Custom Trigger"),
        h.p.children(
          "Use ",
          h.code("Collapsible.Trigger"),
          " with the ",
          h.code("render"),
          " prop for full control:",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CollapsibleCustomTriggerDemo"),
          children: [CollapsibleCustomTriggerDemo(h)],
        }),
        d.h3("Keep Mounted"),
        h.p.children(
          "Use ",
          h.code("keepMounted"),
          " on ",
          h.code("DefaultPanel"),
          " (or ",
          h.code("Panel"),
          ") to preserve internal state — such as form inputs — when the panel is collapsed:",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CollapsibleKeepMountedDemo"),
          children: [CollapsibleKeepMountedDemo(h)],
        }),
        d.h3("Form Content"),
        h.p.children(
          "Use ",
          h.code("DefaultPanel"),
          " with form controls to verify focus rings have enough room inside the animated panel:",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CollapsibleFormDemo"),
          children: [CollapsibleFormDemo(h)],
        }),
        d.h3("Accordion Pattern"),
        h.p.children(
          "Control which item is open to create an accordion where only one item can be expanded at a time:",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CollapsibleAccordionDemo"),
          children: [CollapsibleAccordionDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Sub-components"),
        h.table.children(
          h.thead.children(
            h.tr.children(
              h.th.children("Component"),
              h.th.children("Description"),
            ),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children(h.code("Collapsible.Root")),
              h.td.children(
                "Manages open state. Pass ",
                h.code("open"),
                " and ",
                h.code("onOpenChange"),
                " for controlled mode.",
              ),
            ),
            h.tr.children(
              h.td.children(h.code("Collapsible.Trigger")),
              h.td.children(
                "Button that toggles visibility. Use ",
                h.code("render"),
                " prop for custom elements.",
              ),
            ),
            h.tr.children(
              h.td.children(h.code("Collapsible.Panel")),
              h.td.children("Container for collapsible content."),
            ),
            h.tr.children(
              h.td.children(h.code("Collapsible.DefaultTrigger")),
              h.td.children(
                "Pre-styled trigger with text label and animated caret icon.",
              ),
            ),
            h.tr.children(
              h.td.children(h.code("Collapsible.DefaultPanel")),
              h.td.children(
                "Pre-styled panel with border-left accent and standard spacing.",
              ),
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Collapsible.Root"),
        PropsTable(h, {
          documentedProps: {
            open: {
              type: "boolean",
              description: "Whether the panel is visible (controlled).",
            },
            defaultOpen: {
              type: "boolean",
              default: "false",
              description: "Initial open state (uncontrolled).",
            },
            onOpenChange: {
              type: 'CollapsibleRootProps["onOpenChange"]',
              description: "Callback when the open state changes.",
            },
            disabled: {
              type: "boolean",
              default: "false",
              description: "Whether the collapsible is disabled.",
            },
            className: {
              type: "string",
              description: "Additional CSS classes.",
            },
          },
        }),
        d.h3("Collapsible.Trigger"),
        h.table.children(
          h.thead.children(
            h.tr.children(
              h.th.children("Prop"),
              h.th.children("Type"),
              h.th.children("Default"),
              h.th.children("Description"),
            ),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children(h.code("render")),
              h.td.children(h.code("ReactElement")),
              h.td.children("—"),
              h.td.children("Custom element to render as trigger."),
            ),
            h.tr.children(
              h.td.children(h.code("className")),
              h.td.children(h.code("string")),
              h.td.children("—"),
              h.td.children("Additional CSS classes."),
            ),
          ),
        ),
        d.h3("Collapsible.Panel"),
        h.table.children(
          h.thead.children(
            h.tr.children(
              h.th.children("Prop"),
              h.th.children("Type"),
              h.th.children("Default"),
              h.th.children("Description"),
            ),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children(h.code("className")),
              h.td.children(h.code("string")),
              h.td.children("—"),
              h.td.children("Additional CSS classes."),
            ),
            h.tr.children(
              h.td.children(h.code("keepMounted")),
              h.td.children(h.code("boolean")),
              h.td.children(h.code("false")),
              h.td.children(
                "Whether to keep the panel in the DOM when closed.",
              ),
            ),
          ),
        ),
        d.h3("Collapsible.DefaultTrigger"),
        h.table.children(
          h.thead.children(
            h.tr.children(
              h.th.children("Prop"),
              h.th.children("Type"),
              h.th.children("Default"),
              h.th.children("Description"),
            ),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children(h.code("children")),
              h.td.children(h.code("ReactNode")),
              h.td.children("—"),
              h.td.children("Label text displayed in the trigger."),
            ),
            h.tr.children(
              h.td.children(h.code("className")),
              h.td.children(h.code("string")),
              h.td.children("—"),
              h.td.children("Additional CSS classes."),
            ),
          ),
        ),
        d.h3("Collapsible.DefaultPanel"),
        h.p.children(
          "Accepts all ",
          h.code("Collapsible.Panel"),
          " props in addition to the ones listed below.",
        ),
        h.table.children(
          h.thead.children(
            h.tr.children(
              h.th.children("Prop"),
              h.th.children("Type"),
              h.th.children("Default"),
              h.th.children("Description"),
            ),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children(h.code("children")),
              h.td.children(h.code("ReactNode")),
              h.td.children("—"),
              h.td.children("Panel content."),
            ),
            h.tr.children(
              h.td.children(h.code("className")),
              h.td.children(h.code("string")),
              h.td.children("—"),
              h.td.children("Additional CSS classes."),
            ),
            h.tr.children(
              h.td.children(h.code("keepMounted")),
              h.td.children(h.code("boolean")),
              h.td.children(h.code("false")),
              h.td.children(
                "Whether to keep the panel in the DOM when closed.",
              ),
            ),
          ),
        ),
      ]),
    ];
  },
});
