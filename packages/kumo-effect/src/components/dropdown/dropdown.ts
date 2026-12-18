/**
 * DropdownMenu, on the kit's headless `Menu`.
 *
 * React's compound parts become functions of the root's parts:
 *
 * ```ts
 * DropdownMenu.Root(h, {
 *   children: (menu) => [
 *     DropdownMenu.Trigger(h, menu, { render: Button(h, { children: "Actions" }) }),
 *     DropdownMenu.Content(h, menu, {
 *       children: [
 *         DropdownMenu.Item(h, menu, { onClick: Msg.ClickedEdit(), children: "Edit" }),
 *         DropdownMenu.Separator(h, menu),
 *       ],
 *     }),
 *   ],
 * })
 * ```
 *
 * The kit's `Menu` needs every item up front (for typeahead and arrow keys),
 * while Kumo reads them from its children. `DropdownMenu.Root` calls
 * `children` once with recording parts to list the items, then again with
 * the kit's parts. `children` must be a pure function of its argument.
 *
 * DOM differences from Base UI: the trigger and portal share a
 * `data-kumo-fragment` span; the positioner is the kit's top-layer popover
 * inside an empty portal `<div>`; no focus-guard spans or inert backdrop
 * (the kit blocks the page without them).
 */
import { Effect, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Menu as KitMenu } from "effect/ui/kit";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import {
  Icon,
  type IconProp,
  isIconData,
  renderIconProp,
} from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { PORTAL_STYLE, retargetTooltip } from "../tooltip/tooltip.ts";

export const KUMO_DROPDOWN_VARIANTS = {
  variant: {
    default: { classes: "", description: "Default dropdown item appearance" },
    danger: {
      classes:
        "text-kumo-danger data-highlighted:bg-kumo-danger/5 data-highlighted:text-kumo-danger",
      description: "Destructive action item",
    },
  },
} as const;

export const KUMO_DROPDOWN_DEFAULT_VARIANTS = { variant: "default" } as const;

export type KumoDropdownVariant = keyof typeof KUMO_DROPDOWN_VARIANTS.variant;

export interface KumoDropdownVariantsProps {
  readonly variant?: KumoDropdownVariant | undefined;
}

export function dropdownVariants({
  variant = KUMO_DROPDOWN_DEFAULT_VARIANTS.variant,
}: KumoDropdownVariantsProps = {}) {
  return cn(
    resolveVariant(
      KUMO_DROPDOWN_VARIANTS.variant,
      variant,
      KUMO_DROPDOWN_DEFAULT_VARIANTS.variant,
    ).classes,
  );
}

const autoInsetClasses =
  "group-has-[[data-kumo-part=icon]]/menu:not-has-[[data-kumo-part=icon]]:pl-8";

const menuRowClasses = cn(
  "relative flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-base outline-hidden select-none",
  "focus:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-brand",
  "data-highlighted:bg-kumo-tint",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
  autoInsetClasses,
);

const renderIconNode = <M>(
  h: Html.H<M>,
  icon: IconProp<M> | null | undefined,
) => {
  if (icon == null) return null;
  const node = isIconData(icon)
    ? Icon(h, icon, { className: "h-4 w-4" })
    : renderIconProp(h, icon);
  return h.span
    .attr("data-kumo-part", "icon")
    .class("inline-flex shrink-0 items-center")
    .children(node);
};

// ---------------------------------------------------------------------------
// Items, as the kit needs them
// ---------------------------------------------------------------------------

const Entry = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  disabled: Schema.optional(Schema.Boolean),
  checked: Schema.optional(Schema.Boolean),
  defaultChecked: Schema.optional(Schema.Boolean),
  // A radio item: its group's key and its own value in the group.
  group: Schema.optional(Schema.String),
  radio: Schema.optional(Schema.String),
});
type Entry = typeof Entry.Type;

const RadioGroupEntry = Schema.Struct({
  key: Schema.String,
  value: Schema.optional(Schema.String),
  defaultValue: Schema.optional(Schema.String),
});

