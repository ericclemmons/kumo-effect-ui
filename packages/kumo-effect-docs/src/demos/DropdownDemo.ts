import { Button, DropdownMenu, Icon } from "@kumo-effect/kumo";
import {
  ArrowsClockwiseIcon,
  CopyIcon,
  CreditCardIcon,
  GearIcon,
  MoonIcon,
  PencilSimpleIcon,
  PlusIcon,
  SignOutIcon,
  TrashIcon,
  UserIcon,
} from "@kumo-effect/kumo/icons";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { untitled } from "../lib/untitled.ts";

export const DropdownBasicDemo = <M>(h: Html.H<M>) =>
  DropdownMenu.Root(h, {
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: untitled(Button(h, { icon: PlusIcon, children: "Add" })),
      }),
      DropdownMenu.Content(h, menu, {
        children: [
          DropdownMenu.Item(h, menu, { children: "Worker" }),
          DropdownMenu.Item(h, menu, { children: "Pages" }),
          DropdownMenu.Item(h, menu, { children: "KV Namespace" }),
        ],
      }),
    ],
  });

const CheckboxMessage = UiSchema.TaggedEnum({
  ChangedChecked: {
    item: Schema.Literals(["showSidebar", "showLineNumbers", "wordWrap"]),
    checked: Schema.Boolean,
  },
});

const DropdownCheckbox = Html.component({
  name: "DropdownCheckboxDemo",
  model: Schema.Struct({
    showSidebar: Schema.Boolean,
    showLineNumbers: Schema.Boolean,
    wordWrap: Schema.Boolean,
  }),
  message: CheckboxMessage,
}).make({
  init: () => ({ showSidebar: true, showLineNumbers: false, wordWrap: true }),
  update: {
    ChangedChecked: ($, { item, checked }) => $.evolve({ [item]: checked }),
  },
  view: (h, model) =>
    DropdownMenu.Root(h, {
      children: (menu) => [
        DropdownMenu.Trigger(h, menu, {
          render: untitled(Button(h, { children: "View Options" })),
        }),
        DropdownMenu.Content(h, menu, {
          children: [
            DropdownMenu.Group(h, menu, {
              children: () => [
                DropdownMenu.Label(h, menu, { children: "Display" }),
                DropdownMenu.CheckboxItem(h, menu, {
                  checked: model.showSidebar,
                  onCheckedChange: (checked) =>
                    CheckboxMessage.ChangedChecked({
                      item: "showSidebar",
                      checked,
                    }),
                  children: "Show sidebar",
                }),
                DropdownMenu.CheckboxItem(h, menu, {
                  checked: model.showLineNumbers,
                  onCheckedChange: (checked) =>
                    CheckboxMessage.ChangedChecked({
                      item: "showLineNumbers",
                      checked,
                    }),
                  children: "Show line numbers",
                }),
                DropdownMenu.CheckboxItem(h, menu, {
                  checked: model.wordWrap,
                  onCheckedChange: (checked) =>
                    CheckboxMessage.ChangedChecked({
                      item: "wordWrap",
                      checked,
                    }),
                  children: "Word wrap",
                }),
              ],
            }),
          ],
        }),
      ],
    }),
});

export const DropdownCheckboxDemo = <M>(h: Html.H<M>) =>
  DropdownCheckbox(h, {});

export const DropdownNestedDemo = <M>(h: Html.H<M>) =>
  DropdownMenu.Root(h, {
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: untitled(Button(h, { icon: UserIcon, children: "Account" })),
      }),
      DropdownMenu.Content(h, menu, {
        children: [
          DropdownMenu.Item(h, menu, { icon: UserIcon, children: "Profile" }),
          DropdownMenu.Item(h, menu, {
            icon: CreditCardIcon,
            children: "Billing",
          }),
          DropdownMenu.Item(h, menu, { icon: MoonIcon, children: "Dark mode" }),
          // TODO(dropdown): DropdownMenu.Sub / SubTrigger / SubContent are not
          // ported. React renders a "Language" submenu (GlobeIcon) with a
          // RadioGroup of 10 languages (value "en"), then a "Set Timezone"
          // submenu (duotone ClockIcon) with a RadioGroup of 7 timezones
          // (value "America/Los_Angeles"), each item with a RadioItemIndicator.
          DropdownMenu.Separator(h, menu),
          DropdownMenu.Item(h, menu, {
            icon: SignOutIcon,
            variant: "danger",
            children: "Log out",
          }),
        ],
      }),
    ],
  });

/**
 * Items without an icon are inset automatically when another item in the same
 * menu has one, so their text lines up.
 */
export const DropdownInsetDemo = <M>(h: Html.H<M>) =>
  DropdownMenu.Root(h, {
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: untitled(Button(h, { children: "Edit" })),
      }),
      DropdownMenu.Content(h, menu, {
        children: [
          DropdownMenu.Item(h, menu, {
            icon: PencilSimpleIcon,
            children: "Rename",
          }),
          DropdownMenu.Item(h, menu, { icon: CopyIcon, children: "Duplicate" }),
          DropdownMenu.Separator(h, menu),
          DropdownMenu.Item(h, menu, { children: "Move to folder" }),
          DropdownMenu.Item(h, menu, { children: "Add to favorites" }),
          DropdownMenu.Separator(h, menu),
          DropdownMenu.Item(h, menu, {
            icon: TrashIcon,
            variant: "danger",
            children: "Delete",
          }),
        ],
      }),
    ],
  });

