/**
 * LayerDialog, on the kit's headless `Drawer`: a bottom sheet on small
 * screens and a centered dialog from 640px.
 *
 * React's compound parts become functions of the root's parts. Content
 * takes the slots (`Title`, `Description`, `Body`, `Actions`) as children and
 * places them, as React's `LayerDialog.Content` does:
 *
 * ```ts
 * LayerDialog.Root(h, {
 *   children: (dialog) => [
 *     LayerDialog.Trigger(h, dialog, { render: Button(h, { children: "Open" }) }),
 *     LayerDialog.Content(h, dialog, {
 *       children: [
 *         LayerDialog.Title(h, dialog, { children: "Title" }),
 *         LayerDialog.Body(h, dialog, { children: "…" }),
 *         LayerDialog.Actions(h, dialog, { children: LayerDialog.Action(h, dialog, { children: "Save" }) }),
 *       ],
 *     }),
 *   ],
 * })
 * ```
 *
 * Differences from Base UI: the portal is the kit's top-layer popover drawn
 * in place, there are no focus-guard spans or internal inert backdrop, the
 * kit writes `data-dialog-*` / `data-drawer-*` wiring attributes, and the
 * viewport also gets `data-swipe-ignore` where Base UI's gets
 * `data-base-ui-swipe-ignore`. `LayerDialog.Action`'s `menu` draws a
 * split-button `DropdownMenu`; it's a function of the menu's parts.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Drawer, ScrollArea } from "effect/ui/kit";
import { Icon } from "../../icons/icon.ts";
import { CaretDownIcon } from "../../icons/phosphor/CaretDown.ts";
import { XIcon } from "../../icons/phosphor/X.ts";
import { cn } from "../../utils/cn.ts";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import { PORTAL_TEXT } from "../tooltip/tooltip.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { Button } from "../button/button.ts";
import { ButtonGroup } from "../button-group/button-group.ts";
import { DropdownMenu, type DropdownMenuParts } from "../dropdown/dropdown.ts";
import { LayerCard } from "../layer-card/layer-card.ts";
import { Text } from "../text/text.ts";

export const KUMO_LAYER_DIALOG_VARIANTS = {
  size: {
    sm: {
      classes: "sm:max-w-md",
      description: "Compact desktop dialog width (448px)",
    },
    base: {
      classes: "sm:max-w-xl",
      description: "Default desktop dialog width (576px)",
    },
    lg: {
      classes: "sm:max-w-2xl",
      description: "Large desktop dialog width (672px)",
    },
    xl: {
      classes: "sm:max-w-3xl",
      description: "Extra large desktop dialog width (768px)",
    },
  },
  verticalAlign: {
    top: {
      classes: "sm:items-start sm:pt-16 sm:pb-6",
      description: "Align the desktop dialog near the top of the viewport",
    },
    center: {
      classes: "sm:items-center sm:py-6",
      description: "Center the desktop dialog vertically",
    },
  },
} as const;

export const KUMO_LAYER_DIALOG_DEFAULT_VARIANTS = {
  size: "base",
  verticalAlign: "center",
} as const;

export type KumoLayerDialogSize = keyof typeof KUMO_LAYER_DIALOG_VARIANTS.size;
export type KumoLayerDialogVerticalAlign =
  keyof typeof KUMO_LAYER_DIALOG_VARIANTS.verticalAlign;
export type KumoLayerDialogPrimaryVariant = "primary" | "destructive";

const USER_DISMISSAL_REASONS: ReadonlySet<string> = new Set([
  "close-press",
  "close-watcher",
  "escape-key",
  "outside-press",
  "swipe",
  "trigger-press",
]);

const LayerDialogMessage = UiSchema.TaggedEnum({
  RequestedOpenLayerDialog: { triggerId: Schema.NullOr(Schema.String) },
  RequestedCloseLayerDialog: { reason: Schema.String },
  ChangedDesktop: { desktop: Schema.Boolean },
});

export const LayerDialogEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

/** `useMediaQuery("(min-width: 640px)")`. */
const TrackDesktop = Mount.makeStream(
  "KumoLayerDialogDesktop",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<typeof LayerDialogMessage.Type>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const query =
            node.ownerDocument.defaultView?.matchMedia("(min-width: 640px)");
          if (!query) return () => {};
          const send = () =>
            Queue.offerUnsafe(
              queue,
              LayerDialogMessage.ChangedDesktop({ desktop: query.matches }),
            );
          send();
          query.addEventListener("change", send);
          return () => query.removeEventListener("change", send);
        }),
        (stop) => Effect.sync(stop),
      ),
    ),
);