const DropdownMessage = UiSchema.TaggedEnum({
  RequestedOpenMenu: { triggerId: Schema.NullOr(Schema.String) },
  RequestedCloseMenu: {},
  PickedItem: {
    value: Schema.String,
    checked: Schema.optional(Schema.Boolean),
  },
});

export const DropdownMenuEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  Picked: { value: Schema.String, checked: Schema.optional(Schema.Boolean) },
});

/** Base UI's `Menu.Root` over the kit menu: open state, and checked state of uncontrolled items. */
export const DropdownMenuRoot = Html.component({
  name: "KumoDropdownMenu",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.optional(Schema.Boolean),
    modal: Schema.optional(Schema.Boolean),
    disabled: Schema.optional(Schema.Boolean),
    items: Schema.Array(Entry),
    radioGroups: Schema.Array(RadioGroupEntry),
    side: Schema.optional(Schema.Literals(["top", "bottom", "left", "right"])),
    align: Schema.optional(Schema.Literals(["start", "center", "end"])),
    sideOffset: Schema.optional(Schema.Number),
    alignOffset: Schema.optional(Schema.Number),
    // A submenu: the parent menu's item that opens it.
    parentItem: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    triggerId: Schema.NullOr(Schema.String),
    checked: Schema.Record(Schema.String, Schema.Boolean),
    radio: Schema.Record(Schema.String, Schema.String),
  }),
  message: DropdownMessage,
  events: DropdownMenuEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.open ?? $.props.defaultOpen ?? false,
    triggerId: null,
    checked: {},
    radio: {},
  }),
  update: {
    RequestedOpenMenu: ($, { triggerId }) =>
      $.evolve({ open: true, triggerId }).emit(
        DropdownMenuEvents.ChangedOpen({ open: true }),
      ),
    RequestedCloseMenu: ($) =>
      $.evolve({ open: false }).emit(
        DropdownMenuEvents.ChangedOpen({ open: false }),
      ),
    PickedItem: ($, { value, checked }) => {
      const entry = $.props.items.find((item) => item.value === value);
      const picked = $.emit(
        DropdownMenuEvents.Picked({
          value,
          ...(checked !== undefined ? { checked } : {}),
        }),
      );
      if (entry?.group !== undefined && entry.radio !== undefined) {
        return picked.evolve({
          radio: { ...$.model.radio, [entry.group]: entry.radio },
        });
      }
      if (checked !== undefined && entry?.checked === undefined) {
        return picked.evolve({
          checked: { ...$.model.checked, [value]: checked },
        });
      }
      return picked;
    },
  },
  parts: (p, model) => {
    const open = p.props.open ?? model.open;
    const groups = new Map(
      p.props.radioGroups.map((group) => [group.key, group]),
    );
    const checkedOf = (entry: Entry): boolean | undefined => {
      if (entry.group !== undefined) {
        const group = groups.get(entry.group);
        const value =
          group?.value ?? model.radio[entry.group] ?? group?.defaultValue;
        return value === entry.radio;
      }
      return (
        entry.checked ?? model.checked[entry.value] ?? entry.defaultChecked
      );
    };
    const items = p.props.items.map((entry) => {
      const checked = checkedOf(entry);
      return {
        value: entry.value,
        label: entry.label,
        ...(entry.disabled !== undefined ? { disabled: entry.disabled } : {}),
        ...(checked !== undefined ? { checked } : {}),
      };
    });
    return p.child(KitMenu, {
      props: {
        open,
        items,
        triggerId: model.triggerId,
        // A submenu takes the kit's side, beside its trigger, unless given.
        ...(p.props.parentItem === undefined
          ? { side: p.props.side ?? "bottom" }
          : p.props.side !== undefined
            ? { side: p.props.side }
            : {}),
        ...(p.props.parentItem !== undefined
          ? { parentItem: p.props.parentItem }
          : {}),
        align: p.props.align ?? "end",
        sideOffset: p.props.sideOffset ?? 8,
        alignOffset: p.props.alignOffset ?? 0,
        ...(p.props.modal !== undefined ? { modal: p.props.modal } : {}),
        ...(p.props.disabled !== undefined
          ? { disabled: p.props.disabled }
          : {}),
      },
      onEmit: {
        RequestedOpen: ({ triggerId }) =>
          DropdownMessage.RequestedOpenMenu({ triggerId }),
        RequestedClose: () => DropdownMessage.RequestedCloseMenu(),
        Picked: ({ value, checked }) =>
          DropdownMessage.PickedItem({
            value,
            ...(checked !== undefined ? { checked } : {}),
          }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      parts: (menu) => ({ ...menu, open }),
    });
  },
});

