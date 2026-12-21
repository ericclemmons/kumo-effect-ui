// Port of kumo-docs-astro/src/pages/components/field.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import { FieldSwitchDemo } from "../../demos/FieldDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";

export default definePage({
  slug: "field",
  title: "Field",
  description:
    "Wrap a form control with a label, helper text, and a validation message.",
  sourceFile: "components/field",
  baseUIComponent: "field",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("FieldSwitchDemo"),
          children: [FieldSwitchDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Field } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Field } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        h.p.children(
          ...inline(
            h,
            "Use a control’s built-in `label` and `description` props when they meet your needs. For example, ",
          ),
          h.a.attr("href", "/components/input").children("Input"),
          " already wraps itself in Field when you pass a label.",
        ),
        h.p.children(
          "Use Field directly when you need to compose the label and helper text yourself, as in the ",
          h.a.attr("href", "/components/switch").children("Switch"),
          ...inline(
            h,
            " demo above. Pass the label to Field, not to the child Switch, so it renders without a second wrapper. Field puts the label before a switch or checkbox by default. Use `controlFirst` to place the control before the label.",
          ),
        ),
        d.h3("Validation"),
        d.effectP(
          'Pass `error: { message: "This value is already in use.", match: true }` to show an error. A browser `ValidityState` key such as `valueMissing` is accepted, but the error doesn\'t yet show after native validation. Field omits the description whenever you pass an error object, even when the error message itself is not shown.',
        ),
        d.effectP(
          "Set `required: false` to show “(optional)” after the label. To make a field required for form validation, set `required` on the control itself.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Field", effect: effectProps("Field") }),
      ]),
    ];
  },
});