const SCROLL_THRESHOLD = 8;
const CONDENSE_MIN_OVERFLOW = 16;
const EXPANDED_CLASSES = ["grid-rows-[1fr]", "opacity-100"];
const CONDENSED_CLASSES = ["grid-rows-[0fr]", "opacity-0"];

/**
 * React's `LayerDialogBody` scroll handler: collapses the description once
 * the body scrolls, if enough would still overflow. Written to the DOM, as
 * nothing else reads it.
 */
const Condense = Mount.makeStream(
  "KumoLayerDialogCondense",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const card = node.closest("[data-kumo-layer-dialog-body]");
          const grid =
            card?.querySelector<HTMLElement>(
              "[data-kumo-layer-dialog-description]",
            ) ?? null;
          let condensed = false;
          const set = (next: boolean) => {
            if (!grid || next === condensed) return;
            condensed = next;
            grid.classList.remove(
              ...(next ? EXPANDED_CLASSES : CONDENSED_CLASSES),
            );
            grid.classList.add(
              ...(next ? CONDENSED_CLASSES : EXPANDED_CLASSES),
            );
            if (next) grid.setAttribute("data-condensed", "true");
            else grid.removeAttribute("data-condensed");
          };
          const onScroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = node;
            if (scrollTop <= SCROLL_THRESHOLD) return set(false);
            if (condensed) return;
            const descriptionHeight =
              (grid?.firstElementChild as HTMLElement | null)?.offsetHeight ??
              0;
            if (
              scrollHeight - clientHeight - descriptionHeight >
              CONDENSE_MIN_OVERFLOW
            )
              set(true);
          };
          node.addEventListener("scroll", onScroll, { passive: true });
          return () => node.removeEventListener("scroll", onScroll);
        }),
        (stop) => Effect.sync(stop),
      ),
    ),
);

