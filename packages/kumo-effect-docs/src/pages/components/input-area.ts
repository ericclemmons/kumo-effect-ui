// Port of kumo-docs-astro/src/pages/components/input-area.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  InputAreaAutoResizeDemo,
  InputAreaBareDemo,
  InputAreaBasicDemo,
  InputAreaDisabledDemo,
  InputAreaErrorObjectDemo,
  InputAreaErrorStringDemo,
  InputAreaLabelTooltipDemo,
  InputAreaOptionalFieldDemo,
  InputAreaReactNodeLabelDemo,
  InputAreaRowsDemo,
  InputAreaSizesDemo,
  InputAreaWithLabelDemo,
} from "../../demos/InputAreaDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

export default definePage({
  slug: "input-area",
  title: "InputArea",
  description:
    "A multi-line text input for longer content with built-in label, description, and error support.",
  sourceFile: "components/input",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("InputAreaBasicDemo"),
          children: [InputAreaBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { InputArea } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { InputArea } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.p(
          "`Textarea` is also exported as an alias for `InputArea` for discoverability when migrating from other libraries.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.h3("With Built-in Field (Recommended)"),
        ...d.jsxP(
          "Use the `label` prop to enable the built-in Field wrapper with label,\ndescription, and error support.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { InputArea } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Description",
    placeholder: "Enter a description...",
    description: "Provide details about your project",
  });`,
            ),
          ),
        ),
        d.h3("Bare InputArea (Custom Layouts)"),
        ...d.jsxP(
          "For custom form layouts, use InputArea without `label`. Must provide\n`aria-label` or `aria-labelledby` for accessibility.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { InputArea } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  InputArea(h, { placeholder: "Add notes...", "aria-label": "Notes", rows: 3 });`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("With Label"),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaWithLabelDemo"),
          children: [InputAreaWithLabelDemo(h)],
        }),
        d.h3("Custom Row Count"),
        d.p("Use the `rows` prop to control the initial height."),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaRowsDemo"),
          children: [InputAreaRowsDemo(h)],
        }),
        d.h3("Error State (String)"),
        d.p(
          "Error styling is automatically applied when the `error` prop is truthy.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaErrorStringDemo"),
          children: [InputAreaErrorStringDemo(h)],
        }),
        d.h3("Error State (Object)"),
        d.effectP(
          "Use an error object with `match`. For now only `match: true` shows the error: ValidityState keys don't yet show after native validation.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaErrorObjectDemo"),
          children: [InputAreaErrorObjectDemo(h)],
        }),
        d.h3("Sizes"),
        d.p("Four sizes available: `xs`, `sm`, `base` (default), `lg`."),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaSizesDemo"),
          children: [InputAreaSizesDemo(h)],
        }),
        d.h3("Disabled"),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaDisabledDemo"),
          children: [InputAreaDisabledDemo(h)],
        }),
        d.h3("Auto Resize"),
        ...d.effectJsxP(
          "Use `autoResize` to let the textarea grow vertically as users type or paste\nmulti-line content (CSS `field-sizing: content`, where the browser supports it).\n`minRows` sets the minimum height. `maxRows` is accepted but doesn't cap growth yet.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaAutoResizeDemo"),
          children: [InputAreaAutoResizeDemo(h)],
        }),
        d.h3("Bare InputArea"),
        ...d.jsxP(
          "InputArea without `label` renders as a bare textarea. Must provide\n`aria-label` for accessibility.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaBareDemo"),
          children: [InputAreaBareDemo(h)],
        }),
        d.h3("Optional Field"),
        d.effectP(
          "Set `required: false` to show “(optional)” text after the label.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaOptionalFieldDemo"),
          children: [InputAreaOptionalFieldDemo(h)],
        }),
        d.h3("Label with Tooltip"),
        d.p(
          "Use `labelTooltip` to add an info icon with additional context on hover.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaLabelTooltipDemo"),
          children: [InputAreaLabelTooltipDemo(h)],
        }),
        d.h3("React Node Label"),
        d.effectP(
          "The `label` prop accepts any view content (`Children<M>`) for rich formatting.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputAreaReactNodeLabelDemo"),
          children: [InputAreaReactNodeLabelDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        ...d.effectJsxP(
          "InputArea takes the common textarea attributes, `aria-*` and `data-*` props, and any other attribute through `attrs`, plus the following:",
        ),
        PropsTable(h, {
          component: "InputArea",
          effect: effectProps("InputArea"),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Accessibility"),
        d.h3("Label Requirement"),
        d.p("InputArea requires an accessible name via one of:"),
        h.ul
          .class("ml-4 list-disc space-y-1")
          .children(
            h.li.children(...inline(h, "`label` prop (recommended)")),
            h.li.children(
              ...inline(h, "`placeholder` + `aria-label` for bare textareas"),
            ),
            h.li.children(
              ...inline(h, "`aria-labelledby` for custom label association"),
            ),
          ),
        h.p.class("mt-2"),
        d.effectP(
          "Effect UI doesn't warn about missing accessible names, so check this yourself.",
        ),
        h.p,
        d.h3("Error Association"),
        ...d.jsxP(
          "Error messages are automatically associated with the textarea via ARIA\nattributes for screen reader announcement.",
        ),
      ]),
    ];
  },
});
