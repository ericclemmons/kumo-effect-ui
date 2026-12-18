/**
 * Popover, on the kit's headless `Popover`.
 *
 * React's compound parts become functions of the root's parts:
 *
 * ```ts
 * Popover.Root(h, {
 *   side: "bottom",
 *   children: (popover) => [
 *     Popover.Trigger(h, popover, { render: Button(h, { children: "Open" }) }),
 *     Popover.Content(h, popover, { children: [Popover.Title(h, popover, { children: "Title" })] }),
 *   ],
 * })
 * ```
 *
 * Placement (`side`, `align`, `sideOffset`, `alignOffset`, `positionMethod`)
 * belongs to the kit's root, so `Popover.Root` takes it; `Popover.Content`
 * accepts it too and the fixture renderer lifts it to the root.
 *
 * DOM differences from Base UI: the trigger and portal share a
 * `data-kumo-fragment` span, the portal is a top-layer popover drawn in place
 * (see tooltip.ts), and the kit writes `data-dialog-trigger` on the trigger.
 */
import { Schema } from "effect";
import { UiSchema, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Html as HtmlModule } from "effect/ui/html";
import { Popover as KitPopover, Positioning } from "effect/ui/kit";
import { cn } from "../../utils/cn.ts";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import { PORTAL_TEXT, retargetTooltip } from "../tooltip/tooltip.ts";
import { ArrowSvg, fragment } from "../../utils/overlay.ts";
import type { Children } from "../../utils/props.ts";

/** Popover side variant definitions mapping positions to their Tailwind classes. */
export const KUMO_POPOVER_VARIANTS = {
  side: {
    top: { classes: "", description: "Popover appears above the trigger" },
    bottom: { classes: "", description: "Popover appears below the trigger" },
    left: {
      classes: "",
      description: "Popover appears to the left of the trigger",
    },
    right: {
      classes: "",
      description: "Popover appears to the right of the trigger",
    },
  },
} as const;

export const KUMO_POPOVER_DEFAULT_VARIANTS = { side: "bottom" } as const;

export type KumoPopoverSide = keyof typeof KUMO_POPOVER_VARIANTS.side;

export interface KumoPopoverVariantsProps {
  /** @default "bottom" */
  readonly side?: KumoPopoverSide | undefined;
}

const popupBaseClassName =
  "flex flex-col rounded-lg bg-kumo-base px-4 py-3 text-sm text-kumo-default shadow-md outline outline-kumo-line kumo-popover-popup";

const Side = Schema.Literals(["top", "bottom", "left", "right"]);
const Align = Schema.Literals(["start", "center", "end"]);

const PopoverRootMessage = UiSchema.TaggedEnum({
  RequestedOpenPopover: { triggerId: Schema.NullOr(Schema.String) },
  RequestedClosePopover: {},
});

export const PopoverRootEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

/** Base UI's `Popover.Root`: open state (controlled with `open`, or its own) over the kit popover. */
export const PopoverRoot = HtmlModule.component({
  name: "KumoPopover",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.optional(Schema.Boolean),
    modal: Schema.optional(
      Schema.Union([Schema.Boolean, Schema.Literal("trap-focus")]),
    ),
    side: Schema.optional(Side),
    align: Schema.optional(Align),
    sideOffset: Schema.optional(Schema.Number),
    alignOffset: Schema.optional(Schema.Number),
    positionMethod: Schema.optional(Schema.Literals(["absolute", "fixed"])),
    anchor: Schema.optional(Schema.Union([Schema.String, Positioning.Rect])),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    triggerId: Schema.NullOr(Schema.String),
  }),
  message: PopoverRootMessage,
  events: PopoverRootEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.open ?? $.props.defaultOpen ?? false,
    triggerId: null,
  }),
  update: {
    RequestedOpenPopover: ($, { triggerId }) =>
      $.evolve({ open: true, triggerId }).emit(
        PopoverRootEvents.ChangedOpen({ open: true }),
      ),
    RequestedClosePopover: ($) =>
      $.evolve({ open: false }).emit(
        PopoverRootEvents.ChangedOpen({ open: false }),
      ),
  },
  parts: (p, model) => {
    const open = p.props.open ?? model.open;
    const portalId = p.id("portal");
    return p.child(KitPopover, {
      props: {
        open,
        triggerId: model.triggerId,
        side: p.props.side ?? KUMO_POPOVER_DEFAULT_VARIANTS.side,
        align: p.props.align ?? "center",
        sideOffset: p.props.sideOffset ?? 8,
        alignOffset: p.props.alignOffset ?? 0,
        positionMethod: p.props.positionMethod ?? "absolute",
        ...(p.props.modal !== undefined ? { modal: p.props.modal } : {}),
        ...(p.props.anchor !== undefined ? { anchor: p.props.anchor } : {}),
      },
      onEmit: {
        RequestedOpen: ({ triggerId }) =>
          PopoverRootMessage.RequestedOpenPopover({ triggerId }),
        RequestedClose: () => PopoverRootMessage.RequestedClosePopover(),
        Settled: () => undefined,
      },
      parts: (popover) => ({
        open,
        mounted: popover.mounted,
        trigger: <B extends View.PartTarget<"button">>(
          element: B,
          options: PopoverTriggerOptions = {},
        ): ReturnType<B["attr"]> =>
          popover.trigger({
            ...options,
            element: (element as any).attrs({
              tabindex: "0",
              "data-base-ui-click-trigger": "",
            }),
          }),
        portal: p.part(popover.portal, (b) =>
          b
            .attrs({ id: portalId, "data-base-ui-portal": "" })
            .style(PORTAL_TEXT as Html.Style),
        ),
        // Sizes to its content, as Base UI's does against the page.
        positioner: <B extends View.PartTarget<"div">>(
          element: B,
        ): ReturnType<B["attr"]> =>
          (popover.positioner as any)(element).style({ width: "max-content" }),
        // The kit's `sideOffset` is padding on the positioner, so the arrow
        // measures from the popup, where Base UI's positioner starts.
        popup: p.part(popover.popup, (b) =>
          b.style({ position: "relative" } as Html.Style),
        ),
        backdrop: popover.backdrop,
        viewport: popover.viewport,
        arrow: popover.arrow,
        title: popover.title,
        description: popover.description,
        close: popover.close,
      }),
    });
  },
});