/** Base UI's `Drawer.Root` as Kumo's `LayerDialog.Root` / `LayerDialog.Alert` sets it up. */
export const LayerDialogRoot = Html.component({
  name: "KumoLayerDialog",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.optional(Schema.Boolean),
    modal: Schema.optional(
      Schema.Union([Schema.Boolean, Schema.Literal("trap-focus")]),
    ),
    alert: Schema.optional(Schema.Boolean),
    dismissDisabled: Schema.optional(Schema.Boolean),
    disablePointerDismissal: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    triggerId: Schema.NullOr(Schema.String),
    desktop: Schema.Boolean,
  }),
  message: LayerDialogMessage,
  events: LayerDialogEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.open ?? $.props.defaultOpen ?? false,
    triggerId: null,
    desktop: false,
  }),
  update: {
    RequestedOpenLayerDialog: ($, { triggerId }) =>
      $.evolve({ open: true, triggerId }).emit(
        LayerDialogEvents.ChangedOpen({ open: true }),
      ),
    RequestedCloseLayerDialog: ($, { reason }) =>
      $.props.dismissDisabled && USER_DISMISSAL_REASONS.has(reason)
        ? $.model
        : $.evolve({ open: false }).emit(
            LayerDialogEvents.ChangedOpen({ open: false }),
          ),
    ChangedDesktop: ($, { desktop }) =>
      $.model.desktop === desktop ? $.model : $.evolve({ desktop }),
  },
  parts: (p, model) => {
    const open = p.props.open ?? model.open;
    const alert = p.props.alert === true;
    const dismissDisabled = p.props.dismissDisabled === true;
    const portalId = p.id("portal");
    const bodyDescriptionId = p.id("body-description");
    return p.child(Drawer, {
      props: {
        open,
        triggerId: model.triggerId,
        swipeDirection: "down",
        forceRenderBackdrop: true,
        // Base UI's drawer focuses its popup on open, not its first button;
        // with a modal dialog the kit then focuses the popup.
        initialFocus: false,
        modal: alert ? true : (p.props.modal ?? true),
        ...(alert || dismissDisabled || p.props.disablePointerDismissal
          ? { disablePointerDismissal: true }
          : {}),
      },
      onEmit: {
        RequestedOpen: ({ triggerId }) =>
          LayerDialogMessage.RequestedOpenLayerDialog({ triggerId }),
        RequestedClose: ({ reason }) =>
          LayerDialogMessage.RequestedCloseLayerDialog({ reason }),
        Settled: () => undefined,
        Snapped: () => undefined,
      },
      parts: (drawer) => ({
        open,
        mounted: drawer.mounted,
        alert,
        dismissDisabled,
        desktop: model.desktop,
        trigger: p.part(drawer.trigger, (b) =>
          b
            .attrs({ tabindex: "0", "data-base-ui-click-trigger": "" })
            .onMount(TrackDesktop({})),
        ),
        portal: p.part(drawer.portal, (b) =>
          b
            .attrs({ id: portalId, "data-base-ui-portal": "" })
            .style(PORTAL_TEXT as Html.Style)
            // A dialog opened without a Trigger learns the width here.
            .onMount(TrackDesktop({})),
        ),
        backdrop: p.part(drawer.backdrop, (b) =>
          b.attrs({ role: "presentation" }),
        ),
        viewport: p.part(drawer.viewport, (b) =>
          b.attrs({ role: "presentation" }),
        ),
        bodyDescriptionId,
        popup: p.part(drawer.popup, (b) =>
          b
            .attrs({
              tabindex: "-1",
              "data-base-ui-focusable": "",
              ...(alert ? { role: "alertdialog" } : {}),
            })
            // The kit's description part is a <p>; a Body without a
            // Description describes the dialog with a <div>, as Base UI's.
            .forward((node) =>
              node.elementAttrs["aria-describedby"] === undefined &&
              node.elementAttrs["data-kumo-body-describes"] !== undefined
                ? node.attrs({
                    "aria-describedby": bodyDescriptionId,
                    "data-kumo-body-describes": undefined,
                  })
                : node.attr("data-kumo-body-describes", undefined),
            ),
        ),
        content: drawer.content,
        title: drawer.title,
        description: drawer.description,
        close: drawer.close,
      }),
    });
  },
});

export type LayerDialogParts = Parameters<
  NonNullable<Parameters<typeof LayerDialogRoot>[1]["view"]>
>[0];

const defined = <T extends Record<string, unknown>>(record: T) =>
  Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  ) as {
    [K in keyof T]: Exclude<T[K], undefined>;
  };

export interface LayerDialogRootProps<M> {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly modal?: boolean | "trap-focus" | undefined;
  /** Refuses the user's ways to close it: Escape, outside press, swipe and the close buttons. */
  readonly dismissDisabled?: boolean | undefined;
  readonly disablePointerDismissal?: boolean | undefined;
  readonly key?: string | undefined;
  readonly children: (
    dialog: LayerDialogParts,
  ) => ReadonlyArray<View.Input<M, any>>;
}

const rootWith =
  (alert: boolean) =>
  <M>(h: Html.H<M>, props: LayerDialogRootProps<M>) =>
    LayerDialogRoot(h, {
      // Sibling instances would otherwise share a key, and only one would mount.
      key: props.key ?? scopedKey(h, "layer-dialog", "layer-dialog"),
      props: defined({
        open: props.open,
        defaultOpen: props.defaultOpen,
        modal: props.modal,
        alert: alert || undefined,
        dismissDisabled: props.dismissDisabled,
        disablePointerDismissal: props.disablePointerDismissal,
      }),
      onEmit: { ChangedOpen: ({ open }) => props.onOpenChange?.(open) },
      view: restartScopedKeys(h, (dialog) => fragment(h, ...props.children(dialog))),
    });

