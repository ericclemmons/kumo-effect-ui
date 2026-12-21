// Port of kumo-docs-astro/src/pages/components/dropdown.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  DropdownAvatarTriggerDemo,
  DropdownBasicDemo,
  DropdownCheckboxDemo,
  DropdownInsetDemo,
  DropdownLinkItemDemo,
  DropdownLongListDemo,
  DropdownNestedDemo,
  DropdownOnClickDemo,
} from "../../demos/DropdownDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "dropdown",
  title: "Dropdown Menu",
  description:
    "Displays a menu to the user—such as a set of actions or functions—triggered by a button.",
  sourceFile: "components/dropdown",
  baseUIComponent: "menu",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("DropdownBasicDemo"),
          children: [DropdownBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { DropdownMenu } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { DropdownMenu } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { DropdownMenu, Button } from "@cloudflare/kumo";

export default function Example() {
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger render={<Button>Menu</Button>} />
      <DropdownMenu.Content>
        <DropdownMenu.Item onClick={() => console.log("edit")}>
          Edit
        </DropdownMenu.Item>
        <DropdownMenu.Item onClick={() => console.log("duplicate")}>
          Duplicate
        </DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item
          variant="danger"
          onClick={() => console.log("delete")}
        >
          Delete
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic Dropdown"),
        ComponentExample(h, {
          code: effectDemoCode("DropdownBasicDemo"),
          key: "DropdownBasicDemo-2",
          children: [DropdownBasicDemo(h)],
        }),
        d.h3("Inset Items"),
        h.p,
        h.p.children(
          "When any item in a menu has an icon, items without one (including labels)\nare inset automatically so their text lines up. Use ",
          h.code("inset"),
          " to force the\ninset when automatic detection can’t see the icon, for example when an item\nrenders its own content through ",
          h.code("render"),
          ".",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DropdownInsetDemo"),
          children: [DropdownInsetDemo(h)],
        }),
        d.h3("Handling Item Clicks"),
        h.p,
        h.p.children(
          "Use ",
          h.code("onClick"),
          " on ",
          h.code("DropdownMenu.Item"),
          " to handle actions. Each item receives a standard React mouse event handler.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DropdownOnClickDemo"),
          children: [DropdownOnClickDemo(h)],
        }),
        d.h3("Checkbox Items"),
        h.p,
        h.p.children(
          "Use ",
          h.code("DropdownMenu.CheckboxItem"),
          " for toggleable options that can be\nindependently checked or unchecked.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DropdownCheckboxDemo"),
          children: [DropdownCheckboxDemo(h)],
        }),
        d.h3("Nested Menu with Radio Selection"),
        h.p,
        h.p.children(
          "Use ",
          h.code("DropdownMenu.Sub"),
          ", ",
          h.code("DropdownMenu.SubTrigger"),
          ", and\n",
          h.code("DropdownMenu.SubContent"),
          " to create nested submenus. For single-selection\nlists like language or timezone, use ",
          h.code("DropdownMenu.RadioGroup"),
          " and\n",
          h.code("DropdownMenu.RadioItem"),
          ".",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DropdownNestedDemo"),
          children: [DropdownNestedDemo(h)],
        }),
        d.h3("Custom Trigger with Avatar"),
        h.p,
        h.p.children(
          "Use the ",
          h.code("render"),
          " prop to customize the trigger element while passing children\nto render inside it. This is useful when you need a non-button trigger (like\nan avatar) wrapped in an accessible button element.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DropdownAvatarTriggerDemo"),
          children: [DropdownAvatarTriggerDemo(h)],
        }),
        d.h3("Navigation Links"),
        h.p,
        h.p.children(
          "Use ",
          h.code("DropdownMenu.LinkItem"),
          " for menu items that navigate to a URL.\nThis renders a semantic ",
          h.code("<a>"),
          " element with full control over link attributes like ",
          h.code("target"),
          " and ",
          h.code("rel"),
          ".",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DropdownLinkItemDemo"),
          children: [DropdownLinkItemDemo(h)],
        }),
        d.h3("Long List"),
        h.p,
        h.p.children(
          "When a dropdown contains many items, the content automatically limits its height\nto the available viewport space and becomes scrollable.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DropdownLongListDemo"),
          children: [DropdownLongListDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("DropdownMenu"),
        h.p.children("Root component that manages the dropdown state."),
        PropsTable(h, {
          component: "DropdownMenu",
          effect: effectProps("DropdownMenu"),
        }),
        d.h3("DropdownMenu.Trigger"),
        h.p.children("Button that opens the dropdown when clicked."),
        PropsTable(h, {
          component: "DropdownMenu.Trigger",
          effect: effectProps("DropdownMenu.Trigger"),
        }),
        d.h3("DropdownMenu.Content"),
        h.p,
        h.p.children(
          "The menu popup. Combines ",
          h.code("Portal"),
          ", ",
          h.code("Positioner"),
          " and ",
          h.code("Popup"),
          ": positioning\nprops such as ",
          h.code("side"),
          ", ",
          h.code("align"),
          ", ",
          h.code("sideOffset"),
          " and ",
          h.code("alignOffset"),
          " go to the\nPositioner, and ",
          h.code("className"),
          " goes to the Popup. The menu aligns with the\ntrigger’s end edge by default; pass ",
          h.code('align="start"'),
          " or ",
          h.code('align="center"'),
          " to\noverride.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.Content",
          effect: effectProps("DropdownMenu.Content"),
        }),
        d.h3("DropdownMenu.Portal, Positioner and Popup"),
        h.p,
        h.p.children(
          "The parts ",
          h.code("Content"),
          " is built from. Compose them directly when you need to\nstyle or configure the Positioner and Popup separately. ",
          h.code("Portal"),
          " respects\n",
          h.code("KumoPortalProvider"),
          ", and ",
          h.code("Popup"),
          " carries the menu surface styles and\nopen/close animation.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `<DropdownMenu.Portal>
  <DropdownMenu.Positioner side="top" align="end">
    <DropdownMenu.Popup className="min-w-56">
      <DropdownMenu.Item>Edit</DropdownMenu.Item>
    </DropdownMenu.Popup>
  </DropdownMenu.Positioner>
</DropdownMenu.Portal>`,
          ),
        ),
        h.p,
        h.p.children(
          "Both accept the same props as Base UI’s ",
          h.code("Menu.Positioner"),
          " and ",
          h.code("Menu.Popup"),
          ".\nSee the ",
          h.a
            .attr("href", "https://base-ui.com/react/components/menu")
            .children("Base UI Menu docs"),
          " for\nthe full list.",
        ),
        h.p,
        d.h3("DropdownMenu.Item"),
        h.p.children("Individual menu item for actions."),
        PropsTable(h, {
          component: "DropdownMenu.Item",
          effect: effectProps("DropdownMenu.Item"),
        }),
        d.h3("DropdownMenu.LinkItem"),
        h.p,
        h.p.children(
          "A menu item that navigates to a URL. Renders a semantic ",
          h.code("<a>"),
          " element. Use this instead of ",
          h.code("Item"),
          " for navigation links.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.LinkItem",
          effect: effectProps("DropdownMenu.LinkItem"),
        }),
        d.h3("DropdownMenu.CheckboxItem"),
        h.p,
        h.p.children(
          "A menu item that can be toggled on or off. Use for independent boolean\noptions.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.CheckboxItem",
          effect: effectProps("DropdownMenu.CheckboxItem"),
        }),
        d.h3("DropdownMenu.Sub"),
        h.p,
        h.p.children(
          "Root component for a nested submenu. Wrap SubTrigger and SubContent inside\nthis.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.Sub",
          effect: effectProps("DropdownMenu.Sub"),
        }),
        d.h3("DropdownMenu.SubTrigger"),
        h.p,
        h.p.children(
          "Menu item that opens a nested submenu when hovered or clicked. Displays a\ncaret icon automatically and stays highlighted while its submenu is open.\nLike ",
          h.code("Item"),
          ", its ",
          h.code("icon"),
          " prop accepts a Phosphor icon component or a rendered\nelement.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.SubTrigger",
          effect: effectProps("DropdownMenu.SubTrigger"),
        }),
        d.h3("DropdownMenu.SubContent"),
        h.p,
        h.p.children(
          "Container for submenu items. Positioned relative to the SubTrigger. When the\nsubmenu sits beside its trigger, it cancels the popup padding so the first\nitem lines up with the trigger and overlaps the parent menu slightly. If\nthere isn’t room and it moves above or below the trigger, it uses the same\nspacing as a top-level menu. Pass ",
          h.code("sideOffset"),
          " or ",
          h.code("alignOffset"),
          " (a number or\na function of the resolved ",
          h.code("side"),
          ") to override.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.SubContent",
          effect: effectProps("DropdownMenu.SubContent"),
        }),
        d.h3("DropdownMenu.Separator"),
        h.p.children("A visual divider between menu items."),
        PropsTable(h, {
          component: "DropdownMenu.Separator",
          effect: effectProps("DropdownMenu.Separator"),
        }),
        d.h3("DropdownMenu.RadioGroup"),
        h.p,
        h.p.children(
          "Groups radio items for single-selection behavior. Only one item can be\nselected at a time.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.RadioGroup",
          effect: effectProps("DropdownMenu.RadioGroup"),
        }),
        d.h3("DropdownMenu.RadioItem"),
        h.p,
        h.p.children(
          "A menu item that works like a radio button. Must be used inside a RadioGroup.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.RadioItem",
          effect: effectProps("DropdownMenu.RadioItem"),
        }),
        d.h3("DropdownMenu.RadioItemIndicator"),
        h.p,
        h.p.children(
          "Shows the selected state for a RadioItem. Displays a checkmark by default.",
        ),
        h.p,
        PropsTable(h, {
          component: "DropdownMenu.RadioItemIndicator",
          effect: effectProps("DropdownMenu.RadioItemIndicator"),
        }),
      ]),
    ];
  },
});
