import {
  Button,
  Combobox,
  Dialog,
  type DialogParts,
  DropdownMenu,
  Icon,
  type KumoDialogSize,
  Select,
} from "@kumo-effect/kumo";
import { WarningIcon, XIcon } from "@kumo-effect/kumo/icons";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { untitled } from "../lib/untitled.ts";

const trigger = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  label: string | ReadonlyArray<string>,
  variant?: "secondary" | "destructive",
) =>
  Dialog.Trigger(h, dialog, {
    render: untitled(
      Button(h, { ...(variant ? { variant } : {}), children: label }),
    ),
  });

const header = <M>(h: Html.H<M>, dialog: DialogParts, title: string) =>
  h.div.class("mb-4 flex items-start justify-between gap-4").children(
    Dialog.Title(h, dialog, {
      className: "text-2xl font-semibold",
      children: title,
    }),
    Dialog.Close(h, dialog, {
      render: untitled(
        Button(h, {
          variant: "ghost",
          shape: "square",
          icon: XIcon,
          "aria-label": "Close",
        }),
      ),
    }),
  );

const close = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  variant: "primary" | "secondary" | "destructive",
  label: string,
) =>
  Dialog.Close(h, dialog, {
    render: untitled(Button(h, { variant, children: label })),
  });

const lorem =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

export const DialogBasicDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Click me"),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          header(h, dialog, "Modal Title"),
          Dialog.Description(h, dialog, {
            className: "text-kumo-subtle",
            children: lorem,
          }),
        ],
      }),
    ],
  });

export const DialogWithActionsDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Save changes"),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          header(h, dialog, "Save changes"),
          Dialog.Description(h, dialog, {
            className: "text-kumo-subtle",
            children: lorem,
          }),
          h.div
            .class("mt-8 flex justify-end gap-2")
            .children(
              close(h, dialog, "secondary", "Cancel"),
              close(h, dialog, "primary", "Save"),
            ),
        ],
      }),
    ],
  });

/**
 * Dialog with a consumer-provided max width and wide intrinsic content.
 * The panel should stay capped at max-w-lg on desktop.
 */
export const DialogMaxWidthDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Open capped dialog"),
      Dialog.Content(h, dialog, {
        className: "max-w-lg p-8",
        children: [
          header(h, dialog, "Max width override"),
          Dialog.Description(h, dialog, {
            className: "text-kumo-subtle",
            children: [
              "This dialog uses ",
              h.code.children('className="max-w-lg"'),
              " and should stay capped around 512px on desktop.",
            ],
          }),
          h.div
            .class(
              "mt-4 truncate rounded-md border border-kumo-line bg-kumo-recessed p-3 font-mono text-sm",
            )
            .children(
              "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
            ),
        ],
      }),
    ],
  });

const alertHeader = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  title: string,
  weight?: "fill",
) =>
  h.div.class("mb-4 flex items-center gap-3").children(
    h.div
      .class(
        "flex h-10 w-10 items-center justify-center rounded-full bg-kumo-danger/20",
      )
      .children(
        Icon(h, WarningIcon, {
          size: 20,
          className: "text-kumo-danger",
          ...(weight ? { weight } : {}),
        }),
      ),
    Dialog.Title(h, dialog, {
      className: "text-xl font-semibold",
      children: title,
    }),
  );

export const DialogConfirmationDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    role: "alertdialog",
    children: (dialog) => [
      trigger(h, dialog, "Delete Project", "destructive"),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          alertHeader(h, dialog, "Delete Project?"),
          Dialog.Description(h, dialog, {
            className: "text-kumo-subtle",
            children:
              "This action cannot be undone. This will permanently delete the project and all associated data.",
          }),
          h.div
            .class("mt-8 flex justify-end gap-2")
            .children(
              close(h, dialog, "secondary", "Cancel"),
              close(h, dialog, "destructive", "Delete"),
            ),
        ],
      }),
    ],
  });

/**
 * Alert dialog for destructive actions that uses role="alertdialog".
 * This provides proper accessibility semantics for confirmation flows.
 */
export const DialogAlertDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    role: "alertdialog",
    children: (dialog) => [
      trigger(h, dialog, "Delete Account", "destructive"),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          alertHeader(h, dialog, "Delete Account?", "fill"),
          Dialog.Description(h, dialog, {
            className: "text-kumo-subtle",
            children:
              "This action cannot be undone. All your data will be permanently removed from our servers. Are you sure you want to proceed?",
          }),
          h.div
            .class("mt-8 flex justify-end gap-2")
            .children(
              close(h, dialog, "secondary", "Cancel"),
              close(h, dialog, "destructive", "Delete Account"),
            ),
        ],
      }),
    ],
  });

const regions = [
  { value: "us-east", label: "US East" },
  { value: "us-west", label: "US West" },
  { value: "eu-west", label: "EU West" },
  { value: "ap-south", label: "AP South" },
];

export const DialogWithSelectDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Open Form"),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          header(h, dialog, "Create Resource"),
          Dialog.Description(h, dialog, {
            className: "mb-4 text-kumo-subtle",
            children: "Select a region for your new resource.",
          }),
          Select(h, {
            className: "w-full",
            placeholder: "Select region...",
            renderValue: (v: string) =>
              regions.find((r) => r.value === v)?.label,
            children: (select) =>
              regions.map((region) =>
                Select.Option(h, select, {
                  value: region.value,
                  children: region.label,
                }),
              ),
          }),
          h.div
            .class("mt-8 flex justify-end gap-2")
            .children(
              close(h, dialog, "secondary", "Cancel"),
              close(h, dialog, "primary", "Create"),
            ),
        ],
      }),
    ],
  });