type KitParts = Parameters<
  NonNullable<Parameters<typeof DropdownMenuRoot>[1]["view"]>
>[0];

interface Recorded<M> {
  readonly entry: Entry;
  readonly onClick?: M | (() => M | undefined) | undefined;
  readonly onCheckedChange?: ((checked: boolean) => M | undefined) | undefined;
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
}

/** The root's parts: the kit menu's, plus item registration. */
export interface DropdownMenuParts {
  readonly kit: KitParts | null;
  readonly portalId: string;
  readonly register: (record: Recorded<any>) => string;
  readonly radioGroup: (
    group: typeof RadioGroupEntry.Type,
    onValueChange: unknown,
  ) => string;
  readonly currentGroup: { key: string | undefined };
  readonly currentItem: { value: string | undefined };
  readonly currentLabel: { id: string | undefined };
  readonly nextGroupId: () => string;
  /** In a submenu: the parent menu's parts and the item that opens it. */
  readonly parent?: DropdownMenuParts | undefined;
  readonly parentValue?: string | undefined;
  /** The `SubTrigger`'s text, recorded for the parent's typeahead. */
  readonly triggerLabel: { text: string | undefined };
}

const makeParts = (
  kit: KitParts | null,
  portalId: string,
  records: Array<Recorded<any>>,
  groups: Array<typeof RadioGroupEntry.Type>,
  groupHandlers: Map<string, unknown>,
  parent?: { menu: DropdownMenuParts; value: string },
): DropdownMenuParts => {
  let items = 0;
  let radioGroups = 0;
  const currentGroup: { key: string | undefined } = { key: undefined };
  const currentItem: { value: string | undefined } = { value: undefined };
  const currentLabel: { id: string | undefined } = { id: undefined };
  let groupIds = 0;
  return {
    parent: parent?.menu,
    parentValue: parent?.value,
    triggerLabel: { text: undefined },
    currentLabel,
    nextGroupId: () => `${portalId}-group-${groupIds++}`,
    kit,
    portalId,
    currentGroup,
    currentItem,
    register: (record) => {
      const value = record.entry.value || `item-${items}`;
      items++;
      records.push({ ...record, entry: { ...record.entry, value } });
      return value;
    },
    radioGroup: (group, onValueChange) => {
      const key = `radio-${radioGroups++}`;
      groups.push({ ...group, key });
      groupHandlers.set(key, onValueChange);
      return key;
    },
  };
};

const textOf = (children: unknown): string => {
  if (typeof children === "string" || typeof children === "number")
    return String(children);
  if (Array.isArray(children)) return children.map(textOf).join("");
  return "";
};

const defined = <T extends Record<string, unknown>>(record: T) =>
  Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  ) as {
    [K in keyof T]: Exclude<T[K], undefined>;
  };

export interface DropdownMenuRootProps<M> {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly modal?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  /** Tells several menus under one parent apart. */
  readonly key?: string | undefined;
  /** The trigger and the content, drawn with the menu's parts. Must be pure. */
  readonly children: (
    menu: DropdownMenuParts,
  ) => ReadonlyArray<View.Input<M, any>>;
  /** Placement, usually given on `DropdownMenu.Content`. */
  readonly side?: "top" | "bottom" | "left" | "right" | undefined;
  readonly align?: "start" | "center" | "end" | undefined;
  readonly sideOffset?: number | undefined;
  readonly alignOffset?: number | undefined;
}

