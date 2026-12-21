// Port of kumo-docs-astro/src/pages/components/popover.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  PopoverBasicDemo,
  PopoverCssVariablesDemo,
  PopoverCustomContentDemo,
  PopoverHeroDemo,
  PopoverLegacyContentDemo,
  PopoverOpenOnHoverDemo,
  PopoverOverflowDemo,
  PopoverPositionDemo,
  PopoverVirtualAnchorDemo,
  PopoverWithCloseDemo,
} from "../../demos/PopoverDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "popover",
  title: "Popover",
  description:
    "An accessible popup anchored to a trigger element, used for displaying rich content like menus, forms, or additional information.",
  sourceFile: "components/popover",
  baseUIComponent: "popover",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("PopoverHeroDemo"),
          children: [PopoverHeroDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Popover } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Popover } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Button, Popover } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, { render: Button(h, { children: "Open" }) }),
      Popover.Portal(h, popover, {
        children: Popover.Positioner(h, popover, {
          children: Popover.Popup(h, popover, {
            children: [
              Popover.Arrow(h, popover),
              Popover.Title(h, popover, { children: "Popover Title" }),
              Popover.Description(h, popover, {
                children: "Popover content goes here.",
              }),
            ],
          }),
        }),
      }),
    ],
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Popover vs Tooltip"),
        h.p,
        h.p.children(
          "While popovers can be triggered on hover (using ",
          h.code("openOnHover"),
          "), they serve a\ndifferent purpose than tooltips. Understanding when to use each is important\nfor accessibility and user experience.",
        ),
        h.p,
        h.div
          .attrs({
            class: "overflow-hidden rounded-lg border border-kumo-hairline",
          })
          .children(
            h.table.attrs({ class: "w-full text-sm" }).children(
              h.thead.attrs({ class: "bg-kumo-elevated" }).children(
                h.tr.children(
                  h.th.attrs({
                    class: "px-4 py-3 text-left font-semibold",
                  }),
                  h.th
                    .attrs({ class: "px-4 py-3 text-left font-semibold" })
                    .children("Tooltip"),
                  h.th
                    .attrs({ class: "px-4 py-3 text-left font-semibold" })
                    .children("Popover"),
                ),
              ),
              h.tbody
                .attrs({ class: "divide-y divide-kumo-hairline" })
                .children(
                  h.tr.children(
                    h.td
                      .attrs({ class: "px-4 py-3 font-medium" })
                      .children("Purpose"),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children(
                        h.p.children(
                          "Short, non-interactive text labels for identification",
                        ),
                      ),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children(
                        h.p.children("Rich, interactive content containers"),
                      ),
                  ),
                  h.tr.children(
                    h.td
                      .attrs({ class: "px-4 py-3 font-medium" })
                      .children("Content"),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children("Plain text only"),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children(
                        h.p.children(
                          "Any content: links, buttons, forms, images",
                        ),
                      ),
                  ),
                  h.tr.children(
                    h.td
                      .attrs({ class: "px-4 py-3 font-medium" })
                      .children("Trigger"),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children("Hover or focus"),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children("Click (default) or hover"),
                  ),
                  h.tr.children(
                    h.td
                      .attrs({ class: "px-4 py-3 font-medium" })
                      .children("ARIA Role"),
                    h.td
                      .attrs({ class: "px-4 py-3" })
                      .children(h.p.children(h.code('role="tooltip"'))),
                    h.td
                      .attrs({ class: "px-4 py-3" })
                      .children(h.p.children(h.code("aria-haspopup"))),
                  ),
                  h.tr.children(
                    h.td
                      .attrs({ class: "px-4 py-3 font-medium" })
                      .children("Keyboard"),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children("Not focusable"),
                    h.td
                      .attrs({ class: "px-4 py-3 text-kumo-subtle" })
                      .children(
                        h.p.children("Focus moves inside, traps when open"),
                      ),
                  ),
                ),
            ),
          ),
        h.p,
        h.p.children(
          h.strong.children("Use a Tooltip"),
          " when you need to label an icon button or\nprovide a brief explanation. ",
          h.strong.children("Use a Popover"),
          " when users need\nto interact with the content inside, such as clicking links, filling out\nforms, or dismissing with a button.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic Popover"),
        ComponentExample(h, {
          code: effectDemoCode("PopoverBasicDemo"),
          children: [PopoverBasicDemo(h)],
        }),
        d.h3("Deprecated Content compatibility"),
        h.p,
        h.p.children(
          h.code("Popover.Content"),
          " is deprecated, but remains available so existing popovers do\nnot break. It combines ",
          h.code("Portal"),
          ", ",
          h.code("Positioner"),
          ", ",
          h.code("Popup"),
          ", and ",
          h.code("Arrow"),
          " into one\ncomponent and fades in smoothly using opacity only, without a scale or\ntransform animation. New popovers should compose the individual parts as\nshown in the basic example.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("PopoverLegacyContentDemo"),
          children: [PopoverLegacyContentDemo(h)],
        }),
        d.h3("Scrollable content"),
        h.p,
        h.p.children(
          "When the arrow and heading should remain fixed, place the overflowing content\nin an inner scroll container. Existing overflow styles on the deprecated\n",
          h.code("Popover.Content"),
          " remain supported by its fade-only transition.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("PopoverOverflowDemo"),
          children: [PopoverOverflowDemo(h)],
        }),
        d.h3("CSS variables"),
        h.p,
        h.p.children(
          "Base UI exposes the space between the trigger and the viewport edge as\n",
          h.code("--available-height"),
          ". This example gives the popup a preferred height of\n320px, then uses the variable as its maximum height so the popup shrinks and\nits inner content scrolls when less space is available.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("PopoverCssVariablesDemo"),
          children: [PopoverCssVariablesDemo(h)],
        }),
        d.h3("With Close Button"),
        ComponentExample(h, {
          code: effectDemoCode("PopoverWithCloseDemo"),
          children: [PopoverWithCloseDemo(h)],
        }),
        d.h3("Positioning"),
        h.p,
        effectOnly(
          h.p.children(
            "Use the ",
            h.code("side"),
            " prop on ",
            h.code("Popover.Root"),
            " to control where the popover\nappears relative to the trigger.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("PopoverPositionDemo"),
          children: [PopoverPositionDemo(h)],
        }),
        d.h3("Custom Content"),
        h.p,
        h.p.children(
          "Popovers can contain any content, including custom layouts with avatars,\nbuttons, and more.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("PopoverCustomContentDemo"),
          children: [PopoverCustomContentDemo(h)],
        }),
        d.h3("Open on Hover"),
        h.p,
        h.p.children(
          "Use ",
          h.code("openOnHover"),
          " on the trigger to open the popover when the user hovers over\nit. You can also specify a ",
          h.code("delay"),
          " in milliseconds before the popover appears.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("PopoverOpenOnHoverDemo"),
          children: [PopoverOpenOnHoverDemo(h)],
        }),
        d.h3("Virtual Anchor"),
        h.p,
        effectOnly(
          h.p.children(
            "Use the ",
            h.code("anchor"),
            " prop on ",
            h.code("Popover.Root"),
            " to position the popover against\nan element other than the trigger (pass its ",
            h.code("id"),
            "), or against a virtual point (a rectangle\n",
            h.code("{ x, y, width, height }"),
            " in viewport pixels, such as a ",
            h.code("getBoundingClientRect()"),
            " kept in your model). This is useful when the trigger and\nthe desired anchor are in different views.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("PopoverVirtualAnchorDemo"),
          children: [PopoverVirtualAnchorDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Popover.Root"),
        effectOnly(
          h.p.children(
            "The root view that manages the popover’s open state and its placement (",
            h.code("side"),
            ", ",
            h.code("align"),
            ", offsets, ",
            h.code("anchor"),
            "). ",
            h.code("children"),
            " is a function of the popover’s parts.",
          ),
        ),
        PropsTable(h, { component: "Popover", effect: effectProps("Popover") }),
        d.h3("Popover.Trigger"),
        h.p,
        h.p.children(
          "A button that opens the popover when clicked. Use ",
          h.code("render"),
          " to render your own\nelement.",
        ),
        h.p,
        PropsTable(h, {
          component: "Popover.Trigger",
          effect: effectProps("Popover.Trigger"),
        }),
        d.h3("Popover.Portal"),
        h.p,
        effectOnly(
          h.p.children(
            "Draws the popover in the top layer, in place, while it’s open. ",
            h.code("KumoPortalProvider"),
            " and the ",
            h.code("container"),
            " prop\naren’t ported.",
          ),
        ),
        h.p,
        PropsTable(h, {
          component: "Popover.Portal",
          effect: effectProps("Popover.Portal"),
        }),
        d.h3("Popover.Backdrop"),
        h.p.children("An optional backdrop rendered behind the popover."),
        PropsTable(h, {
          component: "Popover.Backdrop",
          effect: effectProps("Popover.Backdrop"),
        }),
        d.h3("Popover.Positioner"),
        h.p,
        effectOnly(
          h.p.children(
            "Positions the popup relative to its trigger or an ",
            h.code("anchor"),
            ". Pass ",
            h.code("side"),
            ",\n",
            h.code("align"),
            ", and their offset props to ",
            h.code("Popover.Root"),
            ", which owns placement.",
          ),
        ),
        h.p,
        PropsTable(h, {
          component: "Popover.Positioner",
          effect: effectProps("Popover.Positioner"),
        }),
        d.h3("Popover.Popup"),
        h.p,
        h.p.children(
          "The styled popup container. Place ",
          h.code("Popover.Arrow"),
          " and the popover content\ndirectly inside it.",
        ),
        h.p,
        PropsTable(h, {
          component: "Popover.Popup",
          effect: effectProps("Popover.Popup"),
        }),
        d.h3("Popover.Arrow"),
        h.p.children(
          "An optional arrow that points toward the popover’s anchor.",
        ),
        PropsTable(h, {
          component: "Popover.Arrow",
          effect: effectProps("Popover.Arrow"),
        }),
        d.h3("Popover.Viewport"),
        h.p,
        h.p.children(
          "A viewport for animating content changes when one popup is shared by multiple\ntriggers. It is not required for ordinary popovers or scrolling content.",
        ),
        h.p,
        PropsTable(h, {
          component: "Popover.Viewport",
          effect: effectProps("Popover.Viewport"),
        }),
        d.h3("Popover.Content"),
        h.p,
        h.p.children(
          "A deprecated compatibility wrapper that combines ",
          h.code("Portal"),
          ", ",
          h.code("Positioner"),
          ",\n",
          h.code("Popup"),
          ", and ",
          h.code("Arrow"),
          ". Existing usages remain supported, but new code should\ncompose the individual parts shown above.",
        ),
        h.p,
        PropsTable(h, {
          component: "Popover.Content",
          effect: effectProps("Popover.Content"),
        }),
        d.h3("Popover.Title"),
        h.p.children("A heading that labels the popover for accessibility."),
        PropsTable(h, {
          component: "Popover.Title",
          effect: effectProps("Popover.Title"),
        }),
        d.h3("Popover.Description"),
        h.p.children(
          "A paragraph providing additional context about the popover content.",
        ),
        PropsTable(h, {
          component: "Popover.Description",
          effect: effectProps("Popover.Description"),
        }),
        d.h3("Popover.Close"),
        h.p,
        h.p.children(
          "A button that closes the popover when clicked. Use ",
          h.code("render"),
          " to render your own\nelement.",
        ),
        h.p,
        PropsTable(h, {
          component: "Popover.Close",
          effect: effectProps("Popover.Close"),
        }),
      ]),
    ];
  },
});
