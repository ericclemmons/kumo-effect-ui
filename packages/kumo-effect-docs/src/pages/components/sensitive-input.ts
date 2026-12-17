// Port of kumo-docs-astro/src/pages/components/sensitive-input.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  SensitiveInputControlledDemo,
  SensitiveInputDemo,
  SensitiveInputSizesDemo,
  SensitiveInputStatesDemo,
} from "../../demos/SensitiveInputDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "sensitive-input",
  title: "Sensitive Input",
  description:
    "A masked input for sensitive values like API keys and passwords. Click to reveal.",
  sourceFile: "components/sensitive-input",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("SensitiveInputDemo"),
          children: [SensitiveInputDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          highlight(
            "tsx",
            `import { SensitiveInput } from "@cloudflare/kumo";`,
          ),
        ),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { SensitiveInput } from "@cloudflare/kumo/components/sensitive-input";`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { SensitiveInput } from "@cloudflare/kumo";

export default function Example() {
  return <SensitiveInput label="Secret" defaultValue="my-secret-key" />;
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Sizes"),
        d.p(
          "SensitiveInput supports multiple sizes to fit different contexts.",
        ),
        ComponentExample(h, {
          code: demoCode("SensitiveInputSizesDemo"),
          children: [SensitiveInputSizesDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Controlled"),
        d.p("Use controlled mode for full control over the input value."),
        ComponentExample(h, {
          code: demoCode("SensitiveInputControlledDemo"),
          children: [SensitiveInputControlledDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("States"),
        ...d.jsxP(
          "Various input states including error, disabled, read-only, and with\ndescription.",
        ),
        ComponentExample(h, {
          code: demoCode("SensitiveInputStatesDemo"),
          children: [SensitiveInputStatesDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "SensitiveInput" }),
      ]),
    ];
  },
});