const Root = <M>(
  h: Html.H<M>,
  props: DropdownMenuRootProps<M>,
  parent?: { menu: DropdownMenuParts; value: string },
) => {
  const records: Array<Recorded<M>> = [];
  const groups: Array<typeof RadioGroupEntry.Type> = [];
  const groupHandlers = new Map<string, unknown>();
  props.children(makeParts(null, "", records, groups, groupHandlers, parent));
  const byValue = new Map(
    records.map((record) => [record.entry.value, record]),
  );
  return DropdownMenuRoot(h, {
    key: props.key ?? scopedKey(h, "dropdown-menu", "dropdown-menu"),
    props: {
      ...defined({
        open: props.open,
        defaultOpen: props.defaultOpen,
        modal: props.modal,
        disabled: props.disabled,
        side: props.side,
        align: props.align,
        sideOffset: props.sideOffset,
        alignOffset: props.alignOffset,
        parentItem: parent?.value,
      }),
      items: records.map((record) => record.entry),
      radioGroups: groups,
    },
    onEmit: {
      ChangedOpen: ({ open }) => props.onOpenChange?.(open),
      Picked: ({ value, checked }) => {
        const record = byValue.get(value);
        if (!record) return undefined;
        if (record.entry.group !== undefined) {
          const onValueChange = groupHandlers.get(record.entry.group) as
            | ((value: string) => M | undefined)
            | undefined;
          return onValueChange?.(record.entry.radio!);
        }
        if (checked !== undefined && record.onCheckedChange)
          return record.onCheckedChange(checked);
        const { onClick } = record;
        return typeof onClick === "function"
          ? (onClick as () => M | undefined)()
          : onClick;
      },
    },
    view: restartScopedKeys(h, (kit) =>
      fragment(
        h,
        ...props.children(
          makeParts(
            kit,
            parent
              ? h.id(
                  "dropdown-portal",
                  `${parent.menu.portalId}-${parent.value}`,
                )
              : h.id("dropdown-portal"),
            [],
            [],
            new Map(),
            parent,
          ),
        ),
      )),
  });
};

type RenderElement = View.PartTarget<"button">;

/**
 * The kit cancels the trigger's `mousedown` that opens the menu, so the
 * button doesn't take focus from the popup. Chromium then treats the
 * popup's focus, and every item focused after it, as `:focus-visible`, and
 * Kumo's items draw their keyboard ring on hover. Base UI lets the press
 * focus the trigger and moves focus to the popup after it, so the ring stays
 * off. This does the same: it keeps the kit's cancel from running, then
 * gives focus back to the popup on `mouseup`.
 */
const PointerFocus = Mount.makeStream(
  "KumoMenuPointerFocus",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const controller = new AbortController();
          let opening = false;
          node.addEventListener(
            "mousedown",
            (event) => {
              if (event.button !== 0) return;
              event.stopImmediatePropagation();
              // The kit opens the menu before this runs and focuses the popup.
              const id = node.getAttribute("aria-controls");
              const popup = id ? node.ownerDocument.getElementById(id) : null;
              opening =
                popup !== null &&
                popup.contains(node.ownerDocument.activeElement);
            },
            { capture: true, signal: controller.signal },
          );
          node.addEventListener(
            "mouseup",
            () => {
              const id = node.getAttribute("aria-controls");
              const target = id ? node.ownerDocument.getElementById(id) : null;
              if (
                opening &&
                target &&
                node.getAttribute("aria-expanded") === "true" &&
                node.ownerDocument.activeElement === node
              ) {
                target.focus({
                  preventScroll: true,
                  focusVisible: false,
                } as FocusOptions);
              }
              opening = false;
            },
            { signal: controller.signal },
          );
          return controller;
        }),
        (controller) => Effect.sync(() => controller.abort()),
      ),
    ),
);

// Base UI hands a part's className to the rendered component, which merges
// it with its own through `cn`.
const renderAs = (element: any, className: string | undefined) =>
  className
    ? element.attr("class", cn(element.elementAttrs?.class, className))
    : element;

