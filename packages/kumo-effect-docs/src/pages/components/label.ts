// Port of kumo-docs-astro/src/pages/components/label.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  LabelBasicDemo,
  LabelFormMixedDemo,
  LabelOptionalFieldDemo,
  LabelReactNodeDemo,
  LabelStandaloneDemo,
  LabelWithTooltipDemo,
} from "../../demos/LabelDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "label",
  title: "Label",
  description:
    "A label component for form fields with support for required/optional indicators and tooltips.",
  sourceFile: "components/label",
  content: (d) => {
    const { h } = d;
    const th = (text: string) =>
      h.th.class("px-4 py-3 text-left font-semibold").children(text);
    const mono = (text: string) =>
      h.td.class("px-4 py-3 font-mono text-xs").children(text);
    const row = (prop: string, type: string, description: any) =>
      h.tr
        .class("border-b border-kumo-hairline")
        .children(
          mono(prop),
          mono(type),
          mono("-"),
          h.td.class("px-4 py-3 text-xs").children(description),
        );
    const list = (...items: Array<any>) =>
      h.ul
        .class("ml-4 list-disc space-y-1")
        .children(...items.map((item) => h.li.children(item)));
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("LabelBasicDemo"),
          children: [LabelBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Label } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Label } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.h3("With Form Components (Recommended)"),
        ...d.jsxP(
          "Label features are automatically available through form components like `Input`, `Select`, `Checkbox`, and `Switch` via the `required` and `labelTooltip` props.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Input } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  h.div.children(
    // Optional field with "(optional)" text
    Input(h, { label: "Phone", required: false, placeholder: "+1 555-0000" }),
    // With tooltip
    Input(h, {
      label: "API Key",
      labelTooltip: "Find this in your dashboard settings",
    }),
  );`,
            ),
          ),
        ),
        d.h3("Standalone Label"),
        d.p("For custom form layouts, use the `Label` component directly."),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Label } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Label(h, { tooltip: "This field is mandatory", children: "Username" });`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Optional Field"),
        d.effectP("Shows gray “(optional)” text when `required: false`."),
        ComponentExample(h, {
          code: effectDemoCode("LabelOptionalFieldDemo"),
          children: [LabelOptionalFieldDemo(h)],
        }),
        d.h3("With Tooltip"),
        d.p("Shows an info icon with a tooltip for additional context."),
        ComponentExample(h, {
          code: effectDemoCode("LabelWithTooltipDemo"),
          children: [LabelWithTooltipDemo(h)],
        }),
        d.h3("ReactNode Label Content"),
        d.effectP(
          "Labels take any view content (`Children<M>`), not just strings, for rich formatting.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LabelReactNodeDemo"),
          children: [LabelReactNodeDemo(h)],
        }),
        d.h3("Form with Mixed Fields"),
        d.p(
          "Real-world example showing required and optional fields together.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LabelFormMixedDemo"),
          children: [LabelFormMixedDemo(h)],
        }),
        d.h3("Standalone Label"),
        d.p("Use Label directly for custom layouts or non-form contexts."),
        ComponentExample(h, {
          code: effectDemoCode("LabelStandaloneDemo"),
          children: [LabelStandaloneDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Label Props"),
        d.p(
          "Pass the label content as `children`. `showOptional` defaults to `false`.",
        ),
        PropsTable(h, { component: "Label", effect: effectProps("Label") }),
        d.h3("Form Component Label Props"),
        ...d.effectJsxP(
          "These props are available on Input, InputArea, Select, Checkbox, Switch,\nSensitiveInput, Combobox, Autocomplete, InputGroup, and TagInput:",
        ),
        effectOnly(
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
                        th("Prop"),
                        th("Type"),
                        th("Default"),
                        th("Description"),
                      ),
                  ),
                  h.tbody.children(
                    row(
                      "label",
                      "Children<M>",
                      "Label content (enables Field wrapper)",
                    ),
                    row(
                      "required",
                      "boolean",
                      d.p(
                        "When false: shows “(optional)” text. Also sets HTML required\nattribute.",
                      ),
                    ),
                    row(
                      "labelTooltip",
                      "string | number",
                      d.p("Tooltip content shown via info icon next to label"),
                    ),
                  ),
                ),
            ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Design Guidelines"),
        h.div
          .class("space-y-4 text-sm")
          .children(
            h.div.children(
              d.h3("When to Use Optional Indicators"),
              list(
                d.p(
                  "Use “(optional)” for optional fields when most fields are required",
                ),
                "Be consistent within a form",
                "Default fields (no indicator) are assumed required by users",
              ),
            ),
            h.div.children(
              d.h3("When to Use Tooltips"),
              list(
                "Provide additional context that doesn’t fit in the label",
                "Explain format requirements or validation rules",
                "Link to help documentation for complex fields",
                "Keep tooltip content concise - 1-2 sentences max",
              ),
            ),
            h.div.children(
              d.h3("Accessibility"),
              list(
                d.p(
                  "Optional indicators are purely visual - use the `required` attribute\nfor validation",
                ),
                "Tooltips are accessible via keyboard focus on the info icon",
                "Screen readers will announce tooltip content when focused",
              ),
            ),
          ),
      ]),
    ];
  },
});