/** Base UI's hover options on `Popover.Trigger`, which the kit's trigger part takes. */
export interface PopoverTriggerOptions {
  /** Opens the popover when the mouse rests on the trigger. */
  readonly openOnHover?: boolean | undefined;
  /** Milliseconds before a hover opens it. @default 300 */
  readonly delay?: number | undefined;
  /** Milliseconds after the pointer leaves before a hover-opened popover closes. @default 0 */
  readonly closeDelay?: number | undefined;
  readonly disabled?: boolean | undefined;
}

export type PopoverParts = Parameters<
  NonNullable<Parameters<typeof PopoverRoot>[1]["view"]>
>[0];

const defined = <T extends Record<string, unknown>>(record: T) =>
  Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  ) as {
    [K in keyof T]: Exclude<T[K], undefined>;
  };

type PopoverAlign = "start" | "center" | "end";

export interface PopoverPositionProps extends KumoPopoverVariantsProps {
  readonly align?: PopoverAlign | undefined;
  /** @default 8 */
  readonly sideOffset?: number | undefined;
  /** @default 0 */
  readonly alignOffset?: number | undefined;
  /** @default "absolute" */
  readonly positionMethod?: "absolute" | "fixed" | undefined;
  /**
   * What to place the popup against instead of the trigger: an element's
   * `id`, or a rectangle in viewport pixels. React takes an element or a
   * virtual element; a `DOMRect` works here as `{ x, y, width, height }`.
   */
  readonly anchor?: string | Positioning.Rect | undefined;
}

export interface PopoverRootProps<M> extends PopoverPositionProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly modal?: boolean | "trap-focus" | undefined;
  /** Tells several popovers under one parent apart. */
  readonly key?: string | undefined;
  /** The trigger and the content, drawn with the popover's parts. */
  readonly children: (
    popover: PopoverParts,
  ) => ReadonlyArray<View.Input<M, any>>;
}

const Root = <M>(h: Html.H<M>, props: PopoverRootProps<M>) =>
  PopoverRoot(h, {
    // Sibling popovers would otherwise share a key, and only one would mount.
    key: props.key ?? scopedKey(h, "popover", "popover"),
    props: defined({
      open: props.open,
      defaultOpen: props.defaultOpen,
      modal: props.modal,
      side: props.side,
      align: props.align,
      sideOffset: props.sideOffset,
      alignOffset: props.alignOffset,
      positionMethod: props.positionMethod,
      anchor: props.anchor,
    }),
    onEmit: { ChangedOpen: ({ open }) => props.onOpenChange?.(open) },
    view: restartScopedKeys(h, (popover) => fragment(h, ...props.children(popover))),
  });

/** A builder a part can render as, such as a Button's. */
type RenderElement = View.PartTarget<"button">;

export interface PopoverTriggerProps<M> extends PopoverTriggerOptions {
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
  /** Element to render as the trigger, such as `Button(h, {...})`. */
  readonly render?: RenderElement | undefined;
  /** Same as `render`. @deprecated Use `render`. */
  readonly asChild?: boolean | undefined;
}

// Base UI hands a part's className to the rendered component, which merges
// it with its own through `cn`.
const renderAs = (element: any, className: string | undefined) =>
  className
    ? element.attr("class", cn(element.elementAttrs?.class, className))
    : element;

// Trigger calls itself for a titled Button; typed loosely, since its inferred
// return type would refer to itself.
const retrigger: { current: (...args: Array<any>) => unknown } = {
  current: () => null,
};

