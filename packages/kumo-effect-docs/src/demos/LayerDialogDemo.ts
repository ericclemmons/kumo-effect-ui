// Port of kumo-docs-astro/src/components/demos/LayerDialogDemo.tsx.
import {
  Button,
  DropdownMenu,
  Input,
  type KumoLayerDialogSize,
  type KumoLayerDialogVerticalAlign,
  LayerDialog,
  type LayerDialogParts,
  Text,
} from "@kumo-effect/kumo";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { untitled } from "../lib/untitled.ts";

/** React's `render={(props) => <Button {...props}>…</Button>}` trigger. */
const trigger = <M>(
  h: Html.H<M>,
  dialog: LayerDialogParts,
  children: string,
  variant?: "secondary" | "secondary-destructive",
) =>
  LayerDialog.Trigger(h, dialog, {
    render: untitled(Button(h, { ...(variant ? { variant } : {}), children })),
  });

const secondary = <M>(h: Html.H<M>, children: unknown) =>
  Text(h, { variant: "secondary", children: children as any });

const LongContent = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col gap-5")
    .children(
      h.div
        .class("rounded-lg border border-kumo-line p-4 text-kumo-subtle")
        .children("Navigation and command shortcuts"),
      secondary(
        h,
        "The title frame stays visible and receives a divider once content scrolls.",
      ),
      h.div.class("h-96"),
    );

export const LayerDialogInformationalDemo = <M>(h: Html.H<M>) =>
  LayerDialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Open keyboard shortcuts"),
      LayerDialog.Content(h, dialog, {
        children: [
          LayerDialog.Title(h, dialog, { children: "Keyboard shortcuts" }),
          LayerDialog.Description(h, dialog, {
            children: "Browse available shortcuts without changing a setting.",
          }),
          LayerDialog.Body(h, dialog, { children: LongContent(h) }),
        ],
      }),
    ],
  });

// Two text fields whose action needs both filled in, as React's
// `useState` pairs do.
const FieldsMessage = UiSchema.TaggedEnum({
  ChangedFirst: { value: Schema.String },
  ChangedSecond: { value: Schema.String },
});

const fieldsDemo = (options: {
  readonly name: string;
  readonly first: string;
  readonly second: string;
  readonly render: <M>(
    h: Html.H<M>,
    model: { readonly first: string; readonly second: string },
    messages: {
      readonly first: (value: string) => M;
      readonly second: (value: string) => M;
    },
  ) => unknown;
}) =>
  Html.component({
    name: options.name,
    model: Schema.Struct({ first: Schema.String, second: Schema.String }),
    message: FieldsMessage,
  }).make({
    init: () => ({ first: options.first, second: options.second }),
    update: {
      ChangedFirst: ($, { value }) => $.evolve({ first: value }),
      ChangedSecond: ($, { value }) => $.evolve({ second: value }),
    },
    view: (h, model) =>
      options.render(h, model, {
        first: (value) => FieldsMessage.ChangedFirst({ value }),
        second: (value) => FieldsMessage.ChangedSecond({ value }),
      }) as any,
  });

const LayerDialogAction = fieldsDemo({
  name: "LayerDialogActionDemo",
  first: "api.example.com",
  second: "Production API",
  render: (h, { first: hostname, second: name }, set) =>
    LayerDialog.Root(h, {
      children: (dialog) => [
        trigger(h, dialog, "Open settings"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, {
              children: "Configure custom hostname",
            }),
            LayerDialog.Description(h, dialog, {
              children: "Route requests for this hostname to your Worker.",
            }),
            LayerDialog.Body(h, dialog, {
              children: h.div.class("flex flex-col gap-5").children(
                Input(h, {
                  label: "Hostname",
                  value: hostname,
                  onValueChange: set.first,
                }),
                Input(h, {
                  label: "Display name",
                  value: name,
                  onValueChange: set.second,
                }),
              ),
            }),
            LayerDialog.Actions(h, dialog, {
              children: LayerDialog.Action(h, dialog, {
                disabled: !hostname || !name,
                children: "Save hostname",
              }),
            }),
          ],
        }),
      ],
    }),
});

