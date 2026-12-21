// Port of kumo-docs-astro/src/pages/components/checkbox.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  CheckboxBasicDemo,
  CheckboxCardDemo,
  CheckboxCardHorizontalDemo,
  CheckboxCheckedDemo,
  CheckboxDefaultDemo,
  CheckboxDisabledDemo,
  CheckboxErrorDemo,
  CheckboxGroupDemo,
  CheckboxGroupErrorDemo,
  CheckboxIndeterminateDemo,
  CheckboxLabelFirstDemo,
  CheckboxLegendCustomDemo,
  CheckboxLegendSrOnlyDemo,
} from "../../demos/CheckboxDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "checkbox",
  title: "Checkbox",
  description:
    "A control that allows the user to toggle between checked and not checked. Features built-in label support with automatic horizontal layout.",
  sourceFile: "components/checkbox",
  baseUIComponent: "checkbox",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("CheckboxBasicDemo"),
          children: [CheckboxBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Checkbox } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Checkbox } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Checkbox } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Checkbox(h, { label: "Accept terms" });`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Default"),
        ...d.jsxP(
          "Checkbox with built-in label. The label automatically displays in a horizontal\nlayout (checkbox before label).",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxDefaultDemo"),
          children: [CheckboxDefaultDemo(h)],
        }),

        d.h3("Checked"),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxCheckedDemo"),
          children: [CheckboxCheckedDemo(h)],
        }),

        d.h3("Indeterminate"),
        d.p(
          "Used for “select all” patterns when some but not all items are selected.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxIndeterminateDemo"),
          children: [CheckboxIndeterminateDemo(h)],
        }),

        d.h3("Label First Layout"),
        d.effectP(
          "Use `controlFirst: false` to place the label before the checkbox.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxLabelFirstDemo"),
          children: [CheckboxLabelFirstDemo(h)],
        }),

        d.h3("Disabled"),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxDisabledDemo"),
          children: [CheckboxDisabledDemo(h)],
        }),

        d.h3("Error"),
        ...d.jsxP(
          "Error variant provides visual styling (red ring). For error messages, use\nCheckbox.Group.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxErrorDemo"),
          children: [CheckboxErrorDemo(h)],
        }),

        d.h3("Checkbox Group"),
        ...d.jsxP(
          "Group multiple checkboxes with a legend, description, and shared error\nmessages. Uses Checkbox.Group and Checkbox.Item.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxGroupDemo"),
          children: [CheckboxGroupDemo(h)],
        }),

        d.h3("Checkbox Group with Error"),
        ...d.jsxP(
          "Show validation errors at the group level. Error replaces description when\npresent.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxGroupErrorDemo"),
          children: [CheckboxGroupErrorDemo(h)],
        }),

        d.h3("Checkbox Card"),
        ...d.jsxP(
          'Use `appearance="card"` on the group to display each option as a selectable\nrow of a single card, separated by dividers. Combine with the `description`\nprop on each item for richer content. Card items place the checkbox after the\nlabel unless `controlFirst` is set.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxCardDemo"),
          children: [CheckboxCardDemo(h)],
        }),

        d.h3("Checkbox Card (Horizontal)"),
        ...d.jsxP(
          'Combine `appearance="card"` with `orientation="horizontal"` to lay the options\nout in two columns within the same card.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxCardHorizontalDemo"),
          children: [CheckboxCardHorizontalDemo(h)],
        }),

        d.h3("Visually Hidden Legend"),
        ...d.jsxP(
          'Use `Checkbox.Legend` with `className="sr-only"` to keep the legend accessible\nto screen readers while hiding it visually. This is useful when the group is\nalready labeled by a parent `Field` or heading, and showing the legend would\ncreate a redundant label.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxLegendSrOnlyDemo"),
          children: [CheckboxLegendSrOnlyDemo(h)],
        }),

        d.h3("Custom Legend Styling"),
        ...d.jsxP(
          "`Checkbox.Legend` accepts `className` for full control over legend\npresentation. Use it instead of the `legend` string prop when you need custom\ntypography, colors, or layout.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("CheckboxLegendCustomDemo"),
          children: [CheckboxLegendCustomDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Checkbox"),
        d.p(
          "Single checkbox component with built-in label and horizontal layout.",
        ),
        PropsTable(h, {
          component: "Checkbox",
          effect: effectProps("Checkbox"),
        }),

        d.h3("Checkbox.Group"),
        ...d.jsxP(
          "Wrapper for multiple checkboxes with legend, description, and error support.",
        ),
        PropsTable(h, {
          component: "Checkbox.Group",
          effect: effectProps("Checkbox.Group"),
        }),

        d.h3("Checkbox.Legend"),
        ...d.jsxP(
          'Composable legend sub-component for Checkbox.Group. Accepts `className` for\nfull styling control (e.g. `className="sr-only"` to visually hide). Use\ninstead of the `legend` string prop when you need custom legend styling.',
        ),
        PropsTable(h, {
          component: "Checkbox.Legend",
          effect: effectProps("Checkbox.Legend"),
        }),

        d.h3("Checkbox.Item"),
        d.p("Individual checkbox within Checkbox.Group."),
        PropsTable(h, {
          component: "Checkbox.Item",
          effect: effectProps("Checkbox.Item"),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Accessibility"),
        h.div
          .class("space-y-4 text-sm")
          .children(
            h.div.children(
              d.h3("Label Requirement"),
              ...d.effectJsxP(
                "Single checkboxes require a `label` prop or `aria-label` for accessibility.\nEffect UI doesn't warn when both are missing, so check this yourself.",
              ),
            ),
            h.div.children(
              d.h3("Keyboard Navigation"),
              h.p,
              h.p.children(
                h.kbd
                  .class("rounded bg-kumo-control px-1.5 py-0.5")
                  .children("Space"),
                " toggles\nthe checkbox.\n",
                h.kbd
                  .class("rounded bg-kumo-control px-1.5 py-0.5")
                  .children("Tab"),
                " moves focus\nbetween checkboxes.",
              ),
              h.p,
            ),
            h.div.children(
              d.h3("Screen Readers"),
              ...d.effectJsxP(
                "Checkbox.Group draws a `<fieldset>` labelled by its legend\n(`aria-labelledby`), so screen readers announce the group with its name.",
              ),
            ),
          ),
      ]),
    ];
  },
});
