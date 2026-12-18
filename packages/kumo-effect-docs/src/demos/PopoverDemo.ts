import {
  Button,
  type Children,
  Popover,
  type PopoverParts,
} from "@kumo-effect/kumo";
import { BellIcon, DotsThreeIcon } from "@kumo-effect/kumo/icons";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Positioning } from "effect/ui/kit";
import { untitled } from "../lib/untitled.ts";

/** React's `Popover.Portal > Popover.Positioner > Popover.Popup`. */
const popup = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: { readonly className?: string; readonly children: Children<M> },
) =>
  Popover.Portal(h, popover, {
    children: Popover.Positioner(h, popover, {
      children: Popover.Popup(h, popover, props),
    }),
  });

export const PopoverHeroDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(
          Button(h, {
            shape: "square",
            icon: BellIcon,
            "aria-label": "Notifications",
          }),
        ),
      }),
      popup(h, popover, {
        children: [
          Popover.Arrow(h, popover),
          Popover.Title(h, popover, { children: "Notifications" }),
          Popover.Description(h, popover, {
            children: "You are all caught up. Good job!",
          }),
        ],
      }),
    ],
  });

export const PopoverBasicDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(Button(h, { children: "Open Popover" })),
      }),
      popup(h, popover, {
        children: [
          Popover.Arrow(h, popover),
          Popover.Title(h, popover, { children: "Popover Title" }),
          Popover.Description(h, popover, {
            children: "This is a basic popover with a title and description.",
          }),
        ],
      }),
    ],
  });

export const PopoverLegacyContentDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(
          Button(h, { variant: "secondary", children: "Open legacy Content" }),
        ),
      }),
      Popover.Content(h, popover, {
        className: "w-72",
        children: [
          Popover.Title(h, popover, { children: "Compatibility mode" }),
          Popover.Description(h, popover, {
            children:
              "This legacy wrapper fades in without scaling or transforming.",
          }),
        ],
      }),
    ],
  });

const scrollList = <M>(
  h: Html.H<M>,
  label: string,
  className: string,
  rows: ReadonlyArray<string>,
) =>
  h.div
    .attrs({ "aria-label": label, tabindex: "0" })
    .class(className)
    .children(
      ...rows.map((row) =>
        h.div
          .class("border-b border-kumo-hairline px-3 py-2 last:border-b-0")
          .children(row),
      ),
    );

export const PopoverOverflowDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(
          Button(h, {
            variant: "secondary",
            children: "Open scrollable Popover",
          }),
        ),
      }),
      popup(h, popover, {
        className: "w-72",
        children: [
          Popover.Arrow(h, popover),
          Popover.Title(h, popover, { children: "Recent notifications" }),
          Popover.Description(h, popover, {
            children:
              "The list scrolls while the heading and arrow stay in place.",
          }),
          scrollList(
            h,
            "Recent notifications",
            "mt-3 max-h-40 overflow-y-auto rounded-md border border-kumo-hairline outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand",
            Array.from(
              { length: 10 },
              (_, index) => `Notification ${index + 1}`,
            ),
          ),
        ],
      }),
    ],
  });

export const PopoverCssVariablesDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(Button(h, { children: "Open tall Popover" })),
      }),
      popup(h, popover, {
        className: "h-80 max-h-[var(--available-height)] w-72",
        children: [
          Popover.Arrow(h, popover),
          Popover.Title(h, popover, { children: "Available-height popup" }),
          Popover.Description(h, popover, {
            children:
              "The popup is 320px tall unless the viewport provides less space.",
          }),
          scrollList(
            h,
            "Popover rows",
            "mt-3 min-h-0 flex-1 overflow-y-auto rounded-md border border-kumo-hairline outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand",
            Array.from({ length: 12 }, (_, index) => `Row ${index + 1}`),
          ),
        ],
      }),
    ],
  });

export const PopoverWithCloseDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(Button(h, { children: "Open Settings" })),
      }),
      popup(h, popover, {
        children: [
          Popover.Arrow(h, popover),
          Popover.Title(h, popover, { children: "Settings" }),
          Popover.Description(h, popover, {
            children: "Configure your preferences below.",
          }),
          h.div.class("mt-3").children(
            Popover.Close(h, popover, {
              render: untitled(
                Button(h, {
                  variant: "secondary",
                  size: "sm",
                  children: "Close",
                }),
              ),
            }),
          ),
        ],
      }),
    ],
  });

const positionedPopover = <M>(
  h: Html.H<M>,
  side: "top" | "bottom" | "left" | "right",
  label: string,
  description: string,
) =>
  Popover.Root(h, {
    key: side,
    side,
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(Button(h, { variant: "secondary", children: label })),
      }),
      popup(h, popover, {
        children: [
          Popover.Arrow(h, popover),
          Popover.Title(h, popover, { children: label }),
          Popover.Description(h, popover, { children: description }),
        ],
      }),
    ],
  });

export const PopoverPositionDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-wrap gap-4")
    .children(
      positionedPopover(h, "bottom", "Bottom", "Popover on bottom (default)."),
      positionedPopover(h, "top", "Top", "Popover on top."),
      positionedPopover(h, "left", "Left", "Popover on left."),
      positionedPopover(h, "right", "Right", "Popover on right."),
    );

