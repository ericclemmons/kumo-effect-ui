/**
 * Tooltip, on the kit's headless `Tooltip`.
 *
 * Base UI's DOM, with two differences Effect UI needs:
 *
 * - A view returns one node, so the trigger and the popup's portal share a
 *   `<span data-kumo-fragment style="display:contents">`. It takes no box.
 * - The portal is a manual popover in the top layer, drawn in place, instead
 *   of a `<div>` appended to `document.body`. It is at the document's origin
 *   with an empty box, so the popup lands where Base UI puts it.
 *
 * The kit writes `data-tooltip-trigger` on the trigger to find it again.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Tooltip as KitTooltip, TooltipProvider as KitTooltipProvider } from "effect/ui/kit";
import { cn } from "../../utils/cn.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import type { Children } from "../../utils/props.ts";

/** Tooltip side variant definitions mapping positions to their Tailwind classes. */
export const KUMO_TOOLTIP_VARIANTS = {
  side: {
    top: { classes: "", description: "Tooltip appears above the trigger" },
    bottom: { classes: "", description: "Tooltip appears below the trigger" },
    left: { classes: "", description: "Tooltip appears to the left of the trigger" },
    right: { classes: "", description: "Tooltip appears to the right of the trigger" },
  },
} as const;

export const KUMO_TOOLTIP_DEFAULT_VARIANTS = { side: "top" } as const;

export type KumoTooltipSide = keyof typeof KUMO_TOOLTIP_VARIANTS.side;

export interface KumoTooltipVariantsProps {
  /** @default "top" */
  readonly side?: KumoTooltipSide | undefined;
}

export function tooltipVariants({ side = KUMO_TOOLTIP_DEFAULT_VARIANTS.side }: KumoTooltipVariantsProps = {}) {
  return cn(
    "flex origin-[var(--transform-origin)] flex-col rounded-md bg-kumo-base px-2.5 py-1.5 text-sm text-kumo-default",
    "shadow-md outline-1 outline-kumo-line",
    "transition-[transform,scale,opacity] duration-150",
    "data-[starting-style]:scale-90 data-[starting-style]:opacity-0",
    "data-[ending-style]:scale-90 data-[ending-style]:opacity-0",
    "data-[instant]:duration-0",
    resolveVariant(KUMO_TOOLTIP_VARIANTS.side, side, KUMO_TOOLTIP_DEFAULT_VARIANTS.side).classes,
  );
}

const POPUP_CLASSES = cn(
  "flex origin-[var(--transform-origin)] flex-col rounded-md bg-kumo-base px-2.5 py-1.5 text-sm text-kumo-default",
  "shadow-md outline outline-kumo-line",
  "transition-[transform,scale,opacity] duration-150",
  "data-[starting-style]:scale-90 data-[starting-style]:opacity-0",
  "data-[ending-style]:scale-90 data-[ending-style]:opacity-0",
  "data-[instant]:duration-0",
  "kumo-tooltip-popup",
);

const ARROW_CLASSES = cn(
  "flex",
  "data-[side=bottom]:top-[-8px]",
  "data-[side=left]:right-[-13px] data-[side=left]:rotate-90",
  "data-[side=right]:left-[-13px] data-[side=right]:-rotate-90",
  "data-[side=top]:bottom-[-8px] data-[side=top]:rotate-180",
);

// The kit's portal box: empty, nothing visible, at the document's origin.
export const PORTAL_STYLE =
  "position:absolute;inset:0 auto auto 0;width:0;height:0;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:visible;background:transparent;color:inherit";

const frame = (view: Window | null, f: () => void) =>
  view ? view.requestAnimationFrame(f) : setTimeout(f, 0);

/**
 * Tells a component when a popup in `node` rendered its first open frame
 * (`started`), and when the transitions of a close finished (`finished`).
 * Base UI's `data-starting-style` / `data-ending-style` lifecycle.
 */
