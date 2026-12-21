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
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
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
          effectCode(
            highlight(
              "ts",
              `import { Collapsible } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({ ChangedOpen: { open: Schema.Boolean } });

export const Example = Html.component({
  name: "Example",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: { ChangedOpen: ($, { open }) => $.evolve({ open }) },
  view: (h, { open }) =>
    Collapsible.Root(h, {
      open,
      onOpenChange: (open) => Message.ChangedOpen({ open }),
      children: [
        Collapsible.DefaultTrigger(h, { children: "Show details" }),
        Collapsible.DefaultPanel(h, {
          children: "Content with border-left accent styling.",
        }),
      ],
    }),
});`,
            ),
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
          effectCode(
            highlight(
              "ts",
              `// Inside the same component's view:
Collapsible.Root(h, {
  open,
  onOpenChange: (open) => Message.ChangedOpen({ open }),
  children: [
    Collapsible.Trigger(h, {
      render: Button(h, { variant: "ghost" }),
      children: open ? "Hide details" : "Show details",
    }),
    Collapsible.Panel(h, {
      className: "mt-2 p-4 bg-kumo-tint rounded-lg",
      children: "Custom styled panel content.",
    }),
  ],
});`,
            ),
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
        effectOnly(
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
                  " and an ",
                  h.code("onOpenChange"),
                  " that returns a message for controlled mode. Takes at most 16 children.",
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
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Collapsible.Root"),
        effectOnly(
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
                type: "(open: boolean) => M | undefined",
                description: "Returns a message for the requested open state.",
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
              children: {
                type: "CollapsibleChildren<M>",
                description:
                  "Trigger, DefaultTrigger, Panel, DefaultPanel and other content; at most 16.",
              },
              key: {
                type: "string",
                description:
                  "Identity among sibling Collapsibles (an accordion's items).",
              },
            },
          }),
        ),
        d.h3("Collapsible.Trigger"),
        effectOnly(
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
                h.td.children(h.code('View.PartTarget<"button">')),
                h.td.children("—"),
                h.td.children(
                  "Element whose attributes and classes the trigger takes, such as Button(h, {...}).",
                ),
              ),
              h.tr.children(
                h.td.children(h.code("className")),
                h.td.children(h.code("string")),
                h.td.children("—"),
                h.td.children("Additional CSS classes."),
              ),
            ),
          ),
        ),
        d.h3("Collapsible.Panel"),
        effectOnly(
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
        ),
        d.h3("Collapsible.DefaultTrigger"),
        effectOnly(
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
                h.td.children(h.code("Children<M>")),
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
        ),
        d.h3("Collapsible.DefaultPanel"),
        h.p.children(
          "Accepts all ",
          h.code("Collapsible.Panel"),
          " props in addition to the ones listed below.",
        ),
        effectOnly(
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
                h.td.children(h.code("Children<M>")),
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
        ),
      ]),
    ];
  },
});
