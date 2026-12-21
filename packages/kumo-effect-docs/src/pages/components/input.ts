// Port of kumo-docs-astro/src/pages/components/input.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  InputBareDemo,
  InputBasicDemo,
  InputControlledOnChangeDemo,
  InputControlledOnValueChangeDemo,
  InputDisabledDemo,
  InputErrorObjectDemo,
  InputErrorStringDemo,
  InputErrorWithoutLabelDemo,
  InputLabelTooltipDemo,
  InputOptionalFieldDemo,
  InputPasswordManagerIgnoreDemo,
  InputReactNodeLabelDemo,
  InputSizesDemo,
  InputTypesDemo,
  InputWithLabelDemo,
} from "../../demos/InputDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

export default definePage({
  slug: "input",
  title: "Input",
  description:
    "A text input field for user input with built-in label, description, and error support.",
  sourceFile: "components/input",
  baseUIComponent: "input",
  content: (d) => {
    const { h } = d;
    const matchRow = (match: string, description: string) =>
      h.tr
        .class("border-b border-kumo-hairline")
        .children(
          h.td.class("px-4 py-3 font-mono text-xs").children(match),
          h.td.class("px-4 py-3 text-xs").children(description),
        );
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("InputBasicDemo"),
          children: [InputBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Input } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Input } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.h3("With Built-in Field (Recommended)"),
        ...d.jsxP(
          "Use the `label` prop to enable the built-in Field wrapper with label,\ndescription, and error support.",
        ),
        d.code(
          highlight(
            "tsx",
            `import { Input } from "@cloudflare/kumo";

export default function Example() {
  return (
    <Input
      label="Email"
      placeholder="you@example.com"
      description="We'll never share your email"
    />
  );
}`,
          ),
        ),
        d.h3("Bare Input (Custom Layouts)"),
        ...d.jsxP(
          "For custom form layouts, use Input without `label`. Must provide `aria-label`\nor `aria-labelledby` for accessibility.",
        ),
        d.code(
          highlight(
            "tsx",
            `import { Input } from "@cloudflare/kumo";

export default function Example() {
  return <Input placeholder="Search..." aria-label="Search products" />;
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("With Label and Description"),
        ...d.jsxP(
          "The `label` prop enables the built-in Field wrapper with automatic vertical\nlayout (label above input).",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputWithLabelDemo"),
          children: [InputWithLabelDemo(h)],
        }),
        d.h3("With Error (String)"),
        ...d.jsxP(
          "Pass `error` as a string for simple error messages. Error styling is\nautomatically applied when the `error` prop is truthy.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputErrorStringDemo"),
          children: [InputErrorStringDemo(h)],
        }),
        d.h3("With Error (Validation Object)"),
        ...d.jsxP(
          "Pass `error` as an object with `message` and `match` for HTML5 validation.\nError shows when field validity matches.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputErrorObjectDemo"),
          children: [InputErrorObjectDemo(h)],
        }),
        d.h3("Input Sizes"),
        d.p("Four sizes available: `xs`, `sm`, `base` (default), `lg`."),
        ComponentExample(h, {
          code: effectDemoCode("InputSizesDemo"),
          children: [InputSizesDemo(h)],
        }),
        d.h3("Disabled"),
        ComponentExample(h, {
          code: effectDemoCode("InputDisabledDemo"),
          children: [InputDisabledDemo(h)],
        }),
        d.h3("Optional Field"),
        d.p(
          "Set `required={false}` to show “(optional)” text after the label.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputOptionalFieldDemo"),
          children: [InputOptionalFieldDemo(h)],
        }),
        d.h3("With Label Tooltip"),
        d.p(
          "Use `labelTooltip` to add an info icon with additional context on hover.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputLabelTooltipDemo"),
          children: [InputLabelTooltipDemo(h)],
        }),
        d.h3("ReactNode Label"),
        d.p("The `label` prop accepts ReactNode for rich formatting."),
        ComponentExample(h, {
          code: effectDemoCode("InputReactNodeLabelDemo"),
          children: [InputReactNodeLabelDemo(h)],
        }),
        d.h3("Controlled with onChange"),
        ...d.jsxP(
          "The standard React `onChange` handler receives the full event object. Use\n`e.target.value` to get the value.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputControlledOnChangeDemo"),
          children: [InputControlledOnChangeDemo(h)],
        }),
        d.h3("Controlled with onValueChange"),
        ...d.jsxP(
          "`onValueChange` is a convenience handler from Base UI that gives you the\nstring value directly — no event unwrapping needed. This is the same pattern\nused by `Select`, `Combobox`, and `Radio.Group`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputControlledOnValueChangeDemo"),
          children: [InputControlledOnValueChangeDemo(h)],
        }),
        d.h3("Bare Input (No Label)"),
        ...d.jsxP(
          "Input without `label` renders as a bare input. Must provide `aria-label` for\naccessibility.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputBareDemo"),
          children: [InputBareDemo(h)],
        }),
        d.h3("Error Without Label"),
        ...d.jsxP(
          "Error messages and descriptions render even without a visible `label` — use\n`aria-label` to keep the input accessible.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputErrorWithoutLabelDemo"),
          children: [InputErrorWithoutLabelDemo(h)],
        }),
        d.h3("Input Types"),
        ...d.jsxP(
          "Supports all HTML input types: `text`, `email`, `password`, `number`, `tel`,\n`url`, etc.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputTypesDemo"),
          children: [InputTypesDemo(h)],
        }),
        d.h3("Password Manager Overlays"),
        ...d.jsxP(
          "Set `passwordManagerIgnore` on non-credential inputs that password managers\nmight incorrectly classify as login fields.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputPasswordManagerIgnoreDemo"),
          children: [InputPasswordManagerIgnoreDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.p(
          "Input accepts all standard HTML input attributes plus the following:",
        ),
        PropsTable(h, { component: "Input", effect: effectProps("Input") }),
        d.h3("Validation Error Types"),
        ...d.jsxP(
          "When using `error` as an object, the `match` property corresponds to HTML5 ValidityState values:",
        ),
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
                      h.th
                        .class("px-4 py-3 text-left font-semibold")
                        .children("Match"),
                      h.th
                        .class("px-4 py-3 text-left font-semibold")
                        .children("Description"),
                    ),
                ),
                h.tbody.children(
                  matchRow("valueMissing", "Required field is empty"),
                  matchRow(
                    "typeMismatch",
                    "Value doesn’t match type (e.g., invalid email)",
                  ),
                  matchRow(
                    "patternMismatch",
                    "Value doesn’t match pattern attribute",
                  ),
                  matchRow("tooShort", "Value shorter than minLength"),
                  matchRow("tooLong", "Value longer than maxLength"),
                  matchRow("rangeUnderflow", "Value less than min"),
                  matchRow("rangeOverflow", "Value greater than max"),
                  matchRow(
                    "true",
                    "Always show error (for server-side validation)",
                  ),
                ),
              ),
          ),
      ]),

      ComponentSection(h, [
        d.h2("Accessibility"),
        h.div
          .class("space-y-4 text-sm")
          .children(
            h.div.children(
              d.h3("Label Requirement"),
              ...d.jsxP("Inputs require an accessible name via one of:"),
              h.ul
                .class("mt-2 ml-4 list-disc space-y-1")
                .children(
                  h.li.children(...inline(h, "`label` prop (recommended)")),
                  h.li.children(
                    ...inline(
                      h,
                      "`placeholder` + `aria-label` for bare inputs",
                    ),
                  ),
                  h.li.children(
                    ...inline(
                      h,
                      "`aria-labelledby` for custom label association",
                    ),
                  ),
                ),
              h.p.class("mt-2"),
              d.p(
                "Missing accessible names trigger console warnings in development.",
              ),
              h.p,
            ),
            h.div.children(
              d.h3("Error Association"),
              ...d.jsxP(
                "Error messages are automatically associated with the input via ARIA\nattributes for screen reader announcement.",
              ),
            ),
          ),
      ]),
    ];
  },
});