export const LayerDialogActionDemo = <M>(h: Html.H<M>) =>
  LayerDialogAction(h, {});

export const LayerDialogFormDemo = <M>(h: Html.H<M>) => {
  const formId = h.id("layer-dialog-form");
  return LayerDialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Create deployment"),
      LayerDialog.Content(h, dialog, {
        children: [
          LayerDialog.Title(h, dialog, { children: "Create deployment" }),
          LayerDialog.Description(h, dialog, {
            children:
              "The browser owns the form’s native validation and submission state.",
          }),
          LayerDialog.Body(h, dialog, {
            children: h.form
              .attr("id", formId)
              .class("flex flex-col gap-5")
              .on("submit", () => undefined)
              .children(
                Input(h, {
                  label: "Service name",
                  name: "serviceName",
                  placeholder: "production-api",
                  required: true,
                }),
                Input(h, {
                  label: "Compatibility date",
                  name: "compatibilityDate",
                  required: true,
                  type: "date",
                }),
              ),
          }),
          LayerDialog.Actions(h, dialog, {
            dismissLabel: "Cancel",
            children: LayerDialog.Action(h, dialog, {
              form: formId,
              type: "submit",
              children: "Create deployment",
            }),
          }),
        ],
      }),
    ],
  });
};

const WORKERS = [
  "production-api",
  "staging-api",
  "image-resizer",
  "auth-gateway",
  "email-router",
  "analytics-ingest",
];

const SearchMessage = UiSchema.TaggedEnum({
  ChangedQuery: { query: Schema.String },
});

const LayerDialogSearch = Html.component({
  name: "LayerDialogSearchDemo",
  model: Schema.Struct({ query: Schema.String }),
  message: SearchMessage,
}).make({
  init: () => ({ query: "" }),
  update: {
    ChangedQuery: ($, { query }) => $.evolve({ query }),
  },
  view: (h, { query }) => {
    const matches = WORKERS.filter((worker) =>
      worker.toLowerCase().includes(query.trim().toLowerCase()),
    );
    return LayerDialog.Root(h, {
      children: (dialog) => [
        trigger(h, dialog, "Choose a Worker"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Choose a Worker" }),
            LayerDialog.Description(h, dialog, {
              children:
                "Select the Worker that handles requests for this route.",
            }),
            LayerDialog.Body(h, dialog, {
              children: h.div.class("flex flex-col gap-3").children(
                Input(h, {
                  "aria-label": "Search Workers",
                  placeholder: "Search Workers",
                  type: "search",
                  value: query,
                  onValueChange: (query) =>
                    SearchMessage.ChangedQuery({ query }),
                }),
                matches.length > 0
                  ? h.ul
                      .class(
                        "flex flex-col divide-y divide-kumo-hairline rounded-lg border border-kumo-hairline",
                      )
                      .children(
                        ...matches.map((worker) =>
                          h.li
                            .key(worker)
                            .class("px-3 py-2 text-kumo-default")
                            .children(worker),
                        ),
                      )
                  : secondary(h, `No Workers match “${query}”.`),
              ),
            }),
          ],
        }),
      ],
    });
  },
});

/** Unlabeled search input as the first control in the body. */
export const LayerDialogSearchDemo = <M>(h: Html.H<M>) =>
  LayerDialogSearch(h, {});