export interface DropdownMenuTriggerProps<M> {
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
  /** Element to render as the trigger, such as `Button(h, {...})`. */
  readonly render?: RenderElement | undefined;
  readonly disabled?: boolean | undefined;
}

// Trigger calls itself for a titled Button; typed loosely, since its inferred
// return type would refer to itself.
const retrigger: { current: (...args: Array<any>) => unknown } = {
  current: () => null,
};

const Trigger = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: DropdownMenuTriggerProps<M> = {},
) => {
  // Kumo promotes a single child element to `render`, so a child button isn't nested in another.
  const child = props.children as any;
  const render =
    props.render ??
    (child && typeof child === "object" && "elementAttrs" in child
      ? child
      : undefined);
  // A titled Button is a tooltip around the button: trigger the button.
  const titled = retargetTooltip(h, render, (element) =>
    retrigger.current(h, menu, { ...props, render: element }),
  );
  if (titled) return titled;
  const element = render
    ? renderAs(render, props.className)
    : h.button
        .attr("type", "button")
        .class(props.className ?? "")
        .children(props.children as any);
  if (!menu.kit) return element;
  // Base UI keeps a disabled `render` button disabled; the kit's trigger
  // would reset `disabled` to the menu's own flag.
  const renderDisabled =
    (element as any).elementProps?.disabled === true ||
    (element as any).elementAttrs?.disabled !== undefined;
  const disabled = props.disabled ?? (renderDisabled || undefined);
  const trigger = menu.kit.trigger({
    element: (element as any).attr("tabindex", "0").onMount(PointerFocus({})),
    ...(disabled !== undefined ? { disabled } : {}),
  });
  // Only the `render` button is disabled, not Base UI's trigger: no `data-disabled`.
  return props.disabled === undefined && renderDisabled
    ? (trigger as any).attr("data-disabled", undefined)
    : trigger;
};
retrigger.current = Trigger;

export interface DropdownMenuContentProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly side?: "top" | "bottom" | "left" | "right" | undefined;
  /** @default "end" */
  readonly align?: "start" | "center" | "end" | undefined;
  /** @default 8 */
  readonly sideOffset?: number | undefined;
  readonly alignOffset?: number | undefined;
}

const popupClasses = (className: string | undefined) =>
  cn(
    "group/menu overflow-hidden bg-kumo-control text-kumo-default outline-hidden",
    "max-h-[var(--available-height)] overflow-y-auto",
    "rounded-lg shadow-lg ring ring-kumo-line",
    "min-w-36 p-1.5",
    "origin-(--transform-origin) transition-[transform,scale,opacity] duration-150 motion-reduce:transition-none",
    "data-starting-style:scale-95 data-starting-style:opacity-0",
    "data-ending-style:scale-95 data-ending-style:opacity-0",
    "data-instant:duration-0",
    className,
  );

const Content = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: DropdownMenuContentProps<M> = {},
) => {
  const { kit } = menu;
  if (!kit) return (props.children as any) ?? null;
  // Base UI removes the portal while closed.
  if (!kit.mounted && !kit.open) return null;
  return h.div
    .attrs({ id: menu.portalId, "data-base-ui-portal": "" })
    .attr("style", PORTAL_STYLE)
    .children(
      kit
        .positioner(
          h.div
            .attrs({
              "data-kumo-component": "DropdownMenu",
              "data-kumo-part": "positioner",
            })
            .class("outline-hidden"),
        )
        // The browser's popover box: reset it, as the kit asks.
        .style({
          width: "max-content",
          overflow: "visible",
          padding: "0",
          border: "0",
          background: "transparent",
          color: "inherit",
        } as Html.Style)
        .children(
          kit
            .popup(
              h.div
                .attrs({
                  tabindex: "-1",
                  "data-base-ui-focusable": "",
                  "data-rootownerid": menu.portalId,
                  "data-kumo-component": "DropdownMenu",
                  "data-kumo-part": "popup",
                })
                .class(popupClasses(props.className)),
            )
            .children(props.children as any),
        ),
    );
};

