// Port of kumo-docs-astro/src/pages/components/layer-dialog.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  LayerDialogActionDemo,
  LayerDialogAlertDemo,
  LayerDialogCancelDemo,
  LayerDialogCleanupDemo,
  LayerDialogFormDemo,
  LayerDialogInformationalDemo,
  LayerDialogMaxHeightDemo,
  LayerDialogNestedDemo,
  LayerDialogPendingDemo,
  LayerDialogSearchDemo,
  LayerDialogSeparatorDemo,
  LayerDialogSizeDemo,
  LayerDialogSplitActionDemo,
  LayerDialogTopAlignDemo,
} from "../../demos/LayerDialogDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "layer-dialog",
  title: "Layer Dialog",
  description:
    "A strict responsive dialog composition with a sticky title inside its scrollable body.",
  sourceFile: "components/layer-dialog",
  baseUIComponent: "drawer",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogActionDemo"),
          children: [LayerDialogActionDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { LayerDialog } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { LayerDialog } from "@kumo-effect/kumo";`,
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
              `import { Button, LayerDialog } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>, save: M) =>
  LayerDialog.Root(h, {
    children: (dialog) => [
      LayerDialog.Trigger(h, dialog, {
        render: Button(h, { children: "Open settings" }),
      }),
      LayerDialog.Content(h, dialog, {
        children: [
          LayerDialog.Title(h, dialog, { children: "Configure custom hostname" }),
          LayerDialog.Description(h, dialog, {
            children: "Route requests for this hostname to your Worker.",
          }),
          LayerDialog.Body(h, dialog, { children: [/* form fields */] }),
          LayerDialog.Actions(h, dialog, {
            children: LayerDialog.Action(h, dialog, {
              onClick: save,
              children: "Save hostname",
            }),
          }),
        ],
      }),
    ],
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Composition rules"),
        h.p.children(
          h.code("LayerDialog.Content"),
          " accepts exactly one ",
          h.code("Title"),
          ", one ",
          h.code("Body"),
          ", an optional ",
          h.code("Description"),
          ", and an optional ",
          h.code("Actions"),
          ". It chooses its dismissal UI automatically:",
        ),
        h.ul.children(
          h.li.children(
            "Without ",
            h.code("Actions"),
            ": show an X in the title frame and no footer.",
          ),
          h.li.children(
            "With ",
            h.code("Actions"),
            ": remove the X and show ",
            h.strong.children("Close"),
            " or ",
            h.strong.children("Cancel"),
            " plus one primary action. On mobile, they remain visible beneath the scrolling body behind a hairline divider; on desktop, they remain in the fixed footer.",
          ),
        ),
        h.p.children(
          "Consumers cannot mix these layouts or add unrelated footer controls. ",
          h.code("Actions"),
          " accepts one ",
          h.code("Action"),
          ", which can optionally expose related menu items. Use the X for read-only content, ",
          h.code("Actions"),
          " when the user must commit a change, and ",
          h.code("LayerDialog.Alert"),
          " for destructive or critical confirmations.",
        ),
        h.p.children(
          h.code("Description"),
          " renders directly beneath the title inside the sticky title frame and becomes the dialog’s accessible description. Without one, the body copy describes the dialog instead.",
        ),
      ]),
      ComponentSection(h, [
        d.h2("Informational dialog"),
        h.p.children(
          h.code("Title"),
          " and ",
          h.code("Description"),
          " always live in the bordered body surface. The title frame remains visible while the body scrolls and has the sole automatic X dismissal action. Once the body scrolls past the top, the description folds away beneath the title to give the content more room, and unfolds again at the top.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogInformationalDemo"),
          children: [LayerDialogInformationalDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Standard action"),
        effectOnly(
          h.p.children(
            "Adding ",
            h.code("Actions"),
            " selects exactly one Kumo primary action and an automatic ",
            h.strong.children("Close"),
            " button. On mobile, the actions stay visible beneath the scrolling body behind a hairline divider; on desktop, they occupy the fixed footer. Consumers cannot add unrelated footer controls or extra CTAs. The primary action accepts ",
            h.code('variant: "primary"'),
            " (default) or ",
            h.code('variant: "destructive"'),
            ".",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogActionDemo"),
          key: "LayerDialogActionDemo-2",
          children: [LayerDialogActionDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Native forms"),
        effectOnly(
          h.p.children(
            h.code("Body"),
            " and ",
            h.code("Actions"),
            " are separate slots, so the native ",
            h.code("<form>"),
            " belongs inside ",
            h.code("Body"),
            " while its submit button belongs in ",
            h.code("Actions"),
            ". Give the form an ID, then associate the primary action using its HTML ",
            h.code("form"),
            " attribute. This preserves built-in validation and supports uncontrolled form fields without keeping their values in your model.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogFormDemo"),
          children: [LayerDialogFormDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Search and pickers"),
        h.p.children(
          "A control can be the first element in ",
          h.code("Body"),
          ". Here an unlabeled search input sits directly beneath the title frame, so give it an ",
          h.code("aria-label"),
          ". The body leaves room above its content, so the input’s border and focus ring are not clipped by the scroll area.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogSearchDemo"),
          children: [LayerDialogSearchDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Focus"),
        effectOnly(
          h.p.children(
            "When the dialog opens, focus moves to the popup itself, so screen readers start at the title and a mobile sheet does not open the on-screen keyboard. When the dialog closes, focus returns to the trigger. ",
            h.code("Content"),
            "’s ",
            h.code("initialFocus"),
            " and ",
            h.code("finalFocus"),
            " aren’t ported: a dialog that collects one value still opens with focus on the popup.",
          ),
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `LayerDialog.Root(h, {
  children: (dialog) => [
    LayerDialog.Trigger(h, dialog, { render: Button(h, { children: "Rename" }) }),
    LayerDialog.Content(h, dialog, {
      children: [
        LayerDialog.Title(h, dialog, { children: "Rename project" }),
        LayerDialog.Body(h, dialog, { children: Input(h, { label: "Name" }) }),
        LayerDialog.Actions(h, dialog, {
          children: LayerDialog.Action(h, dialog, { children: "Rename" }),
        }),
      ],
    }),
  ],
});`,
            ),
          ),
        ),
        effectOnly(
          h.p.children(
            "Base UI’s ",
            h.code("Drawer.Popup"),
            " focus props (a ref, a boolean, or a function of the interaction type) have no Effect UI equivalent yet. Tab from the popup moves to the first field.",
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Dividing body content"),
        h.p.children(
          "Use ",
          h.code("LayerDialog.Separator"),
          " between sections in ",
          h.code("LayerDialog.Body"),
          ". The divider extends through the body’s horizontal padding to span the full content surface.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogSeparatorDemo"),
          children: [LayerDialogSeparatorDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Multiple primary actions"),
        effectOnly(
          h.p.children(
            "Pass related actions through ",
            h.code("LayerDialog.Action"),
            "’s ",
            h.code("menu"),
            " prop, a function of the menu’s parts that returns ",
            h.code("DropdownMenu.Item(h, menu, { … })"),
            " views. It renders a standardized split-button caret beside the action; name it with ",
            h.code("menuLabel"),
            ". Keep the automatic dismiss button separate. For example, ",
            h.strong.children("Save and deploy"),
            " can expose ",
            h.strong.children("Save as draft"),
            " without turning the footer into three peer actions.",
          ),
        ),
        h.p.children(
          "If the action is disabled and every item in ",
          h.code("menu"),
          " is disabled, the caret is disabled too. While any menu item stays enabled, the caret remains available.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogSplitActionDemo"),
          children: [LayerDialogSplitActionDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Cancellation wording"),
        h.p.children(
          "When ",
          h.code("LayerDialog.Actions"),
          " is present, LayerDialog renders a dismiss button. It uses the secondary button treatment on mobile and the ghost treatment in the desktop footer. Its default label is “Close”, or “Cancel” for ",
          h.code("LayerDialog.Alert"),
          ".",
        ),
        h.p.children(
          "Use ",
          h.code("dismissLabel"),
          " only when this dialog needs more specific wording, such as “Keep editing” or “Discard changes”. The label does not change the button’s behavior: it always closes the dialog.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogCancelDemo"),
          children: [LayerDialogCancelDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Confirmation and destructive actions"),
        effectOnly(
          h.p.children(
            h.code("LayerDialog.Alert"),
            " follows Base UI’s alert dialog: it supplies ",
            h.code('role="alertdialog"'),
            ", an automatic ",
            h.strong.children("Cancel"),
            ", no X, is always modal, and blocks backdrop and swipe dismissal. Escape still cancels, matching the ARIA alert dialog pattern.\nPass ",
            h.code('variant: "destructive"'),
            " to the primary action when the confirmation is irreversible. Alerts that confirm a non-destructive but critical step keep the default primary styling.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogAlertDemo"),
          children: [LayerDialogAlertDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Nested dialogs"),
        h.p.children(
          "Nest one ",
          h.code("LayerDialog.Root"),
          " or ",
          h.code("LayerDialog.Alert"),
          " inside the parent dialog’s body when the user must confirm a related action. Each dialog portals independently; Base UI keeps the nested drawer active above its parent and returns focus to the parent trigger when it closes. The nested drawer renders its own backdrop over the parent, so the parent remains intact but clearly inactive. No z-index overrides are needed.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogNestedDemo"),
          children: [LayerDialogNestedDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Pending work"),
        effectOnly(
          h.p.children(
            h.code("dismissDisabled"),
            " blocks every user-initiated dismissal together while asynchronous work is in flight. A controlled ",
            h.code("open"),
            " prop still closes the dialog, so a successful action can dismiss it (",
            h.code("actionsRef"),
            " isn’t ported). The single primary action owns its separate loading or disabled state.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogPendingDemo"),
          children: [LayerDialogPendingDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Cleanup"),
        effectOnly(
          h.p.children(
            "Put cleanup in ",
            h.code("update"),
            ", for the message ",
            h.code("onOpenChange"),
            " returns, rather than in a dismissal click handler, so it runs for X, Close, Escape, backdrop, and swipe.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogCleanupDemo"),
          children: [LayerDialogCleanupDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Localization"),
        effectOnly(
          h.p.children(
            "The dialog renders two strings of its own. ",
            h.code("KumoLocaleProvider"),
            " isn’t ported, so set them on each dialog that needs other copy:",
          ),
        ),
        effectOnly(
          h.ul.children(
            h.li.children(
              h.code("closeLabel"),
              " on ",
              h.code("Content"),
              " names the automatic X button. Default: “Close”.",
            ),
            h.li.children(
              h.code("dismissLabel"),
              " on ",
              h.code("Actions"),
              " labels the footer dismiss button. Default: “Close”, or “Cancel” inside an ",
              h.code("Alert"),
              ".",
            ),
          ),
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `LayerDialog.Content(h, dialog, {
  closeLabel: "Schließen",
  children: [
    LayerDialog.Title(h, dialog, { children: "Einstellungen" }),
    LayerDialog.Body(h, dialog, { children: [/* … */] }),
    LayerDialog.Actions(h, dialog, {
      dismissLabel: "Abbrechen",
      children: LayerDialog.Action(h, dialog, { children: "Speichern" }),
    }),
  ],
});`,
            ),
          ),
        ),
        effectOnly(
          h.p.children(
            "Wrap these views in a helper of your own to share translated copy across dialogs.",
          ),
        ),
        d.h2("Desktop width"),
        effectOnly(
          h.p.children(
            "Desktop dialogs use ",
            h.code('size: "base"'),
            " (576px) by default. Use ",
            h.code("sm"),
            " (448px), ",
            h.code("lg"),
            " (672px), or ",
            h.code("xl"),
            " (768px) when the content needs a different width. Mobile dialogs remain full-width at every size.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogSizeDemo"),
          children: [LayerDialogSizeDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Desktop placement"),
        effectOnly(
          h.p.children(
            "Desktop dialogs center by default. Use the narrow ",
            h.code('verticalAlign: "top"'),
            " override only when its content benefits from top alignment; mobile remains a bottom sheet.",
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogTopAlignDemo"),
          children: [LayerDialogTopAlignDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Maximum height"),
        h.p.children(
          "Height is derived from content and capped by the viewport. Following Base UI’s inside-scroll pattern, the viewport reserves the vertical breathing room for each placement and the popup fills it, so a top-aligned dialog can never extend past the bottom edge. Past the cap, only the body scrolls while the title frame and actions stay pinned. Mobile sheets cap at 85% of the viewport instead. There are no height props: consumers control height only through the content they render.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("LayerDialogMaxHeightDemo"),
          children: [LayerDialogMaxHeightDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("LayerDialog.Root"),
        h.p,
        effectOnly(
          h.p.children(
            "Controls the open state, with\n",
            h.code("open"),
            ", ",
            h.code("defaultOpen"),
            ", ",
            h.code("onOpenChange"),
            " (returns a message), ",
            h.code("modal"),
            ", and ",
            h.code("disablePointerDismissal"),
            ". ",
            h.code("children"),
            " is a function of the dialog’s parts, which every part takes as its second argument. Doesn’t\nrender its own HTML element.",
          ),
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
                        .children("dismissDisabled"),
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
                            "Blocks X, Close, Escape, backdrop, and swipe dismissal while work is\npending. Programmatic closes are never blocked.",
                          ),
                        ),
                    ),
                  ),
              ),
          ),
        d.h3("LayerDialog.Alert"),
        h.p,
        h.p.children(
          "Same props as ",
          h.code("LayerDialog.Root"),
          ". Forces ",
          h.code("modal"),
          ", blocks pointer dismissal,\nrenders ",
          h.code('role="alertdialog"'),
          ", and requires ",
          h.code("LayerDialog.Actions"),
          ".",
        ),
        h.p,
        d.h3("LayerDialog.Trigger"),
        h.p.children("A button that opens the dialog when clicked."),
        PropsTable(h, {
          component: "LayerDialog.Trigger",
          effect: effectProps("LayerDialog.Trigger"),
        }),
        d.h3("LayerDialog.Content"),
        h.p.children(
          "Portals the backdrop and popup and validates the composition.",
        ),
        PropsTable(h, {
          component: "LayerDialog.Content",
          effect: effectProps("LayerDialog.Content"),
        }),
        d.h3("LayerDialog.Title"),
        h.p.children("A heading that labels the dialog for accessibility."),
        PropsTable(h, {
          component: "LayerDialog.Title",
          effect: effectProps("LayerDialog.Title"),
        }),
        d.h3("LayerDialog.Description"),
        h.p,
        h.p.children(
          "Optional supporting copy beneath the title. Becomes the dialog’s accessible\ndescription.",
        ),
        h.p,
        PropsTable(h, {
          component: "LayerDialog.Description",
          effect: effectProps("LayerDialog.Description"),
        }),
        d.h3("LayerDialog.Body"),
        h.p.children("The scrollable content region."),
        PropsTable(h, {
          component: "LayerDialog.Body",
          effect: effectProps("LayerDialog.Body"),
        }),
        d.h3("LayerDialog.Separator"),
        h.p.children("A full-width divider between sections of body content."),
        PropsTable(h, {
          component: "LayerDialog.Separator",
          effect: effectProps("LayerDialog.Separator"),
        }),
        d.h3("LayerDialog.Actions"),
        h.p,
        h.p.children(
          "A footer with an automatic dismiss button and exactly one ",
          h.code("LayerDialog.Action"),
          ".",
        ),
        h.p,
        PropsTable(h, {
          component: "LayerDialog.Actions",
          effect: effectProps("LayerDialog.Actions"),
        }),
        d.h3("LayerDialog.Action"),
        h.p,
        effectOnly(
          h.p.children(
            "The primary action. Renders a Kumo ",
            h.code("Button"),
            " and takes ",
            h.code("onClick"),
            " (a message), ",
            h.code("disabled"),
            ", ",
            h.code("loading"),
            ", ",
            h.code("type"),
            ", and ",
            h.code("form"),
            ". Pass a function of the menu’s parts as\n",
            h.code("menu"),
            " to render a matching split-button menu.",
          ),
        ),
        h.p,
        PropsTable(h, {
          component: "LayerDialog.Action",
          effect: effectProps("LayerDialog.Action"),
        }),
      ]),
    ];
  },
});