export const LayerDialogSeparatorDemo = <M>(h: Html.H<M>) =>
  LayerDialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Review deployment"),
      LayerDialog.Content(h, dialog, {
        children: [
          LayerDialog.Title(h, dialog, { children: "Deployment summary" }),
          LayerDialog.Description(h, dialog, {
            children: "Review the configuration before deploying.",
          }),
          LayerDialog.Body(h, dialog, {
            children: [
              secondary(h, "production-api will deploy to the global network."),
              LayerDialog.Separator(h),
              secondary(
                h,
                "The deployment uses compatibility date 2026-10-26.",
              ),
            ],
          }),
          LayerDialog.Actions(h, dialog, {
            children: LayerDialog.Action(h, dialog, { children: "Deploy" }),
          }),
        ],
      }),
    ],
  });

export const LayerDialogSplitActionDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap justify-center gap-3").children(
    LayerDialog.Root(h, {
      key: "save",
      children: (dialog) => [
        trigger(h, dialog, "Edit deployment"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Save deployment" }),
            LayerDialog.Description(h, dialog, {
              children: "Deploy these changes now, or keep them as a draft.",
            }),
            LayerDialog.Body(h, dialog, {
              children: secondary(
                h,
                "The alternate save outcome is related to the primary action, so it lives in its split-button menu rather than as an unrelated footer button.",
              ),
            }),
            LayerDialog.Actions(h, dialog, {
              children: LayerDialog.Action(h, dialog, {
                menu: (menu) => [
                  DropdownMenu.Item(h, menu, { children: "Save as draft" }),
                ],
                menuLabel: "Save options",
                children: "Save and deploy",
              }),
            }),
          ],
        }),
      ],
    }),
    LayerDialog.Alert(h, {
      key: "delete",
      children: (dialog) => [
        trigger(h, dialog, "Delete deployment", "secondary"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Delete deployment" }),
            LayerDialog.Description(h, dialog, {
              children:
                "This permanently removes the deployment and cannot be undone.",
            }),
            LayerDialog.Body(h, dialog, {
              children: secondary(
                h,
                "The destructive split button keeps every part of the action, including the menu trigger, visually consistent.",
              ),
            }),
            LayerDialog.Actions(h, dialog, {
              children: LayerDialog.Action(h, dialog, {
                menu: (menu) => [
                  DropdownMenu.Item(h, menu, {
                    children: "Delete and revoke tokens",
                  }),
                ],
                menuLabel: "Delete options",
                variant: "destructive",
                children: "Delete deployment",
              }),
            }),
          ],
        }),
      ],
    }),
    LayerDialog.Root(h, {
      key: "locked",
      children: (dialog) => [
        trigger(h, dialog, "Publish locked deployment", "secondary"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Publish deployment" }),
            LayerDialog.Description(h, dialog, {
              children:
                "This deployment is locked while a review is in progress.",
            }),
            LayerDialog.Body(h, dialog, {
              children: secondary(
                h,
                "When the action and every menu item are disabled, the menu trigger is disabled too, so the whole split button reads as unavailable.",
              ),
            }),
            LayerDialog.Actions(h, dialog, {
              children: LayerDialog.Action(h, dialog, {
                disabled: true,
                menu: (menu) => [
                  DropdownMenu.Item(h, menu, {
                    disabled: true,
                    children: "Save as draft",
                  }),
                  DropdownMenu.Item(h, menu, {
                    disabled: true,
                    children: "Schedule publish",
                  }),
                ],
                menuLabel: "Publish options",
                children: "Publish now",
              }),
            }),
          ],
        }),
      ],
    }),
  );

const LayerDialogCancel = fieldsDemo({
  name: "LayerDialogCancelDemo",
  first: "alex@example.com",
  second: "Alex Morgan",
  render: (h, { first: email, second: name }, set) =>
    LayerDialog.Root(h, {
      children: (dialog) => [
        trigger(h, dialog, "Edit profile"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Edit profile" }),
            LayerDialog.Description(h, dialog, {
              children:
                "Update the profile information shown to your teammates. Changes are not saved until you confirm.",
            }),
            LayerDialog.Body(h, dialog, {
              children: h.div.class("flex flex-col gap-5").children(
                Input(h, {
                  label: "Display name",
                  value: name,
                  onValueChange: set.second,
                }),
                Input(h, {
                  label: "Email address",
                  type: "email",
                  value: email,
                  onValueChange: set.first,
                }),
              ),
            }),
            LayerDialog.Actions(h, dialog, {
              dismissLabel: "Cancel",
              children: LayerDialog.Action(h, dialog, {
                disabled: !email || !name,
                children: "Save changes",
              }),
            }),
          ],
        }),
      ],
    }),
});