export const makePresence = <M>(name: string, messages: { readonly started: M; readonly finished: M }) =>
  Mount.makeStream(name, { args: { open: Schema.Boolean } }, (node: HTMLElement, args, changes) =>
    Stream.callback<M>((queue) => {
      const view = node.ownerDocument.defaultView;
      let generation = 0;
      const opening = () => {
        const current = ++generation;
        frame(view, () =>
          frame(view, () => {
            if (current === generation) Queue.offerUnsafe(queue, messages.started);
          }),
        );
      };
      const closing = () => {
        const current = ++generation;
        frame(view, () => {
          if (current !== generation) return;
          const running = [...node.querySelectorAll("*")].flatMap((element) =>
            (element.getAnimations?.() ?? []).filter((animation) => {
              const end = animation.effect?.getComputedTiming().endTime;
              return typeof end === "number" && Number.isFinite(end);
            }),
          );
          void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
            if (current === generation) Queue.offerUnsafe(queue, messages.finished);
          });
        });
      };
      return Effect.acquireRelease(
        Effect.sync(() => {
          if (args.open) opening();
          else closing();
        }).pipe(
          Effect.andThen(
            Effect.forkScoped(
              Stream.runForEach(changes, (next) =>
                Effect.sync(() => (next.open ? opening() : closing())),
              ),
            ),
          ),
        ),
        () =>
          Effect.sync(() => {
            generation++;
          }),
      );
    }),
  );

const TooltipRootMessage = UiSchema.TaggedEnum({
  RequestedOpenTooltip: {},
  RequestedCloseTooltip: {},
  StartedPresence: {},
  FinishedPresence: {},
});

export const TooltipRootEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

const TrackTooltipPresence = makePresence<typeof TooltipRootMessage.Type>("TrackTooltipPresence", {
  started: TooltipRootMessage.StartedPresence(),
  finished: TooltipRootMessage.FinishedPresence(),
});

export const TooltipSide = Schema.Literals(["top", "bottom", "left", "right"]);
export const TooltipAlign = Schema.Literals(["start", "center", "end"]);

/**
 * Base UI's `Tooltip.Root` + `Trigger` + `Portal` + `Positioner` + `Popup` +
 * `Arrow`: open state (controlled with `open`, or its own from
 * `defaultOpen`), hover and focus timing, placement and presence.
 */
