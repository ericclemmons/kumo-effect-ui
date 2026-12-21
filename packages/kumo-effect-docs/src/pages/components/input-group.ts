// Port of kumo-docs-astro/src/pages/components/input-group.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import { Icon } from "@kumo-effect/kumo";
import { LinkSimpleIcon } from "@kumo-effect/kumo/icons/LinkSimple";
import {
  InputGroupButtonsDemo,
  InputGroupDemo,
  InputGroupIconsDemo,
  InputGroupKbdDemo,
  InputGroupLoadingDemo,
  InputGroupSizesDemo,
  InputGroupStatesDemo,
  InputGroupSuffixDemo,
  InputGroupTextDemo,
  InputGroupTooltipButtonDemo,
} from "../../demos/InputGroupDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "input-group",
  title: "InputGroup",
  description:
    "Compose inputs with addons, icons, buttons, and text for rich form fields.",
  sourceFile: "components/input-group",
  content: (d) => {
    const { h } = d;
    const codeH3 = (text: string) => {
      d.h3(text);
      const id = text.toLowerCase().replace(/[^a-z0-9-]/g, "");
      return h.h3
        .id(id)
        .class("group relative scroll-mt-24 mb-4 text-xl font-semibold")
        .children(
          h.a
            .attrs({ href: `#${id}`, "aria-label": `Link to section: ${text}` })
            .class("no-underline hover:underline")
            .children(
              h.span
                .class(
                  "absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100",
                )
                .attr("aria-hidden", "true")
                .children(
                  Icon(h, LinkSimpleIcon, {
                    className: "size-4 text-kumo-subtle",
                  }),
                ),
              h.code(text),
            ),
        );
    };
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("InputGroupDemo"),
          children: [InputGroupDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { InputGroup } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { InputGroup } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.h3("With Built-in Field (Recommended)"),
        ...d.jsxP(
          "Pass the `label` prop to InputGroup to enable the built-in Field wrapper with\nlabel, description, and error support.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Icon, InputGroup } from "@kumo-effect/kumo";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  InputGroup(h, {
    label: "Search",
    description: "Find pages, components, and more",
    children: [
      InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
      InputGroup.Input(h, { placeholder: "Search..." }),
    ],
  });`,
            ),
          ),
        ),
        d.h3("Bare InputGroup (Custom Layouts)"),
        ...d.jsxP(
          "For custom form layouts, use InputGroup without `label`. Must provide\n`aria-label` on `InputGroup.Input` for accessibility.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Icon, InputGroup } from "@kumo-effect/kumo";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  InputGroup(h, {
    children: [
      InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
      InputGroup.Input(h, { placeholder: "Search...", "aria-label": "Search" }),
    ],
  });`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),

        d.h3("Icon"),
        ...d.jsxP(
          "Use Addon to place an icon at the start of the input as a visual identifier.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupIconsDemo"),
          children: [InputGroupIconsDemo(h)],
        }),

        d.h3("Text"),
        d.p(
          "Use Addon to place text prefixes or suffixes alongside the input.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupTextDemo"),
          children: [InputGroupTextDemo(h)],
        }),

        d.h3("Button"),
        ...d.jsxP(
          "Place `InputGroup.Button` inside an Addon for actions that operate directly on\nthe input value, such as reveal/hide or clear.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupButtonsDemo"),
          children: [InputGroupButtonsDemo(h)],
        }),

        d.h3("Button with Tooltip"),
        ...d.jsxP(
          "Pass a `tooltip` prop to `InputGroup.Button` to show a tooltip on hover. When\nno explicit `aria-label` is provided, the button derives it from a string\ntooltip value.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupTooltipButtonDemo"),
          children: [InputGroupTooltipButtonDemo(h)],
        }),

        d.h3("Kbd"),
        d.p("Place a keyboard shortcut hint inside an end Addon."),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupKbdDemo"),
          children: [InputGroupKbdDemo(h)],
        }),

        d.h3("Loading"),
        ...d.jsxP(
          "Place a Loader inside an end Addon as a status indicator while validating the\ninput value.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupLoadingDemo"),
          children: [InputGroupLoadingDemo(h)],
        }),

        d.h3("Inline Suffix"),
        ...d.jsxP(
          "Suffix renders text that flows seamlessly next to the typed value — useful for\ndomain inputs like `.workers.dev`. Pair with a status icon Addon to show\nvalidation state.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupSuffixDemo"),
          children: [InputGroupSuffixDemo(h)],
        }),

        d.h3("Sizes"),
        ...d.jsxP(
          "Four sizes: `xs`, `sm`, `base` (default), and `lg`. The size applies to the\nentire group.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupSizesDemo"),
          children: [InputGroupSizesDemo(h)],
        }),

        d.h3("States"),
        ...d.jsxP(
          "Various input states including error, disabled, and with description. Pass `label`, `error`, and `description` props directly to `InputGroup`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("InputGroupStatesDemo"),
          children: [InputGroupStatesDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),

        codeH3("InputGroup"),
        ...d.effectJsxP(
          "The root container. It draws its parts again with the group's size, disabled\nstate and input id (there's no React context). Accepts Field props (`label`,\n`description`, `error`) and wraps content in a Field when label is provided.",
        ),
        PropsTable(h, {
          component: "InputGroup",
          effect: effectProps("InputGroup"),
        }),

        codeH3("InputGroup.Input"),
        ...d.effectJsxP(
          "The text input element. Takes `size`, `disabled`, and `error` from the\nparent InputGroup. Accepts Input's attributes and events except Field-related\nprops, which the parent handles.",
        ),
        PropsTable(h, {
          component: "InputGroup.Input",
          effect: effectProps("InputGroup.Input"),
        }),

        codeH3("InputGroup.Addon"),
        ...d.jsxP(
          "Container for icons, text, or compact buttons positioned at the start or end\nof the input.",
        ),
        PropsTable(h, {
          component: "InputGroup.Addon",
          effect: effectProps("InputGroup.Addon"),
        }),

        codeH3("InputGroup.Button"),
        ...d.jsxP(
          "Button for secondary actions like toggle, copy, or help. Renders inside an\nAddon. Pass a `tooltip` prop to show a tooltip on hover.",
        ),
        PropsTable(h, {
          component: "InputGroup.Button",
          effect: effectProps("InputGroup.Button"),
        }),

        codeH3("InputGroup.Suffix"),
        ...d.jsxP(
          "Inline text that flows seamlessly next to the typed value (e.g.,\n`.workers.dev`). The input width adjusts automatically as the user types.",
        ),
        PropsTable(h, {
          component: "InputGroup.Suffix",
          effect: effectProps("InputGroup.Suffix"),
        }),

        d.h3("Validation Error Types"),
        ...d.effectJsxP(
          "When using `error` as an object, the `match` property takes HTML5 ValidityState keys. Only `true` shows the error today; the keys are accepted but don't yet show after native validation:",
        ),
        effectOnly(
          h.div
            .class("overflow-hidden rounded-lg border border-kumo-hairline")
            .children(
              h.table.class("w-full text-sm").children(
                h.thead
                  .class("bg-kumo-elevated")
                  .children(
                    h.tr.children(
                      h.th
                        .class("px-4 py-3 text-left font-medium")
                        .children("Match"),
                      h.th
                        .class("px-4 py-3 text-left font-medium")
                        .children("Description"),
                    ),
                  ),
                h.tbody.class("divide-y divide-kumo-hairline").children(
                  ...[
                    ["valueMissing", "Required field is empty"],
                    [
                      "typeMismatch",
                      "Value doesn’t match type (e.g., invalid email)",
                    ],
                    [
                      "patternMismatch",
                      "Value doesn’t match pattern attribute",
                    ],
                    ["tooShort", "Value shorter than minLength"],
                    ["tooLong", "Value longer than maxLength"],
                    ["rangeUnderflow", "Value less than min"],
                    ["rangeOverflow", "Value greater than max"],
                    ["true", "Always show error (for server-side validation)"],
                  ].map(([match, description]) =>
                    h.tr.children(
                      h.td.class("px-4 py-3 font-mono text-xs").children(match),
                      h.td.class("px-4 py-3 text-xs").children(description),
                    ),
                  ),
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
              ...d.jsxP("InputGroup requires an accessible name via one of:"),
              h.ul
                .class("mt-2 ml-4 list-disc space-y-1")
                .children(
                  h.li.children(
                    d.p(
                      "`label` prop on InputGroup (renders a visible label with built-in\nField support)",
                    ),
                  ),
                  h.li.children(
                    d.p(
                      "`aria-label` on InputGroup.Input for inputs without a visible label",
                    ),
                  ),
                  h.li.children(
                    d.p(
                      "`aria-labelledby` on InputGroup.Input for custom label association",
                    ),
                  ),
                ),
              h.p.class("mt-2"),
              d.effectP(
                "Effect UI doesn't warn about missing accessible names, so check this yourself.",
              ),
              h.p,
            ),
            h.div.children(
              d.h3("Group Role"),
              ...d.effectJsxP(
                'InputGroup renders a plain container without a `role`. To associate the\ninput with its addons for assistive technologies, pass `attrs: { role: "group" }`.',
              ),
            ),
          ),
      ]),
    ];
  },
});
