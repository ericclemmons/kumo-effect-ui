import { Button, Collapsible, Input, Text } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const OpenMessage = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

const openComponent = (
  name: string,
  defaultOpen: boolean,
  view: (h: Html.H<typeof OpenMessage.Type>, open: boolean) => any,
) =>
  Html.component({
    name,
    model: Schema.Struct({ open: Schema.Boolean }),
    message: OpenMessage,
  }).make({
    init: () => ({ open: defaultOpen }),
    update: { ChangedOpen: ($, { open }) => $.evolve({ open }) },
    view: (h, model) => view(h, model.open),
  });

const CollapsibleHero = openComponent("CollapsibleHeroDemo", true, (h, open) =>
  h.div.class("w-full").children(
    Collapsible.Root(h, {
      open,
      onOpenChange: (open) => OpenMessage.ChangedOpen({ open }),
      children: [
        Collapsible.DefaultTrigger(h, { children: "What is Kumo?" }),
        Collapsible.DefaultPanel(h, {
          children: Text(h, {
            children: "Kumo is Cloudflare's new design system.",
          }),
        }),
      ],
    }),
  ),
);

/**
 * Hero demo using DefaultTrigger and DefaultPanel for classic Kumo styling.
 */
export const CollapsibleHeroDemo = <M>(h: Html.H<M>) => CollapsibleHero(h, {});

const CollapsibleBasic = openComponent(
  "CollapsibleBasicDemo",
  false,
  (h, open) =>
    h.div.class("w-full").children(
      Collapsible.Root(h, {
        open,
        onOpenChange: (open) => OpenMessage.ChangedOpen({ open }),
        children: [
          Collapsible.DefaultTrigger(h, { children: "What is Kumo?" }),
          Collapsible.DefaultPanel(h, {
            children: Text(h, {
              children: "Kumo is Cloudflare's new design system.",
            }),
          }),
        ],
      }),
    ),
);

/**
 * Basic usage with default styling components.
 */
export const CollapsibleBasicDemo = <M>(h: Html.H<M>) =>
  CollapsibleBasic(h, {});

const MultipleMessage = UiSchema.TaggedEnum({
  ChangedOpen: {
    item: Schema.Literals(["open1", "open2", "open3"]),
    open: Schema.Boolean,
  },
});

const CollapsibleMultiple = Html.component({
  name: "CollapsibleMultipleDemo",
  model: Schema.Struct({
    open1: Schema.Boolean,
    open2: Schema.Boolean,
    open3: Schema.Boolean,
  }),
  message: MultipleMessage,
}).make({
  init: () => ({ open1: false, open2: false, open3: false }),
  update: { ChangedOpen: ($, { item, open }) => $.evolve({ [item]: open }) },
  view: (h, model) =>
    h.div.class("w-full space-y-2").children(
      Collapsible.Root(h, {
        key: "open1",
        open: model.open1,
        onOpenChange: (open) =>
          MultipleMessage.ChangedOpen({ item: "open1", open }),
        children: [
          Collapsible.DefaultTrigger(h, { children: "What is Kumo?" }),
          Collapsible.DefaultPanel(h, {
            children: Text(h, {
              children: "Kumo is Cloudflare's new design system.",
            }),
          }),
        ],
      }),
      Collapsible.Root(h, {
        key: "open2",
        open: model.open2,
        onOpenChange: (open) =>
          MultipleMessage.ChangedOpen({ item: "open2", open }),
        children: [
          Collapsible.DefaultTrigger(h, { children: "How do I use it?" }),
          Collapsible.DefaultPanel(h, {
            children: Text(h, {
              children:
                "Install the components and import them into your project.",
            }),
          }),
        ],
      }),
      Collapsible.Root(h, {
        key: "open3",
        open: model.open3,
        onOpenChange: (open) =>
          MultipleMessage.ChangedOpen({ item: "open3", open }),
        children: [
          Collapsible.DefaultTrigger(h, { children: "Is it open source?" }),
          Collapsible.DefaultPanel(h, {
            children: Text(h, {
              children: "Check the repository for license information.",
            }),
          }),
        ],
      }),
    ),
});

/**
 * Multiple independent collapsibles.
 */
export const CollapsibleMultipleDemo = <M>(h: Html.H<M>) =>
  CollapsibleMultiple(h, {});

