// Port of kumo-docs-astro/src/pages/components/toast.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ToastActionsDemo,
  ToastBasicDemo,
  ToastCustomContentDemo,
  ToastDeduplicatedDemo,
  ToastDescriptionOnlyDemo,
  ToastErrorDemo,
  ToastFunctionalUpdateDemo,
  ToastInfoDemo,
  ToastMultipleDemo,
  ToastPromiseDemo,
  ToastSuccessDemo,
  ToastTitleOnlyDemo,
  ToastWarningDemo,
} from "../../demos/ToastDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "toast",
  title: "Toast",
  description:
    "A notification system for displaying brief, non-intrusive messages to users.",
  sourceFile: "components/toast",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("ToastBasicDemo"),
          children: [ToastBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Toasty, useKumoToastManager } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Toasty, useKumoToastManager } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        h.p,
        effectOnly(
          h.p.children(
            "The toast system consists of two parts: the ",
            h.code("Toasty"),
            " provider view and the ",
            h.code("kumoToast"),
            " messages that a component below it sends to the kit’s ",
            h.code("ToastProvider"),
            " to trigger toasts.",
          ),
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Button, kumoToast, Toasty } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";

const Message = UiSchema.TaggedEnum({ ClickedSave: {} });

const ToastTrigger = Html.component({
  name: "ToastTrigger",
  model: Schema.Null,
  message: Message,
}).make({
  init: () => null,
  update: {
    ClickedSave: ($) =>
      $.send(
        ToastProvider,
        kumoToast.add({
          title: "Success!",
          description: "Your changes have been saved.",
        }),
      ),
  },
  view: (h) =>
    Button(h, { onClick: Message.ClickedSave(), children: "Save changes" }),
});