export const TooltipRoot = Html.component({
  name: "KumoTooltip",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.optional(Schema.Boolean),
    disabled: Schema.optional(Schema.Boolean),
    delay: Schema.optional(Schema.Number),
    closeDelay: Schema.optional(Schema.Number),
    side: Schema.optional(TooltipSide),
    align: Schema.optional(TooltipAlign),
    sideOffset: Schema.optional(Schema.Number),
  }),
  model: Schema.Struct({ open: Schema.Boolean, mounted: Schema.Boolean, started: Schema.Boolean }),
  message: TooltipRootMessage,
  events: TooltipRootEvents,
  restore: false,
}).make({
  init: ($) => {
    const open = $.props.open ?? $.props.defaultOpen ?? false;
    return { open, mounted: open, started: false };
  },
  update: {
    RequestedOpenTooltip: ($) =>
      $.evolve({ open: true, mounted: true, started: false }).emit(TooltipRootEvents.ChangedOpen({ open: true })),
    RequestedCloseTooltip: ($) => $.evolve({ open: false }).emit(TooltipRootEvents.ChangedOpen({ open: false })),
    StartedPresence: ($) => $.evolve({ started: true, mounted: true }),
    FinishedPresence: ($) =>
      ($.props.open ?? $.model.open) ? $.model : $.evolve({ mounted: false, started: false }),
  },
  parts: (p, model) => {
    const open = (p.props.open ?? model.open) && p.props.disabled !== true;
    const rendered = open || model.mounted;
    const status = open ? (model.started ? null : "starting") : rendered ? "ending" : null;
    const triggerId = p.id("trigger");
    const portalId = p.id("portal");
    return p.child(KitTooltip, {
      props: {
        open,
        topLayer: false,
        sideOffset: p.props.sideOffset ?? 10,
        ...(p.props.disabled !== undefined ? { disabled: p.props.disabled } : {}),
        ...(p.props.delay !== undefined ? { delay: p.props.delay } : {}),
        ...(p.props.closeDelay !== undefined ? { closeDelay: p.props.closeDelay } : {}),
        ...(p.props.side !== undefined ? { side: p.props.side } : {}),
        ...(p.props.align !== undefined ? { align: p.props.align } : {}),
      },
      onEmit: {
        RequestedOpen: () => TooltipRootMessage.RequestedOpenTooltip(),
        RequestedClose: () => TooltipRootMessage.RequestedCloseTooltip(),
      },
      parts: (tooltip) => {
        const transition = <B extends { attr(name: string, value: string | undefined): B }>(b: B): B =>
          b
            .attr("data-starting-style", status === "starting" ? "" : undefined)
            .attr("data-ending-style", status === "ending" ? "" : undefined);
        return {
          open,
          rendered,
          side: tooltip.side,
          align: tooltip.align,
          trigger: p.part(tooltip.trigger, (b) =>
            b
              .attr("id", triggerId)
              // Base UI drops it from a disabled trigger once it hydrates.
              .attr("data-base-ui-tooltip-trigger", p.props.disabled === true ? undefined : ""),
          ),
          portal: p.part("div", (b) =>
            b
              .attrs({ id: portalId, "data-base-ui-portal": "" })
              .attr("style", PORTAL_STYLE)
              .popover("manual", rendered)
              .onMount(TrackTooltipPresence({ open })),
          ),
          // The portal's box is empty, so the positioner sizes to its content
          // as Base UI's does against the page.
          positioner: p.part(tooltip.positioner, (b) =>
            b.attr("hidden", undefined).style({ width: "max-content" } as Html.Style),
          ),
          // The kit's `sideOffset` is padding on the positioner, so the arrow
          // measures from the popup, where Base UI's positioner starts.
          popup: p.part(tooltip.popup, (b) =>
            transition(b)
              .attrs({ tabindex: "-1", "data-base-ui-focusable": "" })
              .style({ position: "relative" } as Html.Style),
          ),
          arrow: p.part(tooltip.arrow, (b) => transition(b)),
        };
      },
    });
  },
});

export const TooltipProvider = KitTooltipProvider;

/** Arrow SVG with three paths for proper border rendering in both light and dark modes. */
const ArrowSvg = <M>(h: Html.H<M>) =>
  h.svg.attrs({ width: "20", height: "10", viewBox: "0 0 20 10", fill: "none" }).children(
    h.path
      .attr(
        "d",
        "M9.66437 2.60207L4.80758 6.97318C4.07308 7.63423 3.11989 8 2.13172 8H0V10H20V8H18.5349C17.5468 8 16.5936 7.63423 15.8591 6.97318L11.0023 2.60207C10.622 2.2598 10.0447 2.25979 9.66437 2.60207Z",
      )
      .attr("class", "fill-kumo-base"),
    h.path
      .attr(
        "d",
        "M8.99542 1.85876C9.75604 1.17425 10.9106 1.17422 11.6713 1.85878L16.5281 6.22989C17.0789 6.72568 17.7938 7.00001 18.5349 7.00001L15.89 7L11.0023 2.60207C10.622 2.2598 10.0447 2.2598 9.66436 2.60207L4.77734 7L2.13171 7.00001C2.87284 7.00001 3.58774 6.72568 4.13861 6.22989L8.99542 1.85876Z",
      )
      .attr("class", "fill-kumo-arrow-edge"),
    h.path
      .attr(
        "d",
        "M10.3333 3.34539L5.47654 7.71648C4.55842 8.54279 3.36693 9 2.13172 9H0V8H2.13172C3.11989 8 4.07308 7.63423 4.80758 6.97318L9.66437 2.60207C10.0447 2.25979 10.622 2.2598 11.0023 2.60207L15.8591 6.97318C16.5936 7.63423 17.5468 8 18.5349 8H20V9H18.5349C17.2998 9 16.1083 8.54278 15.1901 7.71648L10.3333 3.34539Z",
      )
      .attr("class", "fill-kumo-arrow-stroke"),
  );

type TooltipParts = Parameters<Parameters<typeof TooltipRoot>[1]["view"] & {}>[0];