export const DialogWithComboboxDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Open Form"),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          header(h, dialog, "Create Resource"),
          Dialog.Description(h, dialog, {
            className: "mb-4 text-kumo-subtle",
            children: "Search and select a region for your new resource.",
          }),
          Combobox(h, {
            items: regions,
            defaultValue: null,
            children: (combobox) =>
              [
                Combobox.TriggerInput(h, combobox, {
                  className: "w-full",
                  placeholder: "Search regions...",
                }),
                Combobox.Content(h, combobox, {
                  children: [
                    Combobox.Empty(h, combobox, {
                      children: "No regions found",
                    }),
                    Combobox.List(h, combobox, {
                      children: (item: (typeof regions)[number]) =>
                        Combobox.Item(h, combobox, {
                          value: item,
                          children: item.label,
                        }),
                    }),
                  ],
                }),
              ] as View.Children<M>,
          }),
          h.div
            .class("mt-8 flex justify-end gap-2")
            .children(
              close(h, dialog, "secondary", "Cancel"),
              close(h, dialog, "primary", "Create"),
            ),
        ],
      }),
    ],
  });

export const DialogWithDropdownDemo = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      trigger(h, dialog, "Open Form"),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          header(h, dialog, "Resource Actions"),
          Dialog.Description(h, dialog, {
            className: "mb-4 text-kumo-subtle",
            children: "Choose an action for the selected resource.",
          }),
          DropdownMenu.Root(h, {
            children: (menu) => [
              DropdownMenu.Trigger(h, menu, {
                render: untitled(Button(h, { children: "Actions" })),
              }),
              DropdownMenu.Content(h, menu, {
                children: [
                  DropdownMenu.Item(h, menu, { children: "Edit" }),
                  DropdownMenu.Item(h, menu, { children: "Duplicate" }),
                  DropdownMenu.Separator(h, menu),
                  DropdownMenu.Item(h, menu, {
                    variant: "danger",
                    children: "Delete",
                  }),
                ],
              }),
            ],
          }),
          h.div
            .class("mt-8 flex justify-end")
            .children(close(h, dialog, "secondary", "Close")),
        ],
      }),
    ],
  });

const sizes: ReadonlyArray<{
  readonly size: KumoDialogSize;
  readonly label: string;
  readonly width: string;
}> = [
  { size: "sm", label: "Small", width: "288px" },
  { size: "base", label: "Base", width: "384px" },
  { size: "lg", label: "Large", width: "512px" },
  { size: "xl", label: "Extra Large", width: "768px" },
];

const rows = [
  [
    "api-gateway-prod",
    "us-east-1",
    ["text-kumo-success", "Healthy"],
    "12ms",
    "1,234,567",
    "2026-06-23",
  ],
  [
    "worker-analytics",
    "eu-west-1",
    ["text-kumo-warning", "Degraded"],
    "89ms",
    "456,789",
    "2026-06-22",
  ],
] as const;

/**
 * Demonstrates that each dialog size holds its fixed width regardless of
 * content. Each dialog contains a wide table that would previously cause the
 * dialog to stretch beyond its intended size.
 */
export const DialogSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap gap-2").children(
    ...sizes.map(({ size, label, width }) =>
      Dialog.Root(h, {
        key: size,
        children: (dialog) => [
          // React's JSX text and expressions are separate text nodes.
          trigger(h, dialog, [label, " (", width, ")"], "secondary"),
          Dialog.Content(h, dialog, {
            size,
            className: "p-8",
            children: [
              header(h, dialog, `${label} Dialog`),
              Dialog.Description(h, dialog, {
                className: "text-kumo-subtle",
                children: [
                  "This ",
                  h.code.children('size="', size, '"'),
                  " dialog should stay at ",
                  width,
                  " wide regardless of the content below.",
                ],
              }),
              h.div
                .class("mt-4 overflow-auto rounded-md border border-kumo-line")
                .children(
                  h.table
                    .class("w-max text-sm")
                    .children(
                      h.thead
                        .class("bg-kumo-elevated text-left")
                        .children(
                          h.tr.children(
                            ...[
                              "Resource",
                              "Region",
                              "Status",
                              "Latency",
                              "Requests",
                              "Last Deployed",
                            ].map((heading) =>
                              h.th.class("px-3 py-2").children(heading),
                            ),
                          ),
                        ),
                      h.tbody
                        .class("divide-y divide-kumo-hairline")
                        .children(
                          ...rows.map((row) =>
                            h.tr.children(
                              ...row.map((cell) =>
                                typeof cell === "string"
                                  ? h.td.class("px-3 py-2").children(cell)
                                  : h.td
                                      .class(`px-3 py-2 ${cell[0]}`)
                                      .children(cell[1]),
                              ),
                            ),
                          ),
                        ),
                    ),
                ),
              h.div
                .class("mt-6 flex justify-end gap-2")
                .children(close(h, dialog, "secondary", "Close")),
            ],
          }),
        ],
      }),
    ),
  );