export const App = <M>(h: Html.H<M>) =>
  Toasty(h, {
    children: [
      ToastTrigger(h, {}),
      // Rest of your app
    ],
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Setup"),
        h.p,
        h.p.children(
          "Wrap your application (or a section of it) with the ",
          h.code("Toasty"),
          " provider. This sets up the toast context and renders the toast viewport.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// In your app root or layout
import { Toasty } from "@kumo-effect/kumo";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export const Layout = <M>(h: Html.H<M>, children: View.Children<M>) =>
  Toasty(h, { children });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Title and Description"),
        h.p.children("A complete toast with both title and description."),
        ComponentExample(h, {
          code: effectDemoCode("ToastBasicDemo"),
          key: "ToastBasicDemo-2",
          children: [ToastBasicDemo(h)],
        }),
        d.h3("Title Only"),
        h.p.children("A simple toast with just a title for brief messages."),
        ComponentExample(h, {
          code: effectDemoCode("ToastTitleOnlyDemo"),
          children: [ToastTitleOnlyDemo(h)],
        }),
        d.h3("Description Only"),
        h.p.children(
          "A toast with only a description for more detailed messages.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToastDescriptionOnlyDemo"),
          children: [ToastDescriptionOnlyDemo(h)],
        }),
        d.h3("Success Variant"),
        h.p.children(
          "Use the success variant for confirmations and positive outcomes.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToastSuccessDemo"),
          children: [ToastSuccessDemo(h)],
        }),
        d.h3("Multiple Toasts"),
        h.p,
        h.p.children(
          "Multiple toasts stack and animate smoothly. Hover over the stack to expand\nthem.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("ToastMultipleDemo"),
          children: [ToastMultipleDemo(h)],
        }),
        d.h3("Deduplicated Toast"),
        h.p,
        h.p.children(
          "Give repeated notifications a stable ",
          h.code.children("id"),
          " to keep one toast on\nscreen. Click quickly: each trigger bumps the current toast instead of\nstacking another copy.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("ToastDeduplicatedDemo"),
          children: [ToastDeduplicatedDemo(h)],
        }),
        d.h3("Functional Updates"),
        h.p,
        effectOnly(
          h.p.children(
            "Update a toast in place with ",
            h.code("kumoToast.update(id, options)"),
            ". This example changes the\ndeployment toast to success after it is created. Updating from the toast’s\ncurrent state isn’t ported: the kit’s toast data holds strings only.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("ToastFunctionalUpdateDemo"),
          children: [ToastFunctionalUpdateDemo(h)],
        }),
        d.h3("Error Variant"),
        h.p.children(
          "Use the error variant for critical issues that need attention.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToastErrorDemo"),
          children: [ToastErrorDemo(h)],
        }),
        d.h3("Warning Variant"),
        h.p.children("Use the warning variant for cautionary messages."),
        ComponentExample(h, {
          code: effectDemoCode("ToastWarningDemo"),
          children: [ToastWarningDemo(h)],
        }),
        d.h3("Info Variant"),
        h.p.children(
          "Use the info variant for neutral informational messages.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToastInfoDemo"),
          children: [ToastInfoDemo(h)],
        }),
        d.h3("Custom Content"),
        effectOnly(
          h.p.children(
            "Custom toast content isn’t ported: the kit’s toast data holds strings only, so there’s no ",
            h.code("content"),
            " option.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("ToastCustomContentDemo"),
          children: [ToastCustomContentDemo(h)],
        }),
        d.h3("Action Buttons"),
        h.p,
        effectOnly(
          h.p.children(
            "Action buttons aren’t ported: the kit’s toast data holds strings only, so there’s\nno ",
            h.code("actions"),
            " option. These buttons add the same toasts without their actions.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("ToastActionsDemo"),
          children: [ToastActionsDemo(h)],
        }),
        d.h3("Promise"),
        h.p,
        effectOnly(
          h.p.children(
            "There’s no promise method. Add a loading toast with an ",
            h.code("id"),
            ", run the work as a\n",
            h.code("Command"),
            ", and update the toast with its success or error result.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("ToastPromiseDemo"),
          children: [ToastPromiseDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Toasty"),
        h.p.children(
          "The provider component that wraps your app and manages the toast system.",
        ),
        PropsTable(h, { component: "Toasty", effect: effectProps("Toasty") }),
        d.h3("useKumoToastManager()"),
        effectOnly(
          h.p.children(
            "Not ported as a hook. In ",
            h.code("update"),
            ", send ",
            h.code("kumoToast"),
            "’s messages to the kit’s ",
            h.code("ToastProvider"),
            ".",
          ),
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { kumoToast } from "@kumo-effect/kumo";
import { ToastProvider } from "effect/ui/kit";

// Add a toast
$.send(ToastProvider, kumoToast.add(options));

// Update a toast by its id
$.send(ToastProvider, kumoToast.update(toastId, options));

// Close a toast
$.send(ToastProvider, kumoToast.close(toastId));`,
            ),
          ),
        ),
        d.h3("Toast Options"),
        effectOnly(
          h.p.children(
            "Options passed to ",
            h.code("kumoToast.add()"),
            " and ",
            h.code("kumoToast.update()"),
            ".",
          ),
        ),
        effectOnly(
          h.div.attrs({ class: "overflow-x-auto" }).children(
            h.table.attrs({ class: "w-full text-left text-sm" }).children(
              h.thead.children(
                h.tr
                  .attrs({ class: "border-b border-kumo-hairline" })
                  .children(
                    ...["Prop", "Type", "Default"].map((label) =>
                      h.th
                        .attrs({ class: "py-3 pr-4 font-semibold" })
                        .children(label),
                    ),
                    h.th
                      .attrs({ class: "py-3 font-semibold" })
                      .children("Description"),
                  ),
              ),
              h.tbody.attrs({ class: "text-kumo-subtle" }).children(
                ...[
                  [
                    "id",
                    "string",
                    "—",
                    "Picked for you when left out; pass one to update or close the toast later. Adding a toast with the same id bumps it instead of stacking a copy.",
                  ],
                  [
                    "title",
                    "string",
                    "—",
                    "The toast title displayed prominently.",
                  ],
                  [
                    "description",
                    "string",
                    "—",
                    "Secondary text displayed below the title.",
                  ],
                  [
                    "variant",
                    '"default" | "success" | "error" | "warning" | "info"',
                    '"default"',
                    "Visual style of the toast.",
                  ],
                  [
                    "timeout",
                    "number",
                    "5000",
                    "Time in milliseconds before the toast auto-dismisses. 0 keeps it.",
                  ],
                  [
                    "priority",
                    '"low" | "high"',
                    '"low"',
                    '"high" announces the toast at once, in an assertive live region. "low" waits for the screen reader to be idle.',
                  ],
                ].map(([prop, type, defaultValue, description]) =>
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline" })
                    .children(
                      h.td
                        .attrs({
                          class: "py-3 pr-4 font-mono text-kumo-default",
                        })
                        .children(prop),
                      h.td
                        .attrs({ class: "py-3 pr-4 font-mono" })
                        .children(type),
                      h.td
                        .attrs({ class: "py-3 pr-4 font-mono" })
                        .children(defaultValue),
                      h.td.attrs({ class: "py-3" }).children(description),
                    ),
                ),
              ),
            ),
          ),
        ),
      ]),
    ];
  },
});