const CollapsibleCustomTrigger = openComponent(
  "CollapsibleCustomTriggerDemo",
  false,
  (h, open) =>
    h.div.class("w-full").children(
      Collapsible.Root(h, {
        open,
        onOpenChange: (open) => OpenMessage.ChangedOpen({ open }),
        children: [
          Collapsible.Trigger(h, {
            render: Button(h, { variant: "secondary", size: "sm" }),
            children: open ? "Hide details" : "Show details",
          }),
          Collapsible.Panel(h, {
            className: "mt-3 rounded-lg bg-kumo-tint p-4",
            children: Text(h, {
              children:
                "This panel uses custom styling instead of the default border-left accent.",
            }),
          }),
        ],
      }),
    ),
);

/**
 * Custom trigger using the render prop for full control.
 */
export const CollapsibleCustomTriggerDemo = <M>(h: Html.H<M>) =>
  CollapsibleCustomTrigger(h, {});

const CollapsibleKeepMounted = openComponent(
  "CollapsibleKeepMountedDemo",
  true,
  (h, open) =>
    h.div.class("w-full space-y-4").children(
      Collapsible.Root(h, {
        open,
        onOpenChange: (open) => OpenMessage.ChangedOpen({ open }),
        children: [
          Collapsible.DefaultTrigger(h, { children: "Edit details" }),
          Collapsible.DefaultPanel(h, {
            keepMounted: true,
            children: [
              Text(h, {
                children:
                  "Type something below, then collapse and re-open — your input is preserved because the panel stays mounted.",
              }),
              Input(h, { label: "Name", placeholder: "Type here…" }),
            ],
          }),
        ],
      }),
    ),
);

/**
 * Keep the panel mounted in the DOM when closed to preserve internal state like form inputs.
 */
export const CollapsibleKeepMountedDemo = <M>(h: Html.H<M>) =>
  CollapsibleKeepMounted(h, {});

const CollapsibleForm = openComponent("CollapsibleFormDemo", true, (h, open) =>
  h.div.class("w-full").children(
    Collapsible.Root(h, {
      open,
      onOpenChange: (open) => OpenMessage.ChangedOpen({ open }),
      children: [
        Collapsible.DefaultTrigger(h, { children: "Contact settings" }),
        Collapsible.DefaultPanel(h, {
          children: h.form
            .class("flex max-w-sm flex-col gap-4")
            .on("submit", () => undefined, { preventDefault: "always" })
            .children(
              Input(h, {
                label: "Email",
                placeholder: "user@example.com",
                type: "email",
              }),
              Input(h, {
                label: "Team name",
                placeholder: "Design engineering",
              }),
              Button(h, { type: "submit", children: "Save settings" }),
            ),
        }),
      ],
    }),
  ),
);

/**
 * Form controls inside DefaultPanel for testing focus ring clipping.
 */
export const CollapsibleFormDemo = <M>(h: Html.H<M>) => CollapsibleForm(h, {});

const accordionItems = [
  {
    title: "What is Kumo?",
    content:
      "Kumo is Cloudflare's new design system built on Base UI and Tailwind CSS v4.",
  },
  {
    title: "How do I install it?",
    content:
      "Run `npm install @cloudflare/kumo` and import the components you need.",
  },
  {
    title: "Is it accessible?",
    content:
      "Yes! Kumo is built on Base UI which provides excellent accessibility out of the box.",
  },
];

const AccordionMessage = UiSchema.TaggedEnum({
  ChangedActiveIndex: { activeIndex: Schema.NullOr(Schema.Number) },
});

const CollapsibleAccordion = Html.component({
  name: "CollapsibleAccordionDemo",
  model: Schema.Struct({ activeIndex: Schema.NullOr(Schema.Number) }),
  message: AccordionMessage,
}).make({
  init: () => ({ activeIndex: 0 }),
  update: {
    ChangedActiveIndex: ($, { activeIndex }) => $.evolve({ activeIndex }),
  },
  view: (h, model) =>
    h.div.class("w-full space-y-2").children(
      ...accordionItems.map((item, i) =>
        Collapsible.Root(h, {
          key: String(i),
          open: model.activeIndex === i,
          onOpenChange: (open) =>
            AccordionMessage.ChangedActiveIndex({
              activeIndex: open ? i : null,
            }),
          children: [
            Collapsible.DefaultTrigger(h, { children: item.title }),
            Collapsible.DefaultPanel(h, {
              children: Text(h, { children: item.content }),
            }),
          ],
        }),
      ),
    ),
});

/**
 * Accordion pattern where only one item can be open at a time.
 */
export const CollapsibleAccordionDemo = <M>(h: Html.H<M>) =>
  CollapsibleAccordion(h, {});