const Root = rootWith(false);
const Alert = rootWith(true);

export interface LayerDialogTriggerProps<M> {
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
  readonly render?: View.PartTarget<"button"> | undefined;
}

const Trigger = <M>(
  h: Html.H<M>,
  dialog: LayerDialogParts,
  props: LayerDialogTriggerProps<M> = {},
) => {
  const element = props.render
    ? props.className
      ? (props.render as any).attr(
          "class",
          cn((props.render as any).elementAttrs?.class, props.className),
        )
      : props.render
    : h.button
        .attr("type", "button")
        .class(props.className ?? "")
        .children(props.children as any);
  return dialog.trigger(element as any);
};

// Slots: Content places them, as React's Content reads its children's types.
interface Slot {
  readonly kumoLayerDialogSlot: "title" | "description" | "body" | "actions";
  readonly render: (context: BodyContext) => unknown;
}

interface BodyContext {
  readonly title: unknown;
  readonly description: unknown;
  readonly actions: unknown;
  readonly showCloseButton: boolean;
  readonly closeLabel: string;
}

const slot = (
  kumoLayerDialogSlot: Slot["kumoLayerDialogSlot"],
  render: Slot["render"],
): Slot => ({
  kumoLayerDialogSlot,
  render,
});

const isSlot = (value: unknown): value is Slot =>
  typeof value === "object" && value !== null && "kumoLayerDialogSlot" in value;

export interface LayerDialogTextProps<M> {
  readonly children?: Children<M> | undefined;
}

const Title = <M>(
  h: Html.H<M>,
  dialog: LayerDialogParts,
  props: LayerDialogTextProps<M> = {},
) =>
  slot("title", () =>
    dialog
      .title(
        Text(h, {
          as: "h2",
          variant: "heading",
          DANGEROUS_className: "font-medium text-pretty",
        }) as unknown as typeof h.h2,
      )
      .children(props.children as any),
  );

const Description = <M>(
  h: Html.H<M>,
  dialog: LayerDialogParts,
  props: LayerDialogTextProps<M> = {},
) =>
  slot("description", () =>
    dialog
      .description(
        Text(h, { as: "p", variant: "secondary" }) as unknown as typeof h.p,
      )
      .children(props.children as any),
  );

const IconClose = <M>(h: Html.H<M>, dialog: LayerDialogParts, label: string) =>
  dialog.close(
    (
      Button(h, {
        "aria-label": label,
        className: dialog.desktop
          ? "-mt-1.5 -mr-1.5 rounded-lg"
          : "-my-2 -mr-2",
        disabled: dialog.dismissDisabled,
        icon: (h: Html.H<M>) =>
          Icon(h, XIcon, { size: dialog.desktop ? 15 : 18 }),
        shape: "square",
        size: dialog.desktop ? "sm" : "lg",
        variant: "ghost",
      }) as any
    ).attr("tabindex", "0"),
  );

