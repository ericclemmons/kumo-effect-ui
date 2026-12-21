// Port of kumo-docs-astro/src/pages/components/select.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  SelectBasicDemo,
  SelectComplexDemo,
  SelectCustomRenderingDemo,
  SelectDisabledItemsDemo,
  SelectDisabledOptionsDemo,
  SelectDynamicPlacementDemo,
  SelectGroupedDemo,
  SelectGroupedWithDisabledDemo,
  SelectLoadingDataDemo,
  SelectLoadingDemo,
  SelectLongListDemo,
  SelectMultipleDemo,
  SelectPlaceholderDemo,
  SelectPlacementDemo,
  SelectSizesDemo,
  SelectWithDescriptionDemo,
  SelectWithErrorDemo,
  SelectWithoutLabelDemo,
  SelectWithTooltipDemo,
} from "../../demos/SelectDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "select",
  title: "Select",
  description:
    "Displays a list of options for the user to pick from—triggered by a button.",
  sourceFile: "components/select",
  baseUIComponent: "select",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("SelectBasicDemo"),
          children: [SelectBasicDemo(h, "select-hero")],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Select } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Select } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Select } from "@cloudflare/kumo";

export default function Example() {
  const [value, setValue] = useState("apple");

  return (
    <Select
      label="Favorite Fruit"
      value={value}
      onValueChange={(v) => setValue(v ?? "apple")}
      items={{ apple: "Apple", banana: "Banana", cherry: "Cherry" }}
    />
  );
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        ...d.jsxP(
          "A select with a visible label. When you provide the `label` prop, the select\nautomatically renders inside a Field wrapper with the label displayed above\nit.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectBasicDemo"),
          key: "SelectBasicDemo-2",
          children: [SelectBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Sizes"),
        d.p("Use the `size` prop to match Input sizing (xs, sm, base, lg)."),
        ComponentExample(h, {
          code: effectDemoCode("SelectSizesDemo"),
          children: [SelectSizesDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Placement"),
        ...d.jsxP(
          'The popup prefers `side="bottom"` and flips automatically when that side runs\nout of room. Use `side`, `align`, `sideOffset` and `alignOffset` to pin it\nexplicitly — collision handling still applies.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectPlacementDemo"),
          children: [SelectPlacementDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Aligned to the selected option"),
        ...d.jsxP(
          "Set `alignItemWithTrigger` to overlay the popup on the trigger so the selected\noption sits directly on top of it, the way a native `select` behaves. Options\nbefore the selection render above the trigger and the rest below, so the popup\ncan extend in both directions. Both selects below have `Mars` selected\nmid-list — open them to compare. This mode disables itself and falls back to\nnormal anchored placement when there is not enough room.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectDynamicPlacementDemo"),
          children: [SelectDynamicPlacementDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Without Visible Label"),
        ...d.jsxP(
          "When a visible label isn’t needed (e.g., in compact UIs or when context is\nclear), use `aria-label` for accessibility.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectWithoutLabelDemo"),
          children: [SelectWithoutLabelDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("With Description"),
        ...d.jsxP(
          "Select integrates with the Field wrapper to show description text below the\ninput.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectWithDescriptionDemo"),
          children: [SelectWithDescriptionDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("With Error"),
        ...d.jsxP(
          "Pass the `error` prop to display a validation error. When an error is present,\nit replaces the description in the UI.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectWithErrorDemo"),
          children: [SelectWithErrorDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Placeholder"),
        ...d.jsxP(
          "Use the `placeholder` prop to show text when no value is selected. When using\n`renderValue` to customize the display of selected values, the placeholder is\nshown instead of calling `renderValue` when the value is `null`.",
        ),
        d.code(
          highlight(
            "tsx",
            `<Select
  placeholder="Select a user..."
  value={user}
  renderValue={(user) => user.name} // Only called when user is not null
/>`,
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectPlaceholderDemo"),
          children: [SelectPlaceholderDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Label with Tooltip"),
        ...d.jsxP(
          "Add a tooltip icon next to the label for additional context using\n`labelTooltip`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectWithTooltipDemo"),
          children: [SelectWithTooltipDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Custom Rendering"),
        ...d.jsxP(
          "Use `renderValue` to customize how the selected value appears in the trigger\nbutton. This is useful when working with complex object data structures\ninstead of simple string values.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectCustomRenderingDemo"),
          children: [SelectCustomRenderingDemo(h)],
        }),
        ...d.jsxP(
          "The `renderValue` function is only called when a value is selected. Use\n`placeholder` to define what to show when no value is selected.",
        ),
        ...d.jsxP(
          "Select compares value with items to find which one is selected. For object\nitems, it will compare if the object is the same reference not by value by\ndefault. If you want to compare object items by value, you can use\n`isItemEqualToValue` prop.",
        ),
        d.code(
          highlight(
            "tsx",
            `<Select
  className="w-[200px]"
  placeholder="Select a language..."
  renderValue={(v) => (
    <span>
      {v.emoji} {v.label}
    </span>
  )}
  value={value}
  onValueChange={(v) => setValue(v)}
  // Provides custom comparison logic
  isItemEqualToValue={(item, value) => item.value === value.value}
>
  {languages.map((language) => (
    <Select.Option key={language.value} value={language}>
      {language.emoji} {language.label}
    </Select.Option>
  ))}
</Select>`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h3("Loading"),
        ...d.jsxP(
          "A select component with loading state. The loading state is passed to the\ncomponent via the `loading` prop.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectLoadingDemo"),
          children: [
            h.div
              .class("flex flex-col gap-4")
              .children(
                h.p.class("text-kumo-default").children("Loading State"),
                SelectLoadingDemo(h),
                h.p
                  .class("text-kumo-default")
                  .children("Loading From Server (simulated 2s delay)"),
                SelectLoadingDataDemo(h),
              ),
          ],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Multiple Selection"),
        ...d.jsxP(
          "Enable multiple selection with the `multiple` prop. The value becomes an array\nof selected items. Use `placeholder` for the empty state and `renderValue` to\ncustomize how selections are displayed.",
        ),
        d.code(
          highlight(
            "tsx",
            `<Select
  multiple
  placeholder="Select columns..."
  value={selectedColumns}
  renderValue={(columns) => columns.join(", ")}
  onValueChange={setSelectedColumns}
>
  <Select.Option value="name">Name</Select.Option>
  <Select.Option value="email">Email</Select.Option>
</Select>`,
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectMultipleDemo"),
          children: [SelectMultipleDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("More Example"),
        ComponentExample(h, {
          code: effectDemoCode("SelectComplexDemo"),
          children: [SelectComplexDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Disabled Options"),
        ...d.jsxP(
          "Options can be disabled with the `disabled` prop. Disabled options are greyed\nout and cannot be selected.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectDisabledOptionsDemo"),
          children: [SelectDisabledOptionsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Disabled Items (via items prop)"),
        ...d.jsxP(
          "The `items` object-map prop accepts descriptor objects with `disabled`\nalongside plain string values.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectDisabledItemsDemo"),
          children: [SelectDisabledItemsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Grouped Options"),
        ...d.jsxP(
          "Use `Select.Group`, `Select.GroupLabel`, and `Select.Separator` to organize\noptions under labeled headers with visual dividers.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectGroupedDemo"),
          children: [SelectGroupedDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Groups with Disabled Options"),
        ...d.jsxP(
          "Combine groups, separators, and disabled options with info tooltips to clearly\nseparate available and unavailable choices.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectGroupedWithDisabledDemo"),
          children: [SelectGroupedWithDisabledDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h3("Long List (Scrolling Test)"),
        ...d.jsxP(
          "A select component with many options to test popup scrolling behavior. The\npopup should scroll smoothly without bounce/overscroll issues.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("SelectLongListDemo"),
          children: [SelectLongListDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Select"),
        PropsTable(h, { component: "Select", effect: effectProps("Select") }),
        d.h3("Select.Option"),
        PropsTable(h, {
          component: "Select.Option",
          effect: effectProps("Select.Option"),
        }),
        d.h3("Select.Group"),
        ...d.jsxP(
          'Groups related options together with an accessible `role="group"`. Use with\n`Select.GroupLabel` to provide a visible heading.',
        ),
        d.h3("Select.GroupLabel"),
        ...d.jsxP(
          "A visible heading for a `Select.Group`. Automatically associated with its\nparent group for accessibility.",
        ),
        d.h3("Select.Separator"),
        d.p(
          'A visual divider line between option groups. Renders with `role="separator"`.',
        ),
      ]),
    ];
  },
});
