// Port of kumo-docs-astro/src/pages/components/dialog.mdx (drafted by scripts/port-mdx.mjs).
import { Banner } from "@kumo-effect/kumo";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  DialogAlertDemo,
  DialogBasicDemo,
  DialogConfirmationDemo,
  DialogMaxWidthDemo,
  DialogSizesDemo,
  DialogWithActionsDemo,
  DialogWithComboboxDemo,
  DialogWithDropdownDemo,
  DialogWithSelectDemo,
} from "../../demos/DialogDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "dialog",
  title: "Dialog",
  description:
    "A window overlaid on either the primary window or another dialog window, rendering the content underneath inert.",
  sourceFile: "components/dialog",
  baseUIComponent: "dialog",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        Banner(h, {
          variant: "alert",
          title: "Dialog is deprecated",
          description:
            "Use LayerDialog for new dialogs. Dialog still works for existing code, but it will be removed in a future major release. See the migration guide below.",
        }),
      ]),
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("DialogWithActionsDemo"),
          children: [DialogWithActionsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Dialog } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Dialog } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Button, Dialog } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      Dialog.Trigger(h, dialog, { render: Button(h, { children: "Open" }) }),
      Dialog.Content(h, dialog, {
        children: [
          Dialog.Title(h, dialog, { children: "Dialog Title" }),
          Dialog.Description(h, dialog, { children: "Dialog content goes here." }),
          h.div.class("flex justify-end gap-2 mt-4").children(
            Dialog.Close(h, dialog, {
              render: Button(h, { variant: "secondary", children: "Cancel" }),
            }),
          ),
        ],
      }),
    ],
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Dialog vs Alert Dialog"),
        h.p,
        h.p.children(
          "The Dialog component supports two ARIA roles to properly convey semantic\nmeaning to assistive technologies:",
        ),
        h.p,
        h.div
          .attrs({
            class: "overflow-hidden rounded-lg border border-kumo-hairline",
          })
          .children(
            h.table
              .attrs({ class: "w-full text-sm" })
              .children(
                h.thead
                  .attrs({ class: "bg-kumo-elevated" })
                  .children(
                    h.tr.children(
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-medium" })
                        .children("Role"),
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-medium" })
                        .children("Use Case"),
                      h.th
                        .attrs({ class: "px-4 py-3 text-left font-medium" })
                        .children("Behavior"),
                    ),
                  ),
                h.tbody
                  .attrs({ class: "divide-y divide-kumo-hairline" })
                  .children(
                    h.tr.children(
                      h.td
                        .attrs({ class: "px-4 py-3" })
                        .children(
                          h.p.children(
                            h.code('role="dialog"'),
                            "\n",
                            h.span
                              .attrs({ class: "ml-2 text-kumo-subtle" })
                              .children("(default)"),
                          ),
                        ),
                      h.td
                        .attrs({ class: "px-4 py-3" })
                        .children(
                          h.p.children(
                            "General-purpose modals, forms, content display",
                          ),
                        ),
                      h.td
                        .attrs({ class: "px-4 py-3" })
                        .children("Dismissible by default"),
                    ),
                    h.tr.children(
                      h.td
                        .attrs({ class: "px-4 py-3" })
                        .children(h.code('role="alertdialog"')),
                      h.td
                        .attrs({ class: "px-4 py-3" })
                        .children(
                          h.p.children(
                            "Destructive actions, confirmations, critical warnings",
                          ),
                        ),
                      h.td
                        .attrs({ class: "px-4 py-3" })
                        .children("Requires explicit user acknowledgment"),
                    ),
                  ),
              ),
          ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic Dialog"),
        ComponentExample(h, {
          code: effectDemoCode("DialogBasicDemo"),
          children: [DialogBasicDemo(h)],
        }),
        d.h3("Sizes"),
        h.p,
        h.p.children(
          "The ",
          h.code("size"),
          " prop controls the fixed width of the dialog on desktop. Content\nthat overflows the dialog width will scroll horizontally within the dialog\nrather than stretching it.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DialogSizesDemo"),
          children: [DialogSizesDemo(h)],
        }),
        d.h3('Alert Dialog (`role="alertdialog"`)'),
        h.p,
        effectOnly(
          h.p.children(
            "For destructive or confirmation dialogs, pass ",
            h.code('role: "alertdialog"'),
            " to\n",
            h.code("Dialog.Root"),
            ". This provides proper accessibility semantics by rendering the\ndialog with ",
            h.code('role="alertdialog"'),
            " instead of ",
            h.code('role="dialog"'),
            ".",
          ),
        ),
        h.p,
        h.div
          .attrs({
            class:
              "mb-4 rounded-lg border border-kumo-info/30 bg-kumo-info/10 p-4 text-sm text-kumo-info",
          })
          .children(
            h.p
              .attrs({ class: "font-medium mb-2 text-sm" })
              .children("When to use ", h.code('role="alertdialog"'), ":"),
            h.ul
              .attrs({ class: "list-disc list-inside space-y-1 ml-2 mb-0" })
              .children(
                h.li.children("Destructive actions (delete, discard, remove)"),
                h.li.children(
                  "Confirmation flows requiring explicit user acknowledgment",
                ),
                h.li.children("Actions that cannot be undone"),
                h.li.children("Critical warnings or errors"),
              ),
          ),
        ComponentExample(h, {
          code: effectDemoCode("DialogAlertDemo"),
          children: [DialogAlertDemo(h)],
        }),
        d.h3("Confirmation Dialog (with `disablePointerDismissal`)"),
        h.p,
        effectOnly(
          h.p.children(
            "For confirmation dialogs that should not be dismissed by clicking outside, pass\n",
            h.code("disablePointerDismissal: true"),
            " to ",
            h.code("Dialog.Root"),
            ". This can be combined with\n",
            h.code('role: "alertdialog"'),
            " for proper accessibility.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DialogConfirmationDemo"),
          children: [DialogConfirmationDemo(h)],
        }),
        d.h3("With Actions"),
        h.p.children(
          "Dialog with a primary action and a cancel button in the footer, alongside a header close button.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("DialogWithActionsDemo"),
          key: "DialogWithActionsDemo-2",
          children: [DialogWithActionsDemo(h)],
        }),
        d.h3("Custom Max Width"),
        h.p,
        h.p.children(
          "Consumer max-width utilities such as ",
          h.code("max-w-lg"),
          " should cap the dialog on\ndesktop, even when the dialog contains wide intrinsic content.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("DialogMaxWidthDemo"),
          vrSection: "custom-max-width",
          vrTitle: "Custom Max Width",
          children: [DialogMaxWidthDemo(h)],
        }),
        d.h3("With Select"),
        h.p.children("Dialog containing a Select dropdown."),
        ComponentExample(h, {
          code: effectDemoCode("DialogWithSelectDemo"),
          children: [DialogWithSelectDemo(h)],
        }),
        d.h3("With Combobox"),
        h.p.children("Dialog containing a Combobox for searchable selection."),
        ComponentExample(h, {
          code: effectDemoCode("DialogWithComboboxDemo"),
          children: [DialogWithComboboxDemo(h)],
        }),
        d.h3("With Dropdown"),
        h.p.children("Dialog containing a Dropdown menu."),
        ComponentExample(h, {
          code: effectDemoCode("DialogWithDropdownDemo"),
          children: [DialogWithDropdownDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Migrating to LayerDialog"),
        h.p.children(
          h.code("LayerDialog"),
          " replaces ",
          h.code("Dialog"),
          ". It has a fixed layout: a sticky title, a scrollable body, and a footer that adds its own Close or Cancel button. You no longer build the footer yourself.",
        ),
        effectOnly(
          h.table.children(
            h.thead.children(
              h.tr.children(
                h.th.children("Dialog"),
                h.th.children("LayerDialog"),
              ),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children(h.code("Dialog.Root")),
                h.td.children(h.code("LayerDialog.Root")),
              ),
              h.tr.children(
                h.td.children(
                  h.code('Dialog.Root(h, { role: "alertdialog" })'),
                ),
                h.td.children(h.code("LayerDialog.Alert")),
              ),
              h.tr.children(
                h.td.children(h.code("Dialog.Trigger")),
                h.td.children(h.code("LayerDialog.Trigger")),
              ),
              h.tr.children(
                h.td.children(h.code("Dialog.Content"), " (the popup)"),
                h.td.children(h.code("LayerDialog.Content")),
              ),
              h.tr.children(
                h.td.children(h.code("Dialog.Title")),
                h.td.children(h.code("LayerDialog.Title")),
              ),
              h.tr.children(
                h.td.children(h.code("Dialog.Description")),
                h.td.children(h.code("LayerDialog.Description")),
              ),
              h.tr.children(
                h.td.children("Content placed between header/footer"),
                h.td.children(h.code("LayerDialog.Body")),
              ),
              h.tr.children(
                h.td.children(h.code("Dialog.Close"), " + action buttons"),
                h.td.children(
                  h.code("LayerDialog.Actions"),
                  " with one ",
                  h.code("LayerDialog.Action"),
                ),
              ),
              h.tr.children(
                h.td.children(h.code("size")),
                h.td.children(
                  h.code("size"),
                  " on ",
                  h.code("LayerDialog.Content"),
                ),
              ),
            ),
          ),
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Before (deprecated)
Dialog.Root(h, {
  children: (dialog) => [
    Dialog.Trigger(h, dialog, { render: Button(h, { children: "Edit" }) }),
    Dialog.Content(h, dialog, {
      children: [
        Dialog.Title(h, dialog, { children: "Edit profile" }),
        Dialog.Description(h, dialog, { children: "Update your name." }),
        Input(h, { label: "Name" }),
        h.div.class("mt-4 flex justify-end gap-2").children(
          Dialog.Close(h, dialog, {
            render: Button(h, { variant: "secondary", children: "Cancel" }),
          }),
          Button(h, { variant: "primary", onClick: save, children: "Save" }),
        ),
      ],
    }),
  ],
});

// After
LayerDialog.Root(h, {
  children: (dialog) => [
    LayerDialog.Trigger(h, dialog, { render: Button(h, { children: "Edit" }) }),
    LayerDialog.Content(h, dialog, {
      children: [
        LayerDialog.Title(h, dialog, { children: "Edit profile" }),
        LayerDialog.Description(h, dialog, { children: "Update your name." }),
        LayerDialog.Body(h, dialog, { children: Input(h, { label: "Name" }) }),
        LayerDialog.Actions(h, dialog, {
          children: LayerDialog.Action(h, dialog, { onClick: save, children: "Save" }),
        }),
      ],
    }),
  ],
});`,
            ),
          ),
        ),
        h.p.children(
          "See the ",
          h.a
            .attr("href", "/components/layer-dialog")
            .children("LayerDialog docs"),
          " for composition rules, forms, and alert dialogs.",
        ),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("Dialog"),
        effectOnly(
          h.p.children(
            "The main dialog container that renders the modal overlay and popup: ",
            h.code("Dialog.Content(h, dialog, props)"),
            " in Effect UI.",
          ),
        ),
        PropsTable(h, {
          component: "Dialog",
          effect: effectProps("Dialog.Content"),
        }),
        d.h3("Dialog.Root"),
        h.p,
        h.p.children(
          "Controls the open state of the dialog. Doesn’t render its own HTML element.",
        ),
        h.p,
        h.div
          .attrs({
            class:
              "mb-4 overflow-hidden rounded-lg border border-kumo-hairline",
          })
          .children(
            h.table
              .attrs({ class: "w-full text-sm" })
              .children(
                h.thead
                  .attrs({ class: "bg-kumo-elevated" })
                  .children(
                    h.tr.children(
                      h.th
                        .attrs({ class: "px-4 py-2 text-left font-medium" })
                        .children("Prop"),
                      h.th
                        .attrs({ class: "px-4 py-2 text-left font-medium" })
                        .children("Type"),
                      h.th
                        .attrs({ class: "px-4 py-2 text-left font-medium" })
                        .children("Default"),
                      h.th
                        .attrs({ class: "px-4 py-2 text-left font-medium" })
                        .children("Description"),
                    ),
                  ),
                h.tbody
                  .attrs({ class: "divide-y divide-kumo-hairline" })
                  .children(
                    h.tr.children(
                      h.td
                        .attrs({ class: "px-4 py-2 font-mono text-xs" })
                        .children("role"),
                      h.td
                        .attrs({ class: "px-4 py-2 font-mono text-xs" })
                        .children('”dialog” | “alertdialog"'),
                      h.td
                        .attrs({ class: "px-4 py-2 font-mono text-xs" })
                        .children('"dialog”'),
                      h.td
                        .attrs({ class: "px-4 py-2 text-kumo-subtle" })
                        .children(
                          h.p.children(
                            "The ARIA role for the dialog. Use ",
                            h.code('"alertdialog"'),
                            " for destructive or\nconfirmation flows.",
                          ),
                        ),
                    ),
                    h.tr.children(
                      h.td
                        .attrs({ class: "px-4 py-2 font-mono text-xs" })
                        .children("disablePointerDismissal"),
                      h.td
                        .attrs({ class: "px-4 py-2 font-mono text-xs" })
                        .children("boolean"),
                      h.td
                        .attrs({ class: "px-4 py-2 font-mono text-xs" })
                        .children("false"),
                      h.td
                        .attrs({ class: "px-4 py-2 text-kumo-subtle" })
                        .children(
                          h.p.children(
                            "When true, prevents the dialog from being dismissed by clicking\noutside.",
                          ),
                        ),
                    ),
                  ),
              ),
          ),
        PropsTable(h, {
          component: "Dialog.Root",
          effect: effectProps("Dialog.Root"),
        }),
        d.h3("Dialog.Trigger"),
        h.p.children("A button that opens the dialog when clicked."),
        PropsTable(h, {
          component: "Dialog.Trigger",
          effect: effectProps("Dialog.Trigger"),
        }),
        d.h3("Dialog.Title"),
        h.p.children("A heading that labels the dialog for accessibility."),
        PropsTable(h, {
          component: "Dialog.Title",
          effect: effectProps("Dialog.Title"),
        }),
        d.h3("Dialog.Description"),
        h.p.children(
          "A paragraph providing additional context about the dialog.",
        ),
        PropsTable(h, {
          component: "Dialog.Description",
          effect: effectProps("Dialog.Description"),
        }),
        d.h3("Dialog.Close"),
        h.p.children("A button that closes the dialog when clicked."),
        PropsTable(h, {
          component: "Dialog.Close",
          effect: effectProps("Dialog.Close"),
        }),
      ]),
    ];
  },
});
