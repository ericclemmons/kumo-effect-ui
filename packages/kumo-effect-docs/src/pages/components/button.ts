// Port of kumo-docs-astro/src/pages/components/button.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ButtonBasicDemo,
  ButtonDestructiveDemo,
  ButtonDisabledDemo,
  ButtonDisabledLinkDemo,
  ButtonGhostDemo,
  ButtonIconOnlyDemo,
  ButtonLinkAsButtonDemo,
  ButtonLinkTooltipDemo,
  ButtonLoadingDemo,
  ButtonOutlineDemo,
  ButtonPrimaryDemo,
  ButtonSecondaryDemo,
  ButtonSecondaryDestructiveDemo,
  ButtonSizesDemo,
  ButtonTitleDemo,
  ButtonWithIconDemo,
} from "../../demos/ButtonDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "button",
  title: "Button",
  description: "Displays a button or a component that looks like a button.",
  sourceFile: "components/button",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("ButtonBasicDemo"),
          vrSection: "basic",
          vrTitle: "Basic",
          children: [ButtonBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: highlight("tsx", `import { Button } from "@cloudflare/kumo";`),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: highlight(
            "tsx",
            `import { Button } from "@cloudflare/kumo/components/button";`,
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Button } from "@cloudflare/kumo";

export default function Example() {
  return <Button variant="secondary">Click me</Button>;
}`,
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Variants"),
        d.h4("Primary"),
        ComponentExample(h, {
          code: demoCode("ButtonPrimaryDemo"),
          vrSection: "variant-primary",
          vrTitle: "Variant: Primary",
          children: [ButtonPrimaryDemo(h)],
        }),
        d.h4("Secondary"),
        ComponentExample(h, {
          code: demoCode("ButtonSecondaryDemo"),
          vrSection: "variant-secondary",
          vrTitle: "Variant: Secondary",
          children: [ButtonSecondaryDemo(h)],
        }),
        d.h4("Ghost"),
        ComponentExample(h, {
          code: demoCode("ButtonGhostDemo"),
          vrSection: "variant-ghost",
          vrTitle: "Variant: Ghost",
          children: [ButtonGhostDemo(h)],
        }),
        d.h4("Destructive"),
        ComponentExample(h, {
          code: demoCode("ButtonDestructiveDemo"),
          vrSection: "variant-destructive",
          vrTitle: "Variant: Destructive",
          children: [ButtonDestructiveDemo(h)],
        }),
        d.h4("Outline"),
        ComponentExample(h, {
          code: demoCode("ButtonOutlineDemo"),
          vrSection: "variant-outline",
          vrTitle: "Variant: Outline",
          children: [ButtonOutlineDemo(h)],
        }),
        d.h4("Secondary Destructive"),
        ComponentExample(h, {
          code: demoCode("ButtonSecondaryDestructiveDemo"),
          vrSection: "variant-secondary-destructive",
          vrTitle: "Variant: Secondary Destructive",
          children: [ButtonSecondaryDestructiveDemo(h)],
        }),

        d.h3("Sizes"),
        ComponentExample(h, {
          code: demoCode("ButtonSizesDemo"),
          vrSection: "sizes",
          vrTitle: "Sizes",
          children: [ButtonSizesDemo(h)],
        }),

        d.h3("With Icon"),
        ComponentExample(h, {
          code: demoCode("ButtonWithIconDemo"),
          vrSection: "with-icon",
          vrTitle: "With Icon",
          children: [ButtonWithIconDemo(h)],
        }),

        d.h3("Icon Only"),
        ...d.jsxP(
          'For icon-only buttons, use `shape="square"` or `shape="circle"` with the\n`icon` prop.\n**Always include `aria-label`**\nfor accessibility — without visible text, screen readers need the label to\nconvey the button’s purpose.',
        ),
        ComponentExample(h, {
          code: demoCode("ButtonIconOnlyDemo"),
          vrSection: "icon-only",
          vrTitle: "Icon Only",
          children: [ButtonIconOnlyDemo(h)],
        }),

        d.h3("Loading State"),
        ComponentExample(h, {
          code: demoCode("ButtonLoadingDemo"),
          vrSection: "loading",
          vrTitle: "Loading State",
          children: [ButtonLoadingDemo(h)],
        }),

        d.h3("Disabled State"),
        ComponentExample(h, {
          code: demoCode("ButtonDisabledDemo"),
          vrSection: "disabled",
          vrTitle: "Disabled State",
          children: [ButtonDisabledDemo(h)],
        }),

        d.h3("Title"),
        ...d.jsxP(
          "Use the `title` prop to wrap the button in a tooltip. This is useful for\nicon-only buttons, disabled buttons, or whenever additional context helps\nthe user understand the action. The tooltip opens on hover and keyboard\nfocus. On an icon-only button without `aria-label`, the title is also the\nbutton’s name.",
        ),
        ...d.jsxP(
          "A disabled or loading button with a `title` stays in the tab order with\n`aria-disabled` instead of native `disabled`, and ignores clicks and key\npresses, so keyboard users can reach the tooltip. Screen readers read the\ntitle as the button’s description, unless it repeats the button’s name. Give an icon-only button an\n`aria-label` too, or the reason it’s unavailable becomes its name.",
        ),
        ComponentExample(h, {
          code: demoCode("ButtonTitleDemo"),
          vrSection: "title",
          vrTitle: "Title",
          children: [ButtonTitleDemo(h)],
        }),

        d.h3("Link as Button"),
        ...d.jsxP(
          "Use `LinkButton` when the interaction should navigate somewhere but still look\nlike a button. Use `Button` for in-place actions like submitting, opening, or\ntoggling UI.",
        ),
        ComponentExample(h, {
          code: demoCode("ButtonLinkAsButtonDemo"),
          vrSection: "link-as-button",
          vrTitle: "Link as Button",
          children: [ButtonLinkAsButtonDemo(h)],
        }),

        d.h3("Link with Tooltip"),
        ...d.jsxP(
          "Pass `title` to a `LinkButton` to wrap it in a tooltip, just like `Button`.\nThis surfaces extra context on hover and focus.",
        ),
        ComponentExample(h, {
          code: demoCode("ButtonLinkTooltipDemo"),
          vrSection: "link-tooltip",
          vrTitle: "Link with Tooltip",
          children: [ButtonLinkTooltipDemo(h)],
        }),

        d.h3("Disabled Link"),
        ...d.jsxP(
          "Set `disabled` on a `LinkButton` to render a non-interactive button styled like\nthe link. Pass `title` to explain why it’s unavailable via a tooltip.",
        ),
        ComponentExample(h, {
          code: demoCode("ButtonDisabledLinkDemo"),
          vrSection: "disabled-link",
          vrTitle: "Disabled Link",
          children: [ButtonDisabledLinkDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Button" }),
      ]),
    ];
  },
});