export interface DropdownMenuItemProps<M> extends KumoDropdownVariantsProps {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly inset?: boolean | undefined;
  readonly icon?: IconProp<M> | undefined;
  readonly selected?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  /** Message sent when the item is picked. */
  readonly onClick?: M | (() => M | undefined) | undefined;
  /** For typeahead; the text of `children` by default. */
  readonly label?: string | undefined;
}

const itemRegistration = <M>(
  menu: DropdownMenuParts,
  props: {
    children?: unknown;
    label?: string | undefined;
    disabled?: boolean | undefined;
  },
  extra: Omit<Partial<Recorded<M>>, "entry"> & { entry?: Partial<Entry> } = {},
) =>
  menu.register({
    ...extra,
    entry: {
      value: "",
      label: props.label ?? textOf(props.children),
      ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
      ...extra.entry,
    },
  });

const Item = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: DropdownMenuItemProps<M> = {},
) => {
  const { variant = "default" } = props;
  const value = itemRegistration<M>(menu, props, { onClick: props.onClick });
  const element = h.div
    .attrs({ "data-kumo-component": "DropdownMenu", "data-kumo-part": "item" })
    .class(
      cn(
        menuRowClasses,
        props.inset && "pl-8",
        dropdownVariants({ variant }),
        props.className,
      ),
    );
  const content = [
    renderIconNode(h, props.icon),
    props.children as any,
    props.selected
      ? h.span.class("inline-flex").children(Icon(h, CheckIcon))
      : null,
  ];
  if (!menu.kit) return element.children(...content);
  return menu.kit.item({ element, value }).children(...content);
};

export interface DropdownMenuLinkItemProps<
  M,
> extends KumoDropdownVariantsProps {
  readonly href: string;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly inset?: boolean | undefined;
  readonly icon?: IconProp<M> | undefined;
  readonly disabled?: boolean | undefined;
  /** Message sent when the link is picked, as well as following it. */
  readonly onClick?: M | (() => M | undefined) | undefined;
  readonly label?: string | undefined;
}

/** Base UI's `Menu.LinkItem`: an `<a>` row that navigates. */
const LinkItem = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: DropdownMenuLinkItemProps<M>,
) => {
  const { variant = "default" } = props;
  const value = itemRegistration<M>(menu, props, { onClick: props.onClick });
  const element = h.a
    .attrs({
      href: props.href,
      target: props.target,
      rel: props.rel,
      "data-kumo-component": "DropdownMenu",
      "data-kumo-part": "link-item",
    })
    .class(
      cn(
        menuRowClasses,
        "text-inherit no-underline",
        props.inset && "pl-8",
        dropdownVariants({ variant }),
        props.className,
      ),
    );
  const content = [renderIconNode(h, props.icon), props.children as any];
  if (!menu.kit) return element.children(...content);
  return menu.kit.linkItem({ element, value }).children(...content);
};

export interface DropdownMenuSubProps<M> {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly disabled?: boolean | undefined;
  /** Placement, usually given on `DropdownMenu.SubContent`. */
  readonly side?: "top" | "bottom" | "left" | "right" | undefined;
  /** @default "start" */
  readonly align?: "start" | "center" | "end" | undefined;
  /** @default 2 */
  readonly sideOffset?: number | undefined;
  /** @default -6, so the first item lines up with the trigger */
  readonly alignOffset?: number | undefined;
  /** The `SubTrigger` and the `SubContent`, drawn with the submenu's parts. Must be pure. */
  readonly children: (
    sub: DropdownMenuParts,
  ) => ReadonlyArray<View.Input<M, any>>;
}

/** Matches the `p-1.5` padding on the menu popup. */
const POPUP_PADDING = 6;

/**
 * Base UI's `Menu.SubmenuRoot`: a nested menu, opened by an item of `menu`.
 * Its trigger is one of the parent's items, and its items are its own.
 */
