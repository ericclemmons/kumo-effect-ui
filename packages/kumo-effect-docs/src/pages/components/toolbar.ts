// Port of kumo-docs-astro/src/pages/components/toolbar.mdx (drafted by scripts/port-mdx.mjs).
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ToolbarActionsDemo,
  ToolbarComboboxDemo,
  ToolbarDemo,
  ToolbarInputGroupDemo,
  ToolbarLabelsDemo,
  ToolbarLinksDemo,
  ToolbarMixedControlsDemo,
  ToolbarSelectDemo,
  ToolbarSizesDemo,
} from "../../demos/ToolbarDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "toolbar",
  title: "Toolbar",
  description: "Compose explicit toolbar controls into one clean grouped card.",
  sourceFile: "components/toolbar",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("ToolbarDemo"),
          children: [ToolbarDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Toolbar } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Toolbar } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        effectOnly(
          h.p.children(
            "Use ",
            h.code("Toolbar"),
            " when multiple controls should read as one compact toolbar or\nfilter card. Pass ",
            h.code("Toolbar.Button"),
            ", ",
            h.code("Toolbar.Link"),
            ", ",
            h.code("Toolbar.Input"),
            ", and\n",
            h.code("Toolbar.InputGroup"),
            " directly as its children. Compose a Select trigger or a Combobox input with\nthose toolbar controls through their ",
            h.code("render"),
            " props, such as ",
            h.code("render: Toolbar.Button(h, {})"),
            ".",
          ),
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Icon, InputGroup, Toolbar } from "@kumo-effect/kumo";
import {
  FunnelSimpleIcon,
  MagnifyingGlassIcon,
} from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Toolbar(h, {
    children: [
      Toolbar.InputGroup(h, {
        "aria-label": "Search DNS records",
        children: [
          InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
          InputGroup.Input(h, { placeholder: "Search DNS records" }),
        ],
      }),
      Toolbar.Button(h, { icon: FunnelSimpleIcon, "aria-label": "Filter" }),
    ],
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Behavior"),
        h.p.children(
          "Toolbar item components intentionally own grouped control presentation:",
        ),
        effectOnly(
          h.ul.children(
            h.li.children(
              "Every ",
              h.code("Toolbar.*"),
              " control uses the ",
              h.code("base"),
              " size by default.",
            ),
            h.li.children(
              "The Toolbar ",
              h.code("size"),
              " prop remains available for compatibility but is deprecated; omit it for the base size.",
            ),
            h.li.children(
              h.code("Toolbar.Button"),
              " always renders with quiet toolbar button styling.",
            ),
            h.li.children(
              h.code("Toolbar.Link"),
              " renders a ",
              h.code("LinkButton"),
              " with quiet toolbar styling and\nparticipates in arrow-key navigation.",
            ),
            h.li.children(
              h.code("Toolbar.InputGroup"),
              " passes props directly to ",
              h.code("InputGroup"),
              " with the resolved toolbar size.",
            ),
            h.li.children(
              "Give Select ",
              h.code("render: Toolbar.Button(h, {})"),
              " to compose its trigger into the toolbar.",
            ),
            h.li.children(
              "Give ",
              h.code("Combobox.TriggerInput"),
              " ",
              h.code("render: Toolbar.Input(h, {})"),
              " for an editable toolbar combobox. The Combobox must then be a direct child of the Toolbar.",
            ),
            h.li.children(
              h.code("Combobox.TriggerValue"),
              " takes no ",
              h.code("render"),
              ", so a button-style toolbar combobox isn’t ported.",
            ),
            h.li.children(
              "Select and Combobox retain their value behavior, popups, filtering, and form inputs while joining toolbar arrow-key navigation.",
            ),
            h.li.children(
              "Adjacent toolbar items share borders and only the Toolbar’s outer corners are rounded.",
            ),
            h.li.children(
              "A Select or Combobox without a rendered Toolbar control keeps its standalone presentation and does not join the toolbar’s roving focus order.",
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Select"),
        h.p.children(
          "Select keeps its regular root props, including ",
          h.code("items"),
          ". Its ",
          h.code("render"),
          " prop\nreplaces the trigger, so rendering ",
          h.code("Toolbar.Button"),
          " makes that trigger a toolbar\nitem without replacing the Select root.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarSelectDemo"),
          children: [ToolbarSelectDemo(h)],
        }),
        d.h3("Combobox"),
        effectOnly(
          h.p.children(
            "Compose an editable Combobox trigger with ",
            h.code("Toolbar.Input"),
            ". A non-editable\nvalue trigger isn’t ported: ",
            h.code("Combobox.TriggerValue"),
            " takes no ",
            h.code("render"),
            ". Continue to\ncompose the popup from regular ",
            h.code("Combobox.*"),
            " parts. In a horizontal toolbar,\nplace an editable trigger last so left and right arrows can continue to serve\nboth text-cursor and toolbar navigation predictably.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarComboboxDemo"),
          children: [ToolbarComboboxDemo(h)],
        }),
        d.h3("Input Shorthand"),
        h.p.children(
          "Use ",
          h.code("Toolbar.Input"),
          " for simple text inputs that do not need addons.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarMixedControlsDemo"),
          children: [ToolbarMixedControlsDemo(h)],
        }),
        d.h3("Input Group"),
        h.p.children(
          "Use ",
          h.code("Toolbar.InputGroup"),
          " when one toolbar item needs its own\ninline addon or suffix.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarInputGroupDemo"),
          children: [ToolbarInputGroupDemo(h)],
        }),
        d.h3("Deprecated sizing"),
        h.p.children(
          "The ",
          h.code("size"),
          " prop still supports ",
          h.code("xs"),
          ", ",
          h.code("sm"),
          ", ",
          h.code("base"),
          ", and ",
          h.code("lg"),
          " for compatibility,\nbut it is deprecated and will be removed in a future major release. Omit it to\nuse the default ",
          h.code("base"),
          " size.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarSizesDemo"),
          children: [ToolbarSizesDemo(h)],
        }),
        d.h3("Button Actions"),
        h.p.children(
          "Toolbar buttons use quiet styling so grouped actions remain\nvisually quiet and consistent.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarActionsDemo"),
          children: [ToolbarActionsDemo(h)],
        }),
        d.h3("Links"),
        h.p.children(
          "Use ",
          h.code("Toolbar.Link"),
          " for navigation actions. It accepts ",
          h.code("LinkButton"),
          " props except\nfor ",
          h.code("size"),
          " and ",
          h.code("variant"),
          ", which are controlled by the Toolbar.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarLinksDemo"),
          children: [ToolbarLinksDemo(h)],
        }),
        d.h3("Accessible Labels"),
        h.p.children(
          "Use ",
          h.code("aria-label"),
          " or ",
          h.code("aria-labelledby"),
          " for compact controls without visible\nlabels. A Select trigger and each Combobox trigger still need an accessible\nname. For editable inputs, toolbar focus moves only when the caret is already at\nthe relevant text boundary; while a popup is open, arrow keys navigate its\noptions instead.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToolbarLabelsDemo"),
          children: [ToolbarLabelsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Toolbar", effect: effectProps("Toolbar") }),
        h.p.children(
          h.code("size"),
          " is deprecated. Omit it to use the default base size.",
        ),
        d.h3("Select composition"),
        effectOnly(
          h.p.children(
            "Pass ",
            h.code("render: Toolbar.Button(h, {})"),
            " to Select. Configure disabled-focus behavior\non the rendered toolbar control:",
          ),
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `Select(h, {
  "aria-label": "Sort records",
  disabled: true,
  items: { name: "Name" },
  render: Toolbar.Button(h, { focusableWhenDisabled: false }),
});`,
            ),
          ),
        ),
        d.h3("Combobox composition"),
        effectOnly(
          h.p.children(
            "Pass ",
            h.code("render: Toolbar.Input(h, {})"),
            " to ",
            h.code("Combobox.TriggerInput"),
            ". Rendering\n",
            h.code("Toolbar.Button"),
            " from ",
            h.code("Combobox.TriggerValue"),
            " isn’t ported:",
          ),
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `Combobox(h, {
  items,
  children: (combobox) => [
    Combobox.TriggerInput(h, combobox, {
      "aria-label": "Filter records",
      render: Toolbar.Input(h, {}),
    }),
    Combobox.Content(h, combobox, { children: [/* ... */] }),
  ],
});`,
            ),
          ),
        ),
        h.p.children(
          "Set ",
          h.code("focusableWhenDisabled"),
          " on the rendered ",
          h.code("Toolbar.Button"),
          " or ",
          h.code("Toolbar.Input"),
          "\nto control whether a disabled trigger remains in the toolbar’s roving focus\norder.",
        ),
      ]),
    ];
  },
});