export const LayerDialogCancelDemo = <M>(h: Html.H<M>) =>
  LayerDialogCancel(h, {});

const workerName = "example-worker";

const strong = <M>(h: Html.H<M>, text: string) =>
  h.strong.class("font-medium text-kumo-default").children(text);

const LayerDialogAlert = fieldsDemo({
  name: "LayerDialogAlertDemo",
  first: "",
  second: "",
  render: (h, { first: confirmation }, set) =>
    LayerDialog.Alert(h, {
      children: (dialog) => [
        trigger(h, dialog, "Delete Worker", "secondary-destructive"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Delete Worker" }),
            LayerDialog.Description(h, dialog, {
              children: ["Deleting ", strong(h, workerName), " is permanent."],
            }),
            LayerDialog.Body(h, dialog, {
              children: h.div.class("flex flex-col gap-5").children(
                secondary(
                  h,
                  "This deletes the Worker, deployments, and configuration. If this Worker consumes Queues, those connections are removed first. Queues, D1 databases, and messages stay in your account.",
                ),
                Input(h, {
                  label: ["Type ", strong(h, workerName), " to confirm"],
                  placeholder: workerName,
                  value: confirmation,
                  onValueChange: set.first,
                }),
              ),
            }),
            LayerDialog.Actions(h, dialog, {
              children: LayerDialog.Action(h, dialog, {
                disabled: confirmation !== workerName,
                variant: "destructive",
                children: "Delete Worker",
              }),
            }),
          ],
        }),
      ],
    }),
});

export const LayerDialogAlertDemo = <M>(h: Html.H<M>) =>
  LayerDialogAlert(h, {});

const PendingMessage = UiSchema.TaggedEnum({
  ClickedSave: {},
  FinishedSave: {},
});

// React's `window.setTimeout(() => setPending(false), 1500)`.
const FinishSave = Command.make("demos/LayerDialogFinishSave", {}, () =>
  Effect.sleep("1500 millis").pipe(Effect.as(PendingMessage.FinishedSave())),
);

const LayerDialogPending = Html.component({
  name: "LayerDialogPendingDemo",
  model: Schema.Struct({ pending: Schema.Boolean }),
  message: PendingMessage,
}).make({
  init: () => ({ pending: false }),
  update: {
    ClickedSave: ($) => $.evolve({ pending: true }).run(FinishSave.make({})),
    FinishedSave: ($) => $.evolve({ pending: false }),
  },
  view: (h, { pending }) =>
    LayerDialog.Root(h, {
      dismissDisabled: pending,
      children: (dialog) => [
        trigger(h, dialog, "Save a setting"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Save a setting" }),
            LayerDialog.Description(h, dialog, {
              children:
                "While saving, Close, Escape, backdrop, and mobile swipe dismissals are blocked together.",
            }),
            LayerDialog.Body(h, dialog, {
              children: secondary(
                h,
                "Programmatic closes still work, so a successful save can dismiss the dialog through `actionsRef` or a controlled `open` prop.",
              ),
            }),
            LayerDialog.Actions(h, dialog, {
              children: LayerDialog.Action(h, dialog, {
                loading: pending,
                onClick: PendingMessage.ClickedSave(),
                children: "Save changes",
              }),
            }),
          ],
        }),
      ],
    }),
});

export const LayerDialogPendingDemo = <M>(h: Html.H<M>) =>
  LayerDialogPending(h, {});

const CleanupMessage = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

