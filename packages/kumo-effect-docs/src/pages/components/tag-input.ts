// Port of kumo-docs-astro/src/pages/components/tag-input.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  TagInputDemo,
  TagInputFormDemo,
  TagInputLimitedDemo,
  TagInputLocalizationDemo,
  TagInputReadOnlyDemo,
  TagInputUnrestrictedDemo,
} from "../../demos/TagInputDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "tag-input",
  title: "Tag Input",
  description:
    "A creatable multi-value input for values that do not come from a predefined option list.",
  sourceFile: "components/tag-input",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("TagInputDemo"),
          children: [TagInputDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { TagInput } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h2("Usage"),
        d.p(
          "Use `value` with `onValueChange` to control the tags. Use `defaultValue` for uncontrolled usage.",
        ),
        d.code(
          highlight(
            "tsx",
            `const [tags, setTags] = useState<string[]>([]);

<TagInput
  label="Labels"
  value={tags}
  onValueChange={setTags}
  placeholder="Add a label"
/>`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Unrestricted values"),
        ComponentExample(h, {
          code: effectDemoCode("TagInputUnrestrictedDemo"),
          children: [TagInputUnrestrictedDemo(h)],
        }),

        d.h3("Maximum values"),
        ComponentExample(h, {
          code: effectDemoCode("TagInputLimitedDemo"),
          children: [TagInputLimitedDemo(h)],
        }),

        d.h3("Forms"),
        d.p(
          "Set `name` to submit each tag as a separate form value, so `FormData.getAll(name)` returns the tags. Text still in the input becomes a tag when focus leaves it, so clicking a submit button includes it. `required` passes once there’s at least one tag.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TagInputFormDemo"),
          children: [TagInputFormDemo(h)],
        }),

        d.h3("Read-only"),
        d.p(
          "`readOnly` shows the tags and keeps the input focusable, but tags can’t be added or removed. Like a native read-only input, it’s skipped by form validation, even when `required` is set.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TagInputReadOnlyDemo"),
          children: [TagInputReadOnlyDemo(h)],
        }),

        d.h3("Localization"),
        ComponentExample(h, {
          code: effectDemoCode("TagInputLocalizationDemo"),
          children: [TagInputLocalizationDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Behavior"),
        d.p(
          "Press Enter, comma, or Tab to create a tag. Blur also commits the current value. Pasting comma- or newline-separated text inserts it into the current text at the cursor, then creates each value synchronously. Pasting text without a separator works like a normal paste. Duplicate values are ignored.",
        ),
        d.h2("Localization"),
        d.p(
          "Use `labels` to translate all TagInput-generated text: the fallback input name, tag removal action, invalid-value feedback, and maximum-value feedback.",
        ),
        d.code(
          highlight(
            "tsx",
            `<TagInput
  label="Etiquetas"
  labels={{
    input: "Agregar etiqueta",
    removeValue: (value) => \`Eliminar \${value}\`,
    invalidValue: (value) => \`\${value} no es valido.\`,
    maxValuesReached: (maxValues) => \`Maximo de \${maxValues} etiquetas.\`,
  }}
/>`,
          ),
        ),
        d.h2("API Reference"),
        PropsTable(h, {
          component: "TagInput",
          effect: effectProps("TagInput"),
        }),
      ]),
    ];
  },
});
