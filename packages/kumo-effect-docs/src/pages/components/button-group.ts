// Port of kumo-docs-astro/src/pages/components/button-group.mdx (drafted by scripts/port-mdx.mjs).
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ButtonGroupDisabledDemo,
  ButtonGroupSecondaryDemo,
  ButtonGroupSizesDemo,
  ButtonGroupSplitDemo,
} from "../../demos/ButtonGroupDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "button-group",
  title: "Button Group",
  description:
    "Joins a primary action and a dropdown trigger into a single split button.",
  sourceFile: "components/button-group",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("ButtonGroupSplitDemo"),
          vrSection: "basic",
          vrTitle: "Basic",
          children: [ButtonGroupSplitDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("When to use"),
        h.p,
        h.p.children(
          h.code("ButtonGroup"),
          " joins a small set of tightly-coupled buttons into a single\ncontrol — most commonly a ",
          h.strong.children("split button"),
          ": a primary action next to a\ndropdown trigger for related, secondary actions.",
        ),
        h.p,
        h.p,
        h.p.children(
          h.strong.children("Grouping multiple independent buttons or inputs?"),
          " Use",
          " ",
          "\n",
          h.a.attrs({ href: "/components/toolbar" }).children("Toolbar"),
          " instead. A toolbar (e.g. a\nformatting bar or a page-level set of actions) needs roaming-focus keyboard\nsemantics that ",
          h.code("ButtonGroup"),
          " intentionally does not provide.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { ButtonGroup } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { ButtonGroup } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        h.p,
        h.p.children(
          h.code("ButtonGroup"),
          " is a layout wrapper. Its children keep their own ",
          h.code("variant"),
          ",\n",
          h.code("size"),
          ", and ",
          h.code("shape"),
          " — the group only flattens the inner corners and overlaps\nborders so the buttons share a single seam. Give the group an ",
          h.code("aria-label"),
          "\ndescribing the action, and give the dropdown trigger its own ",
          h.code("aria-label"),
          ".",
        ),
        h.p,
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `import { Button, ButtonGroup, DropdownMenu, Icon } from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  ButtonGroup(h, {
    "aria-label": "Deploy",
    children: [
      Button(h, { variant: "primary", children: "Deploy" }),
      DropdownMenu.Root(h, {
        key: "deploy",
        children: (menu) => [
          DropdownMenu.Trigger(h, menu, {
            render: Button(h, {
              variant: "primary",
              shape: "square",
              "aria-label": "More deploy options",
              children: Icon(h, CaretDownIcon),
            }),
          }),
          DropdownMenu.Content(h, menu, {
            children: DropdownMenu.Item(h, menu, { children: "Deploy to staging" }),
          }),
        ],
      }),
    ],
  });`,
            ),
          ),
        }),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Split button"),
        h.p.children(
          "A primary action joined with a dropdown trigger for secondary actions.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ButtonGroupSplitDemo"),
          key: "ButtonGroupSplitDemo-2",
          children: [ButtonGroupSplitDemo(h)],
        }),
        d.h3("Secondary"),
        h.p.children("Split buttons work with any button variant."),
        ComponentExample(h, {
          code: effectDemoCode("ButtonGroupSecondaryDemo"),
          children: [ButtonGroupSecondaryDemo(h)],
        }),
        d.h3("Sizes"),
        h.p.children(
          "Match the ",
          h.code("size"),
          " on both buttons to keep the split button aligned.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ButtonGroupSizesDemo"),
          children: [ButtonGroupSizesDemo(h)],
        }),
        d.h3("Disabled"),
        h.p,
        h.p.children(
          "Set ",
          h.code("disabled"),
          " on each button. Disable both when the whole split button is\nunavailable, or only the dropdown trigger when the primary action is still\navailable but no alternate action is.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("ButtonGroupDisabledDemo"),
          children: [ButtonGroupDisabledDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "ButtonGroup",
          effect: effectProps("ButtonGroup"),
        }),
      ]),
    ];
  },
});