const Trigger = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverTriggerProps<M> = {},
) => {
  const { render, className, children } = props;
  // A titled Button is a tooltip around the button: trigger the button.
  const titled = retargetTooltip(h, render, (element) =>
    retrigger.current(h, popover, { ...props, render: element }),
  );
  if (titled) return titled;
  const element = render
    ? renderAs(render, className)
    : h.button
        .attr("type", "button")
        .class(className ?? "")
        .children(children as any);
  return popover.trigger(
    (element as any).attrs({
      "data-kumo-component": "Popover",
      "data-kumo-part": "trigger",
    }),
    defined({
      openOnHover: props.openOnHover,
      delay: props.delay,
      closeDelay: props.closeDelay,
      disabled: props.disabled,
    }),
  );
};
retrigger.current = Trigger;

export interface PopoverPartProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

/** Base UI's `Popover.Portal`. Drawn only while the popover is open or closing. */
const Portal = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverPartProps<M> = {},
) => {
  if (!popover.mounted && !popover.open) return null;
  return popover
    .portal(h.div)
    ?.children(...(childList(props.children) as Array<any>));
};

/**
 * Base UI's `Popover.Positioner`. Placement belongs to the kit's root, so
 * pass `side`, `align`, offsets and `anchor` to `Popover.Root`; the fixture
 * renderer lifts them from here.
 */
export interface PopoverPositionerProps<M>
  extends PopoverPartProps<M>, PopoverPositionProps {}

const Positioner = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverPositionerProps<M> = {},
) =>
  popover
    .positioner(props.className ? h.div.class(props.className) : h.div)
    .children(...(childList(props.children) as Array<any>));

/** Base UI's `Popover.Popup`, with Kumo's classes. */
const Popup = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverPartProps<M> = {},
) =>
  popover
    .popup(
      h.div
        .attrs({ "data-kumo-component": "Popover", "data-kumo-part": "popup" })
        .class(
          cn(
            popupBaseClassName,
            "origin-(--transform-origin) transition-[transform,scale,opacity] duration-150",
            "data-starting-style:scale-90 data-starting-style:opacity-0",
            "data-ending-style:scale-90 data-ending-style:opacity-0",
            "data-instant:duration-0",
            props.className,
          ),
        ),
    )
    .children(...(childList(props.children) as Array<any>));

/** Base UI's `Popover.Backdrop`: unstyled, drawn while the popover is open. */
const Backdrop = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: Omit<PopoverPartProps<M>, "children"> = {},
) =>
  popover.backdrop(props.className ? h.div.class(props.className) : h.div) ??
  null;

/** Base UI's `Popover.Viewport`: unstyled, around content that changes with the trigger. */
const Viewport = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverPartProps<M> = {},
) =>
  popover
    .viewport(props.className ? h.div.class(props.className) : h.div)
    .children(...(childList(props.children) as Array<any>));

const childList = (children: unknown): ReadonlyArray<unknown> =>
  children === undefined ? [] : Array.isArray(children) ? children : [children];

export interface PopoverContentProps<M> extends PopoverPositionProps {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

const Content = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverContentProps<M> = {},
) => {
  if (!popover.mounted && !popover.open) return null;
  return popover.portal(h.div)?.children(
    popover.positioner(h.div).children(
      popover
        .popup(
          h.div
            .attrs({
              "data-kumo-component": "Popover",
              "data-kumo-part": "popup",
            })
            .class(
              cn(
                popupBaseClassName,
                "transition-opacity duration-150",
                "data-starting-style:opacity-0",
                "data-ending-style:opacity-0",
                "data-instant:duration-0",
                props.className,
              ),
            ),
        )
        .children(Arrow(h, popover), props.children as any),
    ),
  );
};

export interface PopoverArrowProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

const Arrow = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverArrowProps<M> = {},
) =>
  popover
    .arrow(
      h.div
        .attrs({ "data-kumo-component": "Popover", "data-kumo-part": "arrow" })
        .class(
          cn(
            "flex",
            "data-[side=bottom]:-top-2",
            "data-[side=left]:right-[-13px] data-[side=left]:rotate-90",
            "data-[side=right]:left-[-13px] data-[side=right]:-rotate-90",
            "data-[side=top]:-bottom-2 data-[side=top]:rotate-180",
            props.className,
          ),
        ),
    )
    .children((props.children as any) ?? ArrowSvg(h));

export interface PopoverTextProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

const Title = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverTextProps<M> = {},
) =>
  popover
    .title(
      h.h2.class(cn("m-0 text-base leading-6 font-medium", props.className)),
    )
    .children(props.children as any);

const Description = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverTextProps<M> = {},
) =>
  popover
    .description(
      h.p.class(
        cn("m-0 text-base leading-6 text-kumo-subtle", props.className),
      ),
    )
    .children(props.children as any);

const Close = <M>(
  h: Html.H<M>,
  popover: PopoverParts,
  props: PopoverTriggerProps<M> = {},
) => {
  const { render, className, children } = props;
  const element = render
    ? renderAs(render, className)
    : h.button
        .attr("type", "button")
        .class(className ?? "")
        .children(children as any);
  return popover.close(element as any);
};

/** Popover compound component. Mirrors `@cloudflare/kumo`'s `Popover`. */
export const Popover = {
  Root,
  Trigger,
  Portal,
  Backdrop,
  Positioner,
  Popup,
  Arrow,
  Viewport,
  Content,
  Title,
  Description,
  Close,
};