const Sub = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: DropdownMenuSubProps<M>,
) => {
  // The trigger's text, for the parent's typeahead.
  const probe = makeParts(null, "", [], [], new Map());
  props.children(probe);
  const value = itemRegistration<M>(menu, {
    label: probe.triggerLabel.text ?? "",
    disabled: props.disabled,
  });
  if (!menu.kit) return null;
  return Root(
    h,
    {
      key: `sub-${value}`,
      ...defined({
        open: props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: props.onOpenChange,
        side: props.side,
      }),
      align: props.align ?? "start",
      sideOffset: props.sideOffset ?? 2,
      alignOffset: props.alignOffset ?? -POPUP_PADDING,
      children: props.children,
    },
    { menu, value },
  );
};

export interface DropdownMenuSubTriggerProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly inset?: boolean | undefined;
  readonly icon?: IconProp<M> | undefined;
  readonly label?: string | undefined;
}

const SubTrigger = <M>(
  h: Html.H<M>,
  sub: DropdownMenuParts,
  props: DropdownMenuSubTriggerProps<M> = {},
) => {
  sub.triggerLabel.text = props.label ?? textOf(props.children);
  const element = h.div
    .attrs({
      "data-kumo-component": "DropdownMenu",
      "data-kumo-part": "submenu-trigger",
    })
    .class(
      cn(
        menuRowClasses,
        "data-popup-open:bg-kumo-tint",
        props.inset && "pl-8",
        props.className,
      ),
    );
  const content = [
    renderIconNode(h, props.icon),
    props.children as any,
    Icon(h, CaretRightIcon, { className: "ml-auto h-4 w-4" }),
  ];
  const { kit, parent, parentValue } = sub;
  if (!kit || !parent?.kit || parentValue === undefined)
    return element.children(...content);
  return parent.kit
    .item({ element: kit.submenuTrigger(element), value: parentValue })
    .children(...content);
};

/** `DropdownMenu.Content` for a submenu; placement goes on `DropdownMenu.Sub`. */
const SubContent = <M>(
  h: Html.H<M>,
  sub: DropdownMenuParts,
  props: Omit<
    DropdownMenuContentProps<M>,
    "side" | "align" | "sideOffset" | "alignOffset"
  > = {},
) => Content(h, sub, props);

export interface DropdownMenuCheckboxItemProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly checked?: boolean | undefined;
  readonly defaultChecked?: boolean | undefined;
  readonly onCheckedChange?: ((checked: boolean) => M | undefined) | undefined;
  readonly disabled?: boolean | undefined;
  readonly label?: string | undefined;
}

const CheckboxItem = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: DropdownMenuCheckboxItemProps<M> = {},
) => {
  const value = itemRegistration<M>(menu, props, {
    onCheckedChange: props.onCheckedChange,
    entry: defined({
      checked: props.checked,
      defaultChecked: props.defaultChecked,
    }),
  });
  const element = h.div
    .attrs({
      "data-kumo-component": "DropdownMenu",
      "data-kumo-part": "checkbox-item",
    })
    .class(cn(menuRowClasses, "pl-8 transition-colors", props.className));
  const indicatorElement = h.span.class(
    "absolute left-2 flex h-3.5 w-3.5 items-center justify-center text-inherit",
  );
  const check = Icon(h, CheckIcon, { weight: "bold", size: 12 });
  if (!menu.kit) return element.children(props.children as any);
  return menu.kit
    .checkboxItem({ element, value })
    .children(
      menu.kit
        .checkboxItemIndicator({ element: indicatorElement, value })
        ?.children(check),
      props.children as any,
    );
};

export interface DropdownMenuRadioGroupProps<M> {
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

/** Radio items must be the group's direct output: `children` is a function of the parts. */
const RadioGroup = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: Omit<DropdownMenuRadioGroupProps<M>, "children"> & {
    readonly children?: () => Children<M>;
  },
) => {
  const key = menu.radioGroup(
    defined({ key: "", value: props.value, defaultValue: props.defaultValue }),
    props.onValueChange,
  );
  const previous = menu.currentGroup.key;
  menu.currentGroup.key = key;
  const children = props.children?.();
  menu.currentGroup.key = previous;
  const element = h.div.class(props.className ?? "");
  if (!menu.kit) return element.children(children as any);
  return menu.kit.radioGroup(element).children(children as any);
};