const Body = <M>(
  h: Html.H<M>,
  dialog: LayerDialogParts,
  props: LayerDialogTextProps<M> = {},
) =>
  slot("body", (context) => {
    const content = context.description
      ? (props.children as any)
      : h.div
          .attr("id", dialog.bodyDescriptionId)
          .children(props.children as any);
    return LayerCard.Primary(h, {
      className: "min-h-0 flex-1 gap-0 p-0",
      children: [
        h.div
          .class(
            "z-10 flex shrink-0 items-start justify-between gap-4 rounded-t-lg bg-kumo-base px-4 py-4 sm:px-4.5",
          )
          .children(
            h.div.class("flex min-w-0 flex-col").children(
              context.title as any,
              context.description
                ? h.div
                    .attr("data-kumo-layer-dialog-description", "")
                    .class(
                      "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none grid-rows-[1fr] opacity-100",
                    )
                    .children(
                      h.div
                        .class("min-h-0 overflow-hidden")
                        .children(
                          h.div
                            .class("pt-1")
                            .children(context.description as any),
                        ),
                    )
                : null,
            ),
            context.showCloseButton
              ? IconClose(h, dialog, context.closeLabel)
              : null,
          ),
        ScrollArea(h, {
          key: "layer-dialog-scroll",
          view: restartScopedKeys(h, (area) =>
            area
              .root(h.div.class("relative flex min-h-0 flex-1 flex-col"))
              .children(
                area
                  .viewport(
                    h.div
                      .class("no-scrollbar min-h-0 flex-1 overscroll-none")
                      .onMount(Condense({})),
                  )
                  .children(
                    area
                      .content(
                        h.div.class(
                          dialog.desktop
                            ? "px-4.5 pt-0.5 pb-4.5"
                            : "px-4 pt-0.5 pb-4",
                        ),
                      )
                      .children(content),
                  ),
                area.scrollbar({
                  element: h.div.class(
                    "my-1.5 mr-0.5 hidden w-2 p-px opacity-0 transition-opacity data-[has-overflow-y]:block data-[hovering]:opacity-100 data-[scrolling]:opacity-100",
                  ),
                  thumb: h.div.class(
                    "w-full rounded-full bg-kumo-contrast opacity-10 transition-opacity hover:opacity-20 active:opacity-30",
                  ),
                  keepMounted: true,
                }),
              )),
        }),
        !dialog.desktop && context.actions
          ? h.div
              .class("shrink-0 border-t border-kumo-hairline p-4")
              .children(context.actions as any)
          : null,
      ],
    }).attr("data-kumo-layer-dialog-body", "");
  });

export interface LayerDialogActionProps<M> {
  readonly children?: Children<M> | undefined;
  readonly loading?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  /** @default "primary" */
  readonly variant?: KumoLayerDialogPrimaryVariant | undefined;
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
  readonly type?: "button" | "submit" | "reset" | undefined;
  readonly form?: string | undefined;
  /**
   * Related actions exposed from the split-button menu, such as
   * `DropdownMenu.Item(h, menu, {...})`. Must be pure.
   */
  readonly menu?:
    | ((menu: DropdownMenuParts) => ReadonlyArray<View.Input<M, any>>)
    | undefined;
  /** Accessible name for the split-button menu trigger. @default "More actions" */
  readonly menuLabel?: string | undefined;
}

const Action = <M>(
  h: Html.H<M>,
  _dialog: LayerDialogParts,
  props: LayerDialogActionProps<M>,
) => {
  const {
    variant = "primary",
    menu,
    menuLabel = "More actions",
    ...rest
  } = props;
  const button = Button(h, { ...defined(rest), variant });
  if (!menu) return button;
  // The group sits inside the menu root, so both buttons are its direct
  // children, as in React, and its seam rules apply. The menu root wraps its
  // trigger and portal in one `display: contents` fragment.
  return DropdownMenu.Root(h, {
    key: "layer-dialog-action-menu",
    children: (parts) => {
      // Disable the trigger only when the whole split button is unavailable:
      // the action is disabled and no item can be chosen.
      const disabled: Array<boolean> = [];
      const items = menu({
        ...parts,
        register: (record) => {
          disabled.push(record.entry.disabled === true);
          return parts.register(record);
        },
      });
      const menuDisabled = rest.disabled === true && disabled.every(Boolean);
      return [
        ButtonGroup(h, {
          "aria-label": menuLabel,
          children: [
            button,
            DropdownMenu.Trigger(h, parts, {
              // The kit's trigger part owns `disabled`.
              disabled: menuDisabled,
              render: Button(h, {
                "aria-label": menuLabel,
                disabled: menuDisabled,
                icon: CaretDownIcon,
                shape: "square",
                variant,
              }) as any,
            }),
          ],
        }),
        DropdownMenu.Content(h, parts, { children: items as any }),
      ];
    },
  });
};