export const PopoverCustomContentDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(Button(h, { children: "User Profile" })),
      }),
      popup(h, popover, {
        className: "w-64",
        children: [
          Popover.Arrow(h, popover),
          h.div
            .class("flex items-center gap-3")
            .children(
              h.div.class("size-10 rounded-full bg-kumo-recessed"),
              h.div.children(
                Popover.Title(h, popover, { children: "Jane Doe" }),
                h.p
                  .class("text-sm text-kumo-subtle")
                  .children("jane@example.com"),
              ),
            ),
          h.div
            .class("mt-3 flex gap-2 border-t border-kumo-hairline pt-3")
            .children(
              Button(h, {
                variant: "secondary",
                size: "sm",
                className: "flex-1",
                children: "Profile",
              }),
              Popover.Close(h, popover, {
                render: untitled(
                  Button(h, {
                    variant: "ghost",
                    size: "sm",
                    className: "flex-1",
                    children: "Sign Out",
                  }),
                ),
              }),
            ),
        ],
      }),
    ],
  });

export const PopoverOpenOnHoverDemo = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        openOnHover: true,
        delay: 200,
        render: untitled(
          Button(h, { variant: "secondary", children: "Hover Me" }),
        ),
      }),
      popup(h, popover, {
        children: [
          Popover.Arrow(h, popover),
          Popover.Title(h, popover, { children: "Hover Triggered" }),
          Popover.Description(h, popover, {
            children:
              "This popover opens on hover with a 200ms delay. It can still contain interactive content like buttons and links.",
          }),
          h.div.class("mt-3").children(
            Popover.Close(h, popover, {
              render: untitled(
                Button(h, {
                  variant: "secondary",
                  size: "sm",
                  children: "Got it",
                }),
              ),
            }),
          ),
        ],
      }),
    ],
  });

const rows = [
  { id: "1", name: "api-gateway", status: "Active" },
  { id: "2", name: "auth-service", status: "Active" },
  { id: "3", name: "worker-prod", status: "Paused" },
];

const VirtualAnchorMessage = UiSchema.TaggedEnum({
  SelectedRow: { id: Schema.String, rect: Positioning.Rect },
  ClosedPopover: {},
});

/** React's `handleEdit`: a click on the row's button reports the row's rect. */
const MeasureRowOnClick = Mount.makeStream(
  "PopoverDemoMeasureRowOnClick",
  { args: {} },
  (row: HTMLElement) =>
    Stream.callback<Positioning.Rect>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const onClick = (event: Event) => {
            if (!(event.target as Element).closest("button")) return;
            const { x, y, width, height } = row.getBoundingClientRect();
            Queue.offerUnsafe(queue, { x, y, width, height });
          };
          row.addEventListener("click", onClick);
          return onClick;
        }),
        (onClick) =>
          Effect.sync(() => row.removeEventListener("click", onClick)),
      ),
    ),
);

const PopoverVirtualAnchor = Html.component({
  name: "PopoverVirtualAnchorDemo",
  model: Schema.Struct({
    selectedRow: Schema.NullOr(Schema.String),
    anchorRect: Schema.NullOr(Positioning.Rect),
  }),
  message: VirtualAnchorMessage,
}).make({
  init: () => ({ selectedRow: null, anchorRect: null }),
  update: {
    SelectedRow: ($, { id, rect }) =>
      $.evolve({ selectedRow: id, anchorRect: rect }),
    ClosedPopover: ($) => $.evolve({ selectedRow: null }),
  },
  view: (h, { selectedRow, anchorRect }) =>
    h.div.class("w-full").children(
      h.div
        .class("overflow-hidden rounded-lg border border-kumo-hairline")
        .children(
          h.table.class("w-full text-sm").children(
            h.thead
              .class("bg-kumo-elevated")
              .children(
                h.tr.children(
                  h.th
                    .class("px-4 py-2 text-left font-medium")
                    .children("Name"),
                  h.th
                    .class("px-4 py-2 text-left font-medium")
                    .children("Status"),
                  h.th.class("w-12 px-4 py-2"),
                ),
              ),
            h.tbody.class("divide-y divide-kumo-hairline").children(
              ...rows.map((row) =>
                h.tr
                  .onMount(
                    MeasureRowOnClick({}).pipe(
                      Mount.map((rect) =>
                        VirtualAnchorMessage.SelectedRow({ id: row.id, rect }),
                      ),
                    ),
                  )
                  .class(
                    selectedRow === row.id
                      ? "bg-kumo-recessed"
                      : "bg-kumo-base",
                  )
                  .children(
                    h.td.class("px-4 py-2 font-mono").children(row.name),
                    h.td
                      .class("px-4 py-2 text-kumo-subtle")
                      .children(row.status),
                    h.td.class("px-4 py-2").children(
                      Button(h, {
                        size: "xs",
                        variant: "ghost",
                        shape: "square",
                        icon: DotsThreeIcon,
                        "aria-label": `Actions for ${row.name}`,
                      }),
                    ),
                  ),
              ),
            ),
          ),
        ),
      Popover.Root(h, {
        open: selectedRow !== null,
        ...(anchorRect !== null ? { anchor: anchorRect } : {}),
        onOpenChange: (open) =>
          open ? undefined : VirtualAnchorMessage.ClosedPopover(),
        side: "left",
        children: (popover) => [
          popup(h, popover, {
            children: [
              Popover.Arrow(h, popover),
              Popover.Title(h, popover, {
                children: [
                  "Edit ",
                  rows.find((r) => r.id === selectedRow)?.name ?? "",
                ],
              }),
              Popover.Description(h, popover, {
                children:
                  "The popover anchors to the selected row, not the icon button.",
              }),
              h.div.class("mt-3").children(
                Popover.Close(h, popover, {
                  render: untitled(
                    Button(h, {
                      size: "sm",
                      variant: "secondary",
                      children: "Close",
                    }),
                  ),
                }),
              ),
            ],
          }),
        ],
      }),
    ),
});

/** Popover anchored to a virtual element instead of a trigger. */
export const PopoverVirtualAnchorDemo = <M>(h: Html.H<M>) =>
  PopoverVirtualAnchor(h, {});
