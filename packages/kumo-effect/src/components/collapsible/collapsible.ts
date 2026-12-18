import { Schema } from "effect";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Collapsible as KitCollapsible } from "effect/ui/kit";
import { CaretDownIcon } from "../../icons/phosphor/CaretDown.ts";
import { Icon } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import {
  type Children,
  type PassThroughAttributes,
  passThrough,
} from "../../utils/props.ts";

export const KUMO_COLLAPSIBLE_VARIANTS = {} as const;
export const KUMO_COLLAPSIBLE_DEFAULT_VARIANTS = {} as const;
export interface KumoCollapsibleVariantsProps {}

export function collapsibleVariants(_props: KumoCollapsibleVariantsProps = {}) {
  return cn();
}

const DEFAULT_PANEL_CLASSES =
  "h-[var(--collapsible-panel-height)] overflow-hidden transition-[height,opacity] duration-100 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 [&[hidden]:not([hidden='until-found'])]:hidden";

const DEFAULT_TRIGGER_CLASSES = cn(
  // Defensive resets to prevent global button styles from polluting the trigger
  "m-0 border-none bg-transparent p-0 shadow-none",
  "flex cursor-pointer items-center gap-1 text-base font-medium text-kumo-default select-none",
);

// Kumo's compound parts become items: a Root renders each in order, with the
// item's content in a slot of the stateful component.
const MAX_ITEMS = 16;
const slotNames = Array.from(
  { length: MAX_ITEMS },
  (_, i) => `s${i}`,
) as unknown as readonly ["s0"];

const Item = Schema.Struct({
  kind: Schema.Literals([
    "trigger",
    "default-trigger",
    "panel",
    "default-panel",
    "content",
  ]),
  className: Schema.optional(Schema.String),
  /** The trigger takes a `render` element's attributes; `className` is already merged. */
  rendered: Schema.optional(Schema.Boolean),
  attrs: Schema.Record(Schema.String, Schema.UndefinedOr(Schema.String)),
  keepMounted: Schema.optional(Schema.Boolean),
  hiddenUntilFound: Schema.optional(Schema.Boolean),
});
type Item = typeof Item.Type;

const Message = UiSchema.TaggedEnum({ Toggled: { open: Schema.Boolean } });
const Events = UiSchema.TaggedEnum({ OpenChanged: { open: Schema.Boolean } });

/**
 * The stateful Collapsible.Root: holds `open` when uncontrolled and draws the
 * parts with the kit's headless `Collapsible` (ARIA, data attributes, panel
 * size variables for the height transition, find-in-page).
 */