export interface LayerDialogActionsProps<M> {
  /** One `LayerDialog.Action`. */
  readonly children: View.Input<M, any>;
  readonly dismissLabel?: string | undefined;
}

const Actions = <M>(
  h: Html.H<M>,
  dialog: LayerDialogParts,
  props: LayerDialogActionsProps<M>,
) =>
  slot("actions", () =>
    h.div
      .class(
        cn(
          "flex w-full items-center justify-between gap-2",
          dialog.desktop && "shrink-0 pt-1.75",
        ),
      )
      .children(
        dialog.close(
          (
            Button(h, {
              className: "hover:bg-kumo-fill/50",
              disabled: dialog.dismissDisabled,
              variant: dialog.desktop ? "ghost" : "secondary",
              children:
                props.dismissLabel ?? (dialog.alert ? "Cancel" : "Close"),
            }) as any
          ).attr("tabindex", "0"),
        ),
        props.children as any,
      ),
  );

export interface LayerDialogContentProps {
  /** `Title`, `Body`, and optionally `Description` and `Actions` (required for `Alert`). */
  readonly children: unknown;
  /** @default "base" */
  readonly size?: KumoLayerDialogSize | undefined;
  /** @default "center" */
  readonly verticalAlign?: KumoLayerDialogVerticalAlign | undefined;
  /** @default "Close" */
  readonly closeLabel?: string | undefined;
}

