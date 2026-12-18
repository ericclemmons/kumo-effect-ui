// `HomeGrid.tsx` tiles for the overlay, navigation and feedback components.
import {
  Button,
  Dialog,
  DropdownMenu,
  kumoToast,
  LayerDialog,
  Pagination,
  Popover,
  Tabs,
  Text,
  Toasty,
  Tooltip,
  TooltipProvider,
} from "@kumo-effect/kumo";
import { CodeHighlighted } from "@kumo-effect/kumo/code";
import { PlusIcon, TranslateIcon, XIcon } from "@kumo-effect/kumo/icons";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import { CommandPaletteBasicDemo } from "../demos/CommandPaletteDemo.ts";
import { untitled } from "../lib/untitled.ts";

export const DialogTile = <M>(h: Html.H<M>) =>
  Dialog.Root(h, {
    children: (dialog) => [
      Dialog.Trigger(h, dialog, {
        render: untitled(Button(h, { children: "Delete" })),
      }),
      Dialog.Content(h, dialog, {
        className: "p-8",
        children: [
          h.div.class("mb-4 flex items-start justify-between gap-4").children(
            Dialog.Title(h, dialog, {
              className: "text-2xl font-semibold",
              children: "Delete Resource?",
            }),
            Dialog.Close(h, dialog, {
              render: untitled(
                Button(h, {
                  variant: "secondary",
                  shape: "square",
                  icon: XIcon,
                  "aria-label": "Close",
                }),
              ),
            }),
          ),
          Dialog.Description(h, dialog, {
            className: "text-kumo-subtle",
            children:
              "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
          }),
          h.div.class("mt-8 flex justify-end gap-2").children(
            Dialog.Close(h, dialog, {
              render: untitled(
                Button(h, { variant: "secondary", children: "Cancel" }),
              ),
            }),
            Dialog.Close(h, dialog, {
              render: untitled(
                Button(h, { variant: "destructive", children: "Delete" }),
              ),
            }),
          ),
        ],
      }),
    ],
  });

export const TooltipTile = <M>(h: Html.H<M>) =>
  TooltipProvider(h, {
    view: () =>
      h.div.class("flex gap-2").children(
        Tooltip(h, {
          key: "add",
          content: "Add",
          open: true,
          render: untitled(
            Button(h, { shape: "square", icon: PlusIcon, "aria-label": "Add" }),
          ),
        }),
        Tooltip(h, {
          key: "language",
          content: "Change language",
          render: untitled(
            Button(h, {
              shape: "square",
              icon: TranslateIcon,
              "aria-label": "Change language",
            }),
          ),
        }),
      ),
  });

export const DropdownTile = <M>(h: Html.H<M>) =>
  DropdownMenu.Root(h, {
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: untitled(Button(h, { icon: PlusIcon, children: "Add" })),
      }),
      DropdownMenu.Content(h, menu, {
        children: [
          DropdownMenu.Item(h, menu, { children: "Worker" }),
          DropdownMenu.Item(h, menu, { children: "Pages" }),
        ],
      }),
    ],
  });

const kbd = <M>(h: Html.H<M>, key: string) =>
  h.kbd
    .class(
      "min-w-6 rounded-md bg-kumo-base px-1.5 py-1 text-center text-xs font-medium text-kumo-default ring ring-kumo-line",
    )
    .children(key);

export const LayerDialogTile = <M>(h: Html.H<M>) =>
  LayerDialog.Root(h, {
    children: (dialog) => [
      LayerDialog.Trigger(h, dialog, {
        render: untitled(Button(h, { children: "Open dialog" })),
      }),
      LayerDialog.Content(h, dialog, {
        size: "sm",
        children: [
          LayerDialog.Title(h, dialog, { children: "Keyboard shortcuts" }),
          LayerDialog.Description(h, dialog, {
            children: "Search components and jump to a page.",
          }),
          LayerDialog.Body(h, dialog, {
            children: h.div
              .class(
                "flex items-center justify-between gap-4 rounded-lg bg-kumo-elevated px-3 py-2.5",
              )
              .children(
                Text(h, {
                  size: "sm",
                  variant: "secondary",
                  children: "Open command palette",
                }),
                h.span
                  .attr("aria-label", "Command K")
                  .class("flex shrink-0 items-center gap-1")
                  .children(kbd(h, "⌘"), kbd(h, "K")),
              ),
          }),
        ],
      }),
    ],
  });

export const CodeHighlightedTile = <M>(h: Html.H<M>) =>
  CodeHighlighted(h, {
    engine: "javascript",
    lang: "typescript",
    code: `const sum = (a: number, b: number) => {
  return a + b;
};`,
  });

export const TabsTile = <M>(h: Html.H<M>) =>
  Tabs(h, {
    key: "home-tabs",
    tabs: [
      { value: "home", label: "Home" },
      { value: "about", label: "About" },
      { value: "contact", label: "Contact" },
    ],
  });

const ToastMessage = UiSchema.TaggedEnum({ Clicked: {} });

const ToastTriggerButton = Html.component({
  name: "HomeToastTriggerButton",
  model: Schema.Null,
  message: ToastMessage,
}).make({
  init: () => null,
  update: {
    Clicked: ($) =>
      $.send(
        ToastProvider,
        kumoToast.add({
          title: "Toast created",
          description: "This is a toast notification.",
          variant: "warning",
        }),
      ),
  },
  view: (h) =>
    Button(h, { onClick: ToastMessage.Clicked(), children: "Give me a toast" }),
});

export const ToastTile = <M>(h: Html.H<M>) =>
  Toasty(h, { children: ToastTriggerButton(h, {}) });

const PageMessage = UiSchema.TaggedEnum({
  ChangedPage: { page: Schema.Number },
});

const HomePagination = Html.component({
  name: "HomePagination",
  model: Schema.Number,
  message: PageMessage,
}).make({
  init: () => 1,
  update: { ChangedPage: (_$, { page }) => page },
  view: (h, page) =>
    Pagination(h, {
      page,
      perPage: 10,
      totalCount: 100,
      setPage: (page) => PageMessage.ChangedPage({ page }),
      className: "w-auto",
      children: [Pagination.Controls(h)],
    }),
});

export const PaginationTile = <M>(h: Html.H<M>) => HomePagination(h, {});

export const CommandPaletteTile = <M>(h: Html.H<M>) =>
  CommandPaletteBasicDemo(h, {});

export const PopoverTile = <M>(h: Html.H<M>) =>
  Popover.Root(h, {
    children: (popover) => [
      Popover.Trigger(h, popover, {
        render: untitled(Button(h, { children: "Open Popover" })),
      }),
      Popover.Portal(h, popover, {
        children: Popover.Positioner(h, popover, {
          children: Popover.Popup(h, popover, {
            children: [
              Popover.Title(h, popover, { children: "Popover Title" }),
              Popover.Description(h, popover, {
                children: "This is a popover.",
              }),
            ],
          }),
        }),
      }),
    ],
  });