export const CollapsibleRootComponent = Html.component({
  name: "Collapsible",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
    disabled: Schema.Boolean,
    className: Schema.optional(Schema.String),
    attrs: Schema.Record(Schema.String, Schema.UndefinedOr(Schema.String)),
    items: Schema.Array(Item),
  }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
  events: Events,
  slots: slotNames,
}).make({
  init: ($) => ({ open: $.props.open ?? $.props.defaultOpen }),
  update: {
    Toggled: ($, { open }) =>
      ($.props.open === undefined ? $.evolve({ open }) : $).emit(
        Events.OpenChanged({ open }),
      ),
  },
  view: (h, model) => {
    const p = h.props;
    const open = p.open ?? model.open;
    const panelItem = p.items.find(
      (item) => item.kind === "panel" || item.kind === "default-panel",
    );
    const slot = (i: number) => (h.slots as Record<string, any>)[`s${i}`];
    return KitCollapsible(h, {
      props: {
        open,
        disabled: p.disabled,
        ...(panelItem?.keepMounted !== undefined
          ? { keepMounted: panelItem.keepMounted }
          : {}),
        ...(panelItem?.hiddenUntilFound !== undefined
          ? { hiddenUntilFound: panelItem.hiddenUntilFound }
          : {}),
      },
      onEmit: {
        Toggled: ({ open }) => Message.Toggled({ open }),
        Settled: () => undefined,
      },
      view: restartScopedKeys(h, (c) => {
        const render = (item: Item, i: number): any => {
          switch (item.kind) {
            case "trigger":
              return c
                .trigger(
                  h.button
                    .attrs({
                      ...item.attrs,
                      tabindex: "0",
                      "data-kumo-component": "Collapsible",
                      "data-kumo-part": "trigger",
                    })
                    .class(
                      item.rendered
                        ? (item.className ?? "")
                        : cn("cursor-pointer", item.className),
                    ),
                )
                .children(
                  // A Kumo Button render element draws the trigger's children
                  // in its own `<span class="contents">`.
                  item.attrs["data-kumo-component"] === "Button"
                    ? h.span.class("contents").children(slot(i))
                    : slot(i),
                );
            case "default-trigger":
              return c
                .trigger(
                  h.button
                    .attrs({
                      tabindex: "0",
                      "data-kumo-component": "Collapsible",
                      "data-kumo-part": "default-trigger",
                    })
                    .class(cn(DEFAULT_TRIGGER_CLASSES, item.className)),
                )
                .children(
                  h.span.children(slot(i)),
                  h.span
                    .class("inline-grid w-4 shrink-0 place-items-center")
                    .children(
                      Icon(h, CaretDownIcon, {
                        size: 12,
                        weight: "bold",
                        className:
                          "block size-3 origin-center transition-transform duration-100 ease-out [[data-panel-open]_&]:rotate-180",
                      }).attr("aria-hidden", "true"),
                    ),
                );
            case "panel":
              return c
                .panel(h.div.attrs(item.attrs).class(item.className))
                ?.children(slot(i));
            case "default-panel":
              return c
                .panel(
                  h.div
                    .attrs(item.attrs)
                    .class(cn(DEFAULT_PANEL_CLASSES, item.className)),
                )
                ?.children(
                  h.div
                    .class(
                      "my-2 space-y-4 border-l-2 border-kumo-fill py-1 pr-1 pl-4",
                    )
                    .children(slot(i)),
                );
            case "content":
              return slot(i);
          }
        };
        return c
          .root(h.div.attrs(p.attrs).class(p.className))
          .children(...p.items.map(render));
      }),
    });
  },
});

// A part, as Collapsible.Trigger/Panel return it, for the Root to place.
type CollapsibleChildren<M> =
  | Children<M>
  | CollapsiblePart<M>
  | ReadonlyArray<CollapsibleChildren<M>>;

class CollapsiblePart<M> {
  constructor(
    readonly item: Item,
    readonly children: Children<M> | undefined,
  ) {}
}

const partOf = <M>(
  kind: Item["kind"],
  props: CollapsiblePartProps<M> & CollapsiblePanelProps,
) => {
  // Base UI merges a `render` element's props under the part's, classes through `cn`.
  const { class: renderClass, ...renderAttrs } =
    ((props.render as any)?.elementAttrs as
      | Record<string, string>
      | undefined) ?? {};
  const className = props.render
    ? cn(renderClass, "cursor-pointer", props.className)
    : props.className;
  return new CollapsiblePart<M>(
    {
      kind,
      ...(className !== undefined ? { className } : {}),
      ...(props.render ? { rendered: true } : {}),
      attrs: { ...renderAttrs, ...passThrough(props) },
      ...(props.keepMounted !== undefined
        ? { keepMounted: props.keepMounted }
        : {}),
      ...(props.hiddenUntilFound !== undefined
        ? { hiddenUntilFound: props.hiddenUntilFound }
        : {}),
    },
    props.children,
  );
};

export interface CollapsiblePartProps<M> extends PassThroughAttributes {
  readonly className?: string | undefined;
  readonly id?: string | undefined;
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
  readonly children?: Children<M> | undefined;
  /** Element whose attributes and classes the trigger takes, such as `Button(h, {...})`. */
  readonly render?: View.PartTarget<"button"> | undefined;
}