const OnClickMessage = UiSchema.TaggedEnum({
  PickedAction: { action: Schema.String },
});

const DropdownOnClick = Html.component({
  name: "DropdownOnClickDemo",
  model: Schema.Struct({ lastAction: Schema.NullOr(Schema.String) }),
  message: OnClickMessage,
}).make({
  init: () => ({ lastAction: null }),
  update: {
    PickedAction: ($, { action }) => $.evolve({ lastAction: action }),
  },
  view: (h, { lastAction }) =>
    h.div.class("flex flex-col items-start gap-2").children(
      DropdownMenu.Root(h, {
        children: (menu) => [
          DropdownMenu.Trigger(h, menu, {
            render: untitled(Button(h, { children: "Actions" })),
          }),
          DropdownMenu.Content(h, menu, {
            children: [
              DropdownMenu.Item(h, menu, {
                icon: CopyIcon,
                onClick: OnClickMessage.PickedAction({ action: "Duplicated" }),
                children: "Duplicate",
              }),
              DropdownMenu.Item(h, menu, {
                icon: PencilSimpleIcon,
                onClick: OnClickMessage.PickedAction({ action: "Renamed" }),
                children: "Rename",
              }),
              DropdownMenu.Item(h, menu, {
                icon: Icon(h, ArrowsClockwiseIcon, {
                  className: "animate-spin",
                }),
                onClick: OnClickMessage.PickedAction({ action: "Refreshed" }),
                children: "Refresh",
              }),
              DropdownMenu.Separator(h, menu),
              DropdownMenu.Item(h, menu, {
                icon: TrashIcon,
                variant: "danger",
                onClick: OnClickMessage.PickedAction({ action: "Deleted" }),
                children: "Delete",
              }),
            ],
          }),
        ],
      }),
      lastAction
        ? h.p
            .class("text-sm text-kumo-subtle")
            .children(
              "Last action: ",
              h.span.class("text-kumo-default").children(lastAction),
            )
        : null,
    ),
});

/**
 * Use `onClick` on `DropdownMenu.Item` to handle item actions.
 * Each item receives a standard React mouse event handler.
 */
export const DropdownOnClickDemo = <M>(h: Html.H<M>) => DropdownOnClick(h, {});

/**
 * Demonstrates using the render prop with children to compose a custom trigger
 * that contains other elements. The render prop provides the trigger element,
 * while children are rendered inside it.
 */
export const DropdownAvatarTriggerDemo = <M>(h: Html.H<M>) =>
  DropdownMenu.Root(h, {
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: h.button
          .attr("type", "button")
          .class("rounded-full")
          .children(
            h.span
              .class(
                "flex h-8 w-8 items-center justify-center rounded-full bg-kumo-brand text-sm font-medium text-white",
              )
              .children("MR"),
          ),
      }),
      DropdownMenu.Content(h, menu, {
        children: [
          DropdownMenu.Item(h, menu, { icon: UserIcon, children: "Profile" }),
          DropdownMenu.Item(h, menu, { icon: GearIcon, children: "Settings" }),
          DropdownMenu.Separator(h, menu),
          DropdownMenu.Item(h, menu, {
            icon: SignOutIcon,
            variant: "danger",
            children: "Log out",
          }),
        ],
      }),
    ],
  });

/**
 * A dropdown with a very long list of items to demonstrate the max-height
 * behavior — the content scrolls when it exceeds available viewport space.
 */
export const DropdownLongListDemo = <M>(h: Html.H<M>) =>
  DropdownMenu.Root(h, {
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: untitled(Button(h, { children: "Open long list" })),
      }),
      DropdownMenu.Content(h, menu, {
        children: Array.from({ length: 30 }, (_, i) =>
          DropdownMenu.Item(h, menu, { children: `Option ${i + 1}` }),
        ),
      }),
    ],
  });

/**
 * Demonstrates the new LinkItem component for navigation links.
 * Use LinkItem instead of Item with href for cleaner, more semantic links.
 */
export const DropdownLinkItemDemo = <M>(h: Html.H<M>) =>
  DropdownMenu.Root(h, {
    children: (menu) => [
      DropdownMenu.Trigger(h, menu, {
        render: untitled(Button(h, { children: "Resources" })),
      }),
      DropdownMenu.Content(h, menu, {
        children: [
          // TODO(dropdown): DropdownMenu.LinkItem is not ported. React renders
          // LinkItem href="/settings" icon={GearIcon} "Settings" and
          // LinkItem href="/docs" icon={BookOpenIcon} "Documentation".
          DropdownMenu.Separator(h, menu),
          // TODO(dropdown): LinkItem href="https://developers.cloudflare.com"
          // target="_blank" icon={ArrowSquareOutIcon} "Developer Docs".
        ],
      }),
    ],
  });