const LayerDialogCleanup = Html.component({
  name: "LayerDialogCleanupDemo",
  model: Schema.Struct({ open: Schema.Boolean, cleanupCount: Schema.Number }),
  message: CleanupMessage,
}).make({
  init: () => ({ open: false, cleanupCount: 0 }),
  update: {
    ChangedOpen: ($, { open }) =>
      $.evolve({
        open,
        cleanupCount: open ? $.model.cleanupCount : $.model.cleanupCount + 1,
      }),
  },
  view: (h, { open, cleanupCount }) =>
    LayerDialog.Root(h, {
      open,
      onOpenChange: (open) => CleanupMessage.ChangedOpen({ open }),
      children: (dialog) => [
        trigger(h, dialog, "Open draft"),
        LayerDialog.Content(h, dialog, {
          children: [
            LayerDialog.Title(h, dialog, { children: "Draft settings" }),
            LayerDialog.Body(h, dialog, {
              children: secondary(
                h,
                `Cleanup has run ${cleanupCount} time${cleanupCount === 1 ? "" : "s"}.`,
              ),
            }),
          ],
        }),
      ],
    }),
});

export const LayerDialogCleanupDemo = <M>(h: Html.H<M>) =>
  LayerDialogCleanup(h, {});

export const LayerDialogNestedDemo = <M>(h: Html.H<M>) =>
  LayerDialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Edit deployment"),
      LayerDialog.Content(h, dialog, {
        children: [
          LayerDialog.Title(h, dialog, { children: "Edit deployment" }),
          LayerDialog.Description(h, dialog, {
            children: "Review the deployment settings before saving.",
          }),
          LayerDialog.Body(h, dialog, {
            children: h.div.class("flex flex-col gap-4").children(
              secondary(
                h,
                "Opening a second dialog from this body should keep the first dialog beneath it and restore focus when it closes.",
              ),
              LayerDialog.Alert(h, {
                key: "nested",
                children: (nested) => [
                  trigger(
                    h,
                    nested,
                    "Discard changes",
                    "secondary-destructive",
                  ),
                  LayerDialog.Content(h, nested, {
                    size: "sm",
                    children: [
                      LayerDialog.Title(h, nested, {
                        children: "Discard unsaved changes?",
                      }),
                      LayerDialog.Description(h, nested, {
                        children:
                          "Your deployment edits will be permanently lost.",
                      }),
                      LayerDialog.Body(h, nested, {
                        children: secondary(
                          h,
                          "This nested alert is independently portaled and should dismiss back to the edit dialog.",
                        ),
                      }),
                      LayerDialog.Actions(h, nested, {
                        children: LayerDialog.Action(h, nested, {
                          variant: "destructive",
                          children: "Discard changes",
                        }),
                      }),
                    ],
                  }),
                ],
              }),
            ),
          }),
          LayerDialog.Actions(h, dialog, {
            children: LayerDialog.Action(h, dialog, {
              children: "Save changes",
            }),
          }),
        ],
      }),
    ],
  });

export const LayerDialogTopAlignDemo = <M>(h: Html.H<M>) =>
  LayerDialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Open top-aligned dialog"),
      LayerDialog.Content(h, dialog, {
        verticalAlign: "top",
        children: [
          LayerDialog.Title(h, dialog, { children: "Top-aligned dialog" }),
          LayerDialog.Body(h, dialog, {
            children: secondary(h, "Mobile dialogs remain bottom sheets."),
          }),
        ],
      }),
    ],
  });

const PlacementMessage = UiSchema.TaggedEnum({
  OpenedAt: { value: Schema.String },
  ChangedOpen: { open: Schema.Boolean },
});