export interface CollapsiblePanelProps {
  /** Keep the closed panel in the page with `hidden`. */
  readonly keepMounted?: boolean | undefined;
  /** Keep the closed panel searchable by find-in-page. */
  readonly hiddenUntilFound?: boolean | undefined;
}

/** Collapsible.Root props. Mirrors Base UI's `Collapsible.Root` as Kumo wraps it. */
export interface CollapsibleRootProps<M> extends PassThroughAttributes {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  /** Message for the requested open state. */
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
  readonly id?: string | undefined;
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
  /** `Collapsible.Trigger`/`DefaultTrigger`/`Panel`/`DefaultPanel` and other content. */
  readonly children?: CollapsibleChildren<M> | undefined;
  /** Identity among sibling Collapsibles (an accordion's items). */
  readonly key?: string | undefined;
}

/**
 * Root that manages collapsible state.
 *
 * ```ts
 * Collapsible.Root(h, {
 *   open: model.open,
 *   onOpenChange: (open) => Msg.ToggledDetails({ open }),
 *   children: [
 *     Collapsible.DefaultTrigger(h, { children: "Show details" }),
 *     Collapsible.DefaultPanel(h, { children: Text(h, { children: "Content" }) }),
 *   ],
 * })
 * ```
 */
const CollapsibleRoot = <M>(h: Html.H<M>, props: CollapsibleRootProps<M>) => {
  const flat = ([] as Array<unknown>)
    .concat(props.children ?? [])
    .flat(Infinity as 1);
  if (flat.length > MAX_ITEMS)
    throw new Error(`Collapsible.Root takes at most ${MAX_ITEMS} children`);
  const items: Array<Item> = [];
  const slots: Record<string, unknown> = {};
  flat.forEach((child, i) => {
    if (child instanceof CollapsiblePart) {
      items.push(child.item);
      slots[`s${i}`] = child.children ?? null;
    } else {
      items.push({ kind: "content", attrs: {} });
      slots[`s${i}`] = child;
    }
  });
  return CollapsibleRootComponent(h, {
    key: props.key ?? scopedKey(h, "collapsible", "collapsible"),
    props: {
      ...(props.open !== undefined ? { open: props.open } : {}),
      defaultOpen: props.defaultOpen ?? false,
      disabled: props.disabled ?? false,
      ...(props.className !== undefined ? { className: props.className } : {}),
      attrs: passThrough(props),
      items,
    },
    slots: slots as never,
    onEmit: { OpenChanged: ({ open }) => props.onOpenChange?.(open) },
  });
};

/** Button that toggles the panel. */
const CollapsibleTrigger = <M>(
  _h: Html.H<M>,
  props: CollapsiblePartProps<M> = {},
) => partOf<M>("trigger", props);

/** Container for collapsible content. Renders while open. */
const CollapsiblePanel = <M>(
  _h: Html.H<M>,
  props: CollapsiblePartProps<M> & CollapsiblePanelProps = {},
) => partOf<M>("panel", props);

/** Pre-styled trigger with a text label and an animated caret. */
const CollapsibleDefaultTrigger = <M>(
  _h: Html.H<M>,
  props: Pick<CollapsiblePartProps<M>, "children" | "className">,
) =>
  partOf<M>("default-trigger", {
    children: props.children,
    className: props.className,
  });

/** Pre-styled panel with a left border accent and standard spacing. */
const CollapsibleDefaultPanel = <M>(
  _h: Html.H<M>,
  props: CollapsiblePartProps<M> & CollapsiblePanelProps,
) => partOf<M>("default-panel", props);

/** Collapsible: a composable disclosure for showing and hiding content. */
export const Collapsible = Object.assign(CollapsibleRoot, {
  Root: CollapsibleRoot,
  Trigger: CollapsibleTrigger,
  Panel: CollapsiblePanel,
  DefaultTrigger: CollapsibleDefaultTrigger,
  DefaultPanel: CollapsibleDefaultPanel,
});

export type CollapsibleProps<M> = CollapsibleRootProps<M>;