const tooltipPortal = <M>(h: Html.H<M>, tooltip: TooltipParts, content: unknown) =>
  tooltip.rendered
    ? tooltip.portal(h.div).children(
        tooltip.positioner(h.div.class("max-w-[var(--available-width)]")).children(
          tooltip.popup(h.div.class(POPUP_CLASSES)).children(
            tooltip.arrow(h.div.class(ARROW_CLASSES)).children(ArrowSvg(h)),
            content as any,
          ),
        ),
      )
    : null;

/** A builder a tooltip can use as its trigger, such as a Button's. */
export type TooltipTriggerElement = View.PartTarget<"button" | "a">;

/** Tooltip props. Mirrors `@cloudflare/kumo`'s `TooltipProps`. */
export interface TooltipProps<M> extends KumoTooltipVariantsProps {
  /** Content to display inside the tooltip popup. */
  readonly content: Children<M>;
  /** Trigger content, inside Kumo's own `<button>` (ignored with `render`). */
  readonly children?: Children<M> | undefined;
  /** Element to render as the trigger, such as `Button(h, {...})`. */
  readonly render?: TooltipTriggerElement | undefined;
  readonly align?: "start" | "center" | "end" | undefined;
  readonly className?: string | undefined;
  /** @default 0 */
  readonly closeDelay?: number | undefined;
  /** @default 600 */
  readonly delay?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  /** Controlled open state; pair with `onOpenChange`. */
  readonly open?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  /** Tells several tooltips under one parent apart. */
  readonly key?: string | undefined;
}

const defined = <T extends Record<string, unknown>>(record: T) =>
  Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined)) as {
    [K in keyof T]: Exclude<T[K], undefined>;
  };

/**
 * Accessible popup that shows additional information on hover/focus.
 *
 * ```ts
 * Tooltip(h, { content: "Save changes", render: Button(h, { variant: "primary", children: "Save" }) })
 * ```
 */
export const Tooltip = <M>(h: Html.H<M>, props: TooltipProps<M>) => {
  const { content, children, render, className, onOpenChange } = props;
  const useRender = render !== undefined;
  const triggerTabIndex = !useRender && props.disabled ? "-1" : undefined;
  return TooltipRoot(h, {
    ...(props.key !== undefined ? { key: props.key } : {}),
    props: defined({
      open: props.open,
      defaultOpen: props.defaultOpen,
      disabled: props.disabled,
      delay: props.delay,
      closeDelay: props.closeDelay,
      side: props.side,
      align: props.align,
    }),
    onEmit: { ChangedOpen: ({ open }) => onOpenChange?.(open) },
    view: (tooltip) => {
      const triggerClass = cn(
        !useRender && "m-0 inline-flex h-auto min-h-0 items-center border-none bg-transparent p-0 shadow-none",
        "cursor-default",
        className,
      );
      // Base UI hands the trigger's className to the rendered component,
      // which merges it with its own through `cn`.
      const renderClass = (element: any) =>
        element.attr("class", cn(element.elementAttrs?.class, "cursor-default", className));
      const trigger = useRender
        ? tooltip.trigger(renderClass(render))
        : tooltip
            .trigger(h.button.attr("type", "button").class(triggerClass).attr("tabindex", triggerTabIndex))
            .children(children as any);
      return h.span
        .attr("data-kumo-fragment", "")
        .style({ display: "contents" })
        .children(trigger, tooltipPortal(h, tooltip, content));
    },
  });
};

/**
 * What `<Tooltip content={title} render={element} />` draws for a titled
 * Button or LinkButton.
 */
export const tooltipTrigger = <M>(h: Html.H<M>, element: TooltipTriggerElement, content: string | number) =>
  TooltipRoot(h, {
    key: `title:${content}`,
    props: {},
    onEmit: { ChangedOpen: () => undefined },
    view: (tooltip) =>
      h.span
        .attr("data-kumo-fragment", "")
        .style({ display: "contents" })
        .children(
          // A DOM element as `render`: Base UI appends the class.
          tooltip.trigger((element as any).class("cursor-default")),
          tooltipPortal(h, tooltip, String(content)),
        ),
  });