export interface DropdownMenuRadioItemProps<M> {
  readonly value: string;
  readonly className?: string | undefined;
  /** A function, so a `RadioItemIndicator` inside knows its item. */
  readonly children?: (() => Children<M>) | undefined;
  readonly inset?: boolean | undefined;
  readonly icon?: IconProp<M> | undefined;
  readonly disabled?: boolean | undefined;
  readonly label?: string | undefined;
}

const RadioItem = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: DropdownMenuRadioItemProps<M>,
) => {
  const group = menu.currentGroup.key;
  const previous = menu.currentItem.value;
  const children = (() => {
    menu.currentItem.value = undefined;
    return props.children?.();
  })();
  const value = itemRegistration<M>(
    menu,
    { ...props, children },
    {
      entry: group !== undefined ? { group, radio: props.value } : {},
    },
  );
  // Children again, now that the item has its value.
  menu.currentItem.value = value;
  const content = [renderIconNode(h, props.icon), props.children?.() as any];
  menu.currentItem.value = previous;
  const element = h.div
    .attrs({
      "data-kumo-component": "DropdownMenu",
      "data-kumo-part": "radio-item",
    })
    .class(cn(menuRowClasses, props.inset && "pl-8", props.className));
  if (!menu.kit) return element.children(...content);
  return menu.kit.radioItem({ element, value }).children(...content);
};

const RadioItemIndicator = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: {
    readonly className?: string | undefined;
    readonly children?: Children<M> | undefined;
  } = {},
) => {
  const value = menu.currentItem.value;
  if (!menu.kit || value === undefined) return null;
  const element = h.span.class(cn("ml-auto", props.className));
  const content =
    (props.children as any) ?? Icon(h, CheckIcon, { className: "h-4 w-4" });
  // The kit puts `aria-checked` on the indicator too; Base UI keeps it on the
  // radio item only.
  return (
    (menu.kit.radioItemIndicator({ element, value }) as any)
      ?.attr("aria-checked", undefined)
      .children(content) ?? null
  );
};

const Label = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: {
    readonly className?: string | undefined;
    readonly inset?: boolean | undefined;
    readonly children?: Children<M> | undefined;
  } = {},
) =>
  h.div
    .attrs({ id: menu.currentLabel.id, "aria-hidden": "true" })
    .class(
      cn(
        "px-2 py-1.5 text-base font-semibold",
        autoInsetClasses,
        props.inset && "pl-8",
        props.className,
      ),
    )
    .children(props.children as any);

const Separator = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: { readonly className?: string | undefined } = {},
) => {
  const element = h.div.class(
    cn("-mx-1 my-1 h-px bg-kumo-hairline", props.className),
  );
  return menu.kit ? menu.kit.separator(element) : element;
};

const Shortcut = <M>(
  h: Html.H<M>,
  props: {
    readonly className?: string | undefined;
    readonly children?: Children<M> | undefined;
  } = {},
) =>
  h.span
    .class(cn("ml-auto text-xs tracking-widest opacity-60", props.className))
    .children(props.children as any);

/** `children` is a function, so a `Label` inside gets the group's id. */
const Group = <M>(
  h: Html.H<M>,
  menu: DropdownMenuParts,
  props: { readonly children?: (() => Children<M>) | undefined } = {},
) => {
  const id = menu.nextGroupId();
  const previous = menu.currentLabel.id;
  menu.currentLabel.id = id;
  const children = props.children?.();
  menu.currentLabel.id = previous;
  return h.div
    .attrs({ role: "group", "aria-labelledby": id })
    .children(children as any);
};

/** DropdownMenu compound component. Mirrors `@cloudflare/kumo`'s `DropdownMenu`. */
export const DropdownMenu = {
  Root,
  Trigger,
  Content,
  Item,
  LinkItem,
  CheckboxItem,
  RadioGroup,
  RadioItem,
  RadioItemIndicator,
  Label,
  Separator,
  Shortcut,
  Group,
  Sub,
  SubTrigger,
  SubContent,
  CaretRightIcon,
};
