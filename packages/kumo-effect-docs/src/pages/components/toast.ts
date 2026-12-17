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
import { demoCode, highlight } from "../../lib/highlight.ts";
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
          code: demoCode("ToastBasicDemo"),
          children: [ToastBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          highlight(
            "tsx",
            `import { Toasty, useKumoToastManager } from "@cloudflare/kumo";`,
          ),
        ),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { Toasty, useKumoToastManager } from "@cloudflare/kumo/components/toast";`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        h.p,
        h.p.children(
          "The toast system consists of two parts: the ",
          h.code("Toasty"),
          " provider component and the ",
          h.code("useKumoToastManager()"),
          " hook for triggering toasts.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { Toasty, useKumoToastManager, Button } from "@cloudflare/kumo";

function ToastTrigger() {
  const toastManager = useKumoToastManager();

  return (
    <Button
      onClick={() =>
        toastManager.add({
          title: "Success!",
          description: "Your changes have been saved.",
        })
      }
    >
      Save changes
    </Button>
  );
}

export default function App() {
  return (
    <Toasty>
      <ToastTrigger />
      {/* Rest of your app */}
    </Toasty>
  );
}`,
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
          highlight(
            "tsx",
            `// In your app root or layout
import { Toasty } from "@cloudflare/kumo";

export function Layout({ children }) {
  return <Toasty>{children}</Toasty>;
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Title and Description"),
        h.p.children("A complete toast with both title and description."),
        ComponentExample(h, {
          code: demoCode("ToastBasicDemo"),
          key: "ToastBasicDemo-2",
          children: [ToastBasicDemo(h)],
        }),
        d.h3("Title Only"),
        h.p.children("A simple toast with just a title for brief messages."),
        ComponentExample(h, {
          code: demoCode("ToastTitleOnlyDemo"),
          children: [ToastTitleOnlyDemo(h)],
        }),
        d.h3("Description Only"),
        h.p.children(
          "A toast with only a description for more detailed messages.",
        ),
        ComponentExample(h, {
          code: demoCode("ToastDescriptionOnlyDemo"),
          children: [ToastDescriptionOnlyDemo(h)],
        }),
        d.h3("Success Variant"),
        h.p.children(
          "Use the success variant for confirmations and positive outcomes.",
        ),
        ComponentExample(h, {
          code: demoCode("ToastSuccessDemo"),
          children: [ToastSuccessDemo(h)],
        }),
        d.h3("Multiple Toasts"),
        h.p,
        h.p.children(
          "Multiple toasts stack and animate smoothly. Hover over the stack to expand\nthem.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("ToastMultipleDemo"),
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
          code: demoCode("ToastDeduplicatedDemo"),
          children: [ToastDeduplicatedDemo(h)],
        }),
        d.h3("Functional Updates"),
        h.p,
        h.p.children(
          "Update a toast in place from its current state. This example changes the\ndeployment toast to success after it is created.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("ToastFunctionalUpdateDemo"),
          children: [ToastFunctionalUpdateDemo(h)],
        }),
        d.h3("Error Variant"),
        h.p.children(
          "Use the error variant for critical issues that need attention.",
        ),
        ComponentExample(h, {
          code: demoCode("ToastErrorDemo"),
          children: [ToastErrorDemo(h)],
        }),
        d.h3("Warning Variant"),
        h.p.children("Use the warning variant for cautionary messages."),
        ComponentExample(h, {
          code: demoCode("ToastWarningDemo"),
          children: [ToastWarningDemo(h)],
        }),
        d.h3("Info Variant"),
        h.p.children(
          "Use the info variant for neutral informational messages.",
        ),
        ComponentExample(h, {
          code: demoCode("ToastInfoDemo"),
          children: [ToastInfoDemo(h)],
        }),
        d.h3("Custom Content"),
        h.p.children(
          "Use the content prop to render completely custom toast content.",
        ),
        ComponentExample(h, {
          code: demoCode("ToastCustomContentDemo"),
          children: [ToastCustomContentDemo(h)],
        }),
        d.h3("Action Buttons"),
        h.p,
        h.p.children(
          "Add action buttons to toasts for user interaction. Primary and secondary\nactions pick up the toast variant’s accent color\nautomatically.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("ToastActionsDemo"),
          children: [ToastActionsDemo(h)],
        }),
        d.h3("Promise"),
        h.p,
        h.p.children(
          "Use the promise method to show loading, success, and error states\nautomatically.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("ToastPromiseDemo"),
          children: [ToastPromiseDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Toasty"),
        h.p.children(
          "The provider component that wraps your app and manages the toast system.",
        ),
        PropsTable(h, { component: "Toasty" }),
        d.h3("useKumoToastManager()"),
        h.p.children(
          "A hook that returns the toast manager for creating toasts.",
        ),
        d.code(
          highlight(
            "tsx",
            `const toastManager = useKumoToastManager();

// Add a toast
toastManager.add(options);

// Update from the current toast state
toastManager.update(toastId, (toast) => ({
  description: \`Updated after \${toast.timeout ?? 5000}ms\`,
}));

// Promise-based toast
toastManager.promise(asyncFn(), {
  loading: options,
  success: (data) => options,
  error: (err) => options,
});`,
          ),
        ),
        d.h3("Toast Options"),
        h.p.children(
          "Options passed to ",
          h.code("toastManager.add()"),
          " and promise handlers.",
        ),
        h.div
          .attrs({ class: "overflow-x-auto" })
          .children(
            h.table
              .attrs({ class: "w-full text-left text-sm" })
              .children(
                h.thead.children(
                  h.tr
                    .attrs({ class: "border-b border-kumo-hairline" })
                    .children(
                      h.th
                        .attrs({ class: "py-3 pr-4 font-semibold" })
                        .children("Prop"),
                      h.th
                        .attrs({ class: "py-3 pr-4 font-semibold" })
                        .children("Type"),
                      h.th
                        .attrs({ class: "py-3 pr-4 font-semibold" })
                        .children("Default"),
                      h.th
                        .attrs({ class: "py-3 font-semibold" })
                        .children("Description"),
                    ),
                ),
                h.tbody
                  .attrs({ class: "text-kumo-subtle" })
                  .children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({
                            class: "py-3 pr-4 font-mono text-kumo-default",
                          })
                          .children("title"),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children("string"),
                        h.td.attrs({ class: "py-3 pr-4" }).children("—"),
                        h.td
                          .attrs({ class: "py-3" })
                          .children("The toast title displayed prominently."),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({
                            class: "py-3 pr-4 font-mono text-kumo-default",
                          })
                          .children("description"),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children("string"),
                        h.td.attrs({ class: "py-3 pr-4" }).children("—"),
                        h.td
                          .attrs({ class: "py-3" })
                          .children(
                            "Secondary text displayed below the title.",
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({
                            class: "py-3 pr-4 font-mono text-kumo-default",
                          })
                          .children("variant"),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children(
                            h.p.children(
                              '“default” | “success” | “error” | “warning” | “info"',
                            ),
                          ),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children('"default”'),
                        h.td
                          .attrs({ class: "py-3" })
                          .children("Visual style of the toast."),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({
                            class: "py-3 pr-4 font-mono text-kumo-default",
                          })
                          .children("content"),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children("ReactNode"),
                        h.td.attrs({ class: "py-3 pr-4" }).children("—"),
                        h.td
                          .attrs({ class: "py-3" })
                          .children(
                            h.p.children(
                              "Custom content to render inside the toast. Overrides title and\ndescription.",
                            ),
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({
                            class: "py-3 pr-4 font-mono text-kumo-default",
                          })
                          .children("actions"),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children("ButtonProps[]"),
                        h.td.attrs({ class: "py-3 pr-4" }).children("—"),
                        h.td
                          .attrs({ class: "py-3" })
                          .children(
                            "Array of button props to render as action buttons.",
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({
                            class: "py-3 pr-4 font-mono text-kumo-default",
                          })
                          .children("timeout"),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children("number"),
                        h.td
                          .attrs({ class: "py-3 pr-4 font-mono" })
                          .children("5000"),
                        h.td
                          .attrs({ class: "py-3" })
                          .children(
                            h.p.children(
                              "Time in milliseconds before the toast auto-dismisses.",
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