// Buttons that open one controlled dialog with a chosen value, as React's
// MaxHeight and Size demos do.
const openWith = (options: {
  readonly name: string;
  readonly initial: string;
  readonly buttons: ReadonlyArray<readonly [value: string, label: string]>;
  readonly content: <M>(
    h: Html.H<M>,
    dialog: LayerDialogParts,
    value: string,
  ) => unknown;
}) =>
  Html.component({
    name: options.name,
    model: Schema.Struct({ open: Schema.Boolean, value: Schema.String }),
    message: PlacementMessage,
  }).make({
    init: () => ({ open: false, value: options.initial }),
    update: {
      OpenedAt: ($, { value }) => $.evolve({ open: true, value }),
      ChangedOpen: ($, { open }) => $.evolve({ open }),
    },
    view: (h, { open, value }) =>
      // React's fragment: page-parity unwraps `data-kumo-fragment`.
      h.div
        .attr("data-kumo-fragment", "")
        .style({ display: "contents" })
        .children(
          h.div.class("flex flex-wrap gap-2").children(
            ...options.buttons.map(([buttonValue, label]) =>
              Button(h, {
                onClick: PlacementMessage.OpenedAt({ value: buttonValue }),
                children: label,
              }),
            ),
          ),
          LayerDialog.Root(h, {
            open,
            onOpenChange: (open) => PlacementMessage.ChangedOpen({ open }),
            children: (dialog) => [options.content(h, dialog, value) as any],
          }),
        ),
  });

const LayerDialogMaxHeight = openWith({
  name: "LayerDialogMaxHeightDemo",
  initial: "center",
  buttons: [
    ["center", "Centered, tall content"],
    ["top", "Top-aligned, tall content"],
  ],
  content: (h, dialog, verticalAlign) =>
    LayerDialog.Content(h, dialog, {
      verticalAlign: verticalAlign as KumoLayerDialogVerticalAlign,
      children: [
        LayerDialog.Title(h, dialog, { children: "Audit log" }),
        LayerDialog.Description(h, dialog, {
          children:
            "The dialog grows with its content until it reaches the viewport cap, then only the body scrolls.",
        }),
        LayerDialog.Body(h, dialog, {
          children: h.ol.class("flex flex-col gap-2").children(
            ...Array.from({ length: 40 }, (_, index) =>
              h.li
                .key(String(index))
                .class(
                  "rounded-lg border border-kumo-line px-3 py-2 text-kumo-subtle",
                )
                .children(`Entry ${index + 1}`),
            ),
          ),
        }),
        LayerDialog.Actions(h, dialog, {
          children: LayerDialog.Action(h, dialog, { children: "Export log" }),
        }),
      ],
    }),
});

export const LayerDialogMaxHeightDemo = <M>(h: Html.H<M>) =>
  LayerDialogMaxHeight(h, {});

const LayerDialogSize = openWith({
  name: "LayerDialogSizeDemo",
  initial: "base",
  buttons: [
    ["sm", "Small"],
    ["base", "Default"],
    ["lg", "Large"],
    ["xl", "Extra large"],
  ],
  content: (h, dialog, size) =>
    LayerDialog.Content(h, dialog, {
      size: size as KumoLayerDialogSize,
      children: [
        LayerDialog.Title(h, dialog, {
          children: "Review deployment configuration",
        }),
        LayerDialog.Description(h, dialog, {
          children:
            "Confirm the service details and routing configuration before this deployment is created.",
        }),
        LayerDialog.Body(h, dialog, {
          children: h.div.class("grid gap-5 sm:grid-cols-2").children(
            Input(h, { label: "Service name", defaultValue: "production-api" }),
            Input(h, { label: "Environment", defaultValue: "Production" }),
            Input(h, { label: "Hostname", defaultValue: "api.example.com" }),
            Input(h, {
              label: "Compatibility date",
              defaultValue: "2026-09-09",
            }),
          ),
        }),
        LayerDialog.Actions(h, dialog, {
          children: LayerDialog.Action(h, dialog, {
            children: "Create deployment",
          }),
        }),
      ],
    }),
});

export const LayerDialogSizeDemo = <M>(h: Html.H<M>) => LayerDialogSize(h, {});