const Content = <M>(
  h: Html.H<M>,
  dialog: LayerDialogParts,
  props: LayerDialogContentProps,
) => {
  const children = ([] as Array<unknown>).concat(props.children);
  const slots = children.filter(isSlot);
  const count = (name: Slot["kumoLayerDialogSlot"]) =>
    slots.filter((s) => s.kumoLayerDialogSlot === name).length;
  const find = (name: Slot["kumoLayerDialogSlot"]) =>
    slots.find((s) => s.kumoLayerDialogSlot === name);
  if (
    slots.length !== children.length ||
    count("title") !== 1 ||
    count("body") !== 1 ||
    count("description") > 1 ||
    count("actions") > 1 ||
    (dialog.alert && count("actions") !== 1)
  ) {
    throw new Error(
      dialog.alert
        ? "LayerDialog.Alert requires exactly one direct LayerDialog.Title, LayerDialog.Body, and LayerDialog.Actions, with an optional direct LayerDialog.Description."
        : "LayerDialog.Content requires exactly one direct LayerDialog.Title and LayerDialog.Body, with an optional direct LayerDialog.Description and LayerDialog.Actions.",
    );
  }
  if (!dialog.mounted && !dialog.open) return null;
  const size = resolveVariant(
    KUMO_LAYER_DIALOG_VARIANTS.size,
    props.size ?? KUMO_LAYER_DIALOG_DEFAULT_VARIANTS.size,
    KUMO_LAYER_DIALOG_DEFAULT_VARIANTS.size,
  );
  const verticalAlign = resolveVariant(
    KUMO_LAYER_DIALOG_VARIANTS.verticalAlign,
    props.verticalAlign ?? KUMO_LAYER_DIALOG_DEFAULT_VARIANTS.verticalAlign,
    KUMO_LAYER_DIALOG_DEFAULT_VARIANTS.verticalAlign,
  );
  const placeholder: BodyContext = {
    title: null,
    description: null,
    actions: null,
    showCloseButton: false,
    closeLabel: "",
  };
  const actionsSlot = find("actions");
  const actions = actionsSlot ? actionsSlot.render(placeholder) : null;
  const context: BodyContext = {
    title: find("title")!.render(placeholder),
    description: find("description")?.render(placeholder) ?? null,
    actions,
    showCloseButton: !actionsSlot,
    closeLabel: props.closeLabel ?? "Close",
  };
  const swipeIgnore = dialog.desktop || dialog.dismissDisabled || dialog.alert;
  return dialog.portal(h.div)?.children(
    dialog.backdrop(
      h.div
        .attr("data-layer-dialog-backdrop", "true")
        .class(
          "fixed inset-0 bg-kumo-recessed opacity-80 transition-opacity duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-[ending-style]:opacity-0 data-[ending-style]:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-[starting-style]:opacity-0 data-[swiping]:duration-0 motion-reduce:transition-none sm:duration-200 sm:data-[ending-style]:duration-200",
        ),
    ),
    dialog
      .viewport(
        h.div
          .attrs({
            "data-base-ui-swipe-ignore": swipeIgnore ? "" : undefined,
            "data-swipe-ignore": swipeIgnore ? "" : undefined,
          })
          .class(
            cn(
              "fixed inset-0 flex items-end justify-center sm:px-4",
              verticalAlign.classes,
            ),
          ),
      )
      .children(
        dialog
          .popup(
            h.div
              .attr(
                "data-kumo-body-describes",
                context.description ? undefined : "",
              )
              .class(
                cn(
                  "fixed inset-x-0 bottom-0 flex max-h-[85dvh] min-h-0 w-full max-w-none [transform:translate3d(0,var(--drawer-swipe-movement-y,0px),0)] transform-gpu overflow-visible transition-[transform,opacity] duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform outline-none data-[ending-style]:[transform:translate3d(0,100%,0)] data-[ending-style]:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-[starting-style]:[transform:translate3d(0,100%,0)] data-[swiping]:duration-0 data-[swiping]:select-none motion-reduce:transition-none sm:static sm:max-h-full sm:[transform:translate3d(0,0,0)] sm:duration-200 sm:data-[ending-style]:[transform:translate3d(0,8px,0)] sm:data-[ending-style]:opacity-0 sm:data-[ending-style]:duration-200 sm:data-[starting-style]:[transform:translate3d(0,8px,0)] sm:data-[starting-style]:opacity-0",
                  size.classes,
                ),
              ),
          )
          .children(
            LayerCard(h, {
              // React's LayerCard sees Body's element, not LayerCard.Primary,
              // so the card keeps its plain surface classes.
              layered: false,
              className:
                "flex max-h-[85dvh] min-h-0 w-full flex-col overflow-hidden rounded-none bg-kumo-elevated p-1.5 shadow-[0_20px_25px_-5px_rgb(0_0_0/0.03),0_8px_10px_-6px_rgb(0_0_0/0.03)] max-sm:border-t max-sm:border-kumo-hairline max-sm:pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] max-sm:shadow-xs max-sm:ring-0 sm:max-h-full sm:rounded-xl",
              children: [
                !dialog.desktop && !dialog.alert
                  ? h.div
                      .attrs({
                        "aria-hidden": "true",
                        class: "flex shrink-0 justify-center pt-1.5 pb-3",
                      })
                      .children(
                        h.div.class("h-1 w-10 rounded-full bg-kumo-fill"),
                      )
                  : null,
                dialog
                  .content(
                    h.div.class("flex min-h-0 flex-col overflow-visible"),
                  )
                  .children(
                    find("body")!.render(context) as any,
                    dialog.desktop ? (actions as any) : null,
                  ),
              ],
            }),
          ),
      ),
  );
};

export interface LayerDialogSeparatorProps {
  readonly className?: string | undefined;
}

const Separator = <M>(h: Html.H<M>, props: LayerDialogSeparatorProps = {}) =>
  h.hr.class(
    cn("-mx-4 my-4 h-px border-0 bg-kumo-hairline sm:-mx-4.5", props.className),
  );

/** LayerDialog compound component. Mirrors `@cloudflare/kumo`'s `LayerDialog`. */
export const LayerDialog = {
  Root,
  Alert,
  Trigger,
  Content,
  Title,
  Description,
  Body,
  Separator,
  Action,
  Actions,
};
