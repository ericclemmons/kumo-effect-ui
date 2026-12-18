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
import {
  Tooltip as KitTooltip,
  TooltipProvider as KitTooltipProvider,
} from "effect/ui/kit";
import { cn } from "../../utils/cn.ts";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { ArrowSvg, fragment } from "../../utils/overlay.ts";
import type { Children } from "../../utils/props.ts";

/** Tooltip side variant definitions mapping positions to their Tailwind classes. */
export const KUMO_TOOLTIP_VARIANTS = {
  side: {
    top: { classes: "", description: "Tooltip appears above the trigger" },
    bottom: { classes: "", description: "Tooltip appears below the trigger" },
    left: {
      classes: "",
      description: "Tooltip appears to the left of the trigger",
    },
    right: {
      classes: "",
      description: "Tooltip appears to the right of the trigger",
    },
  },
} as const;

export const KUMO_TOOLTIP_DEFAULT_VARIANTS = { side: "top" } as const;

export type KumoTooltipSide = keyof typeof KUMO_TOOLTIP_VARIANTS.side;

export interface KumoTooltipVariantsProps {
  /** @default "top" */
  readonly side?: KumoTooltipSide | undefined;
}

export function tooltipVariants({
  side = KUMO_TOOLTIP_DEFAULT_VARIANTS.side,
}: KumoTooltipVariantsProps = {}) {
  return cn(
    "flex origin-[var(--transform-origin)] flex-col rounded-md bg-kumo-base px-2.5 py-1.5 text-sm text-kumo-default",
    "shadow-md outline-1 outline-kumo-line",
    "transition-[transform,scale,opacity] duration-150",
    "data-[starting-style]:scale-90 data-[starting-style]:opacity-0",
    "data-[ending-style]:scale-90 data-[ending-style]:opacity-0",
    "data-[instant]:duration-0",
    resolveVariant(
      KUMO_TOOLTIP_VARIANTS.side,
      side,
      KUMO_TOOLTIP_DEFAULT_VARIANTS.side,
    ).classes,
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
// Base UI portals to <body>, so popups take the page's text settings, not
// those of the element they're drawn in (such as ClipboardText's
// `font-mono`, or a heading's line-height).
export const PORTAL_FONT = "var(--default-font-family,inherit)";
// Tailwind's preflight line-height on <html>, which a <body> portal inherits.
export const PORTAL_LINE_HEIGHT = "1.5";
export const PORTAL_TEXT = {
  fontFamily: PORTAL_FONT,
  lineHeight: PORTAL_LINE_HEIGHT,
} as const;
export const PORTAL_STYLE = `position:absolute;inset:0 auto auto 0;width:0;height:0;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:visible;background:transparent;color:inherit;font-family:${PORTAL_FONT};line-height:${PORTAL_LINE_HEIGHT}`;

const frame = (view: Window | null, f: () => void) =>
  view ? view.requestAnimationFrame(f) : setTimeout(f, 0);

/**
 * Tells a component when a popup in `node` rendered its first open frame
 * (`started`), and when the transitions of a close finished (`finished`).
 * Base UI's `data-starting-style` / `data-ending-style` lifecycle.
 */
export const makePresence = <M>(
  name: string,
  messages: { readonly started: M; readonly finished: M },
) =>
  Mount.makeStream(
    name,
    { args: { open: Schema.Boolean } },
    (node: HTMLElement, args, changes) =>
      Stream.callback<M>((queue) => {
        const view = node.ownerDocument.defaultView;
        let generation = 0;
        const opening = () => {
          const current = ++generation;
          frame(view, () =>
            frame(view, () => {
              if (current === generation)
                Queue.offerUnsafe(queue, messages.started);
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
            void Promise.allSettled(
              running.map((animation) => animation.finished),
            ).then(() => {
              if (current === generation)
                Queue.offerUnsafe(queue, messages.finished);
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
  DisabledTooltip: {},
  RequestedOpenTooltip: {},
  RequestedCloseTooltip: {},
  StartedPresence: {},
  FinishedPresence: {},
});

export const TooltipRootEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

const TrackTooltipPresence = makePresence<typeof TooltipRootMessage.Type>(
  "TrackTooltipPresence",
  {
    started: TooltipRootMessage.StartedPresence(),
    finished: TooltipRootMessage.FinishedPresence(),
  },
);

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
    /** Whether a press on the trigger closes the tooltip. @default true */
    closeOnClick: Schema.optional(Schema.Boolean),
    /** The trigger's id, for a caller that anchors something else to it. */
    triggerId: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    mounted: Schema.Boolean,
    started: Schema.Boolean,
  }),
  message: TooltipRootMessage,
  events: TooltipRootEvents,
  restore: false,
}).make({
  init: ($) => {
    const open = $.props.open ?? $.props.defaultOpen ?? false;
    return { open, mounted: open, started: false };
  },
  // Base UI closes a tooltip that becomes disabled, so it stays closed after
  // `disabled` clears until the next hover or focus.
  onPropsChange: (props, previous) =>
    props.disabled === true && previous.disabled !== true
      ? TooltipRootMessage.DisabledTooltip()
      : undefined,
  update: {
    DisabledTooltip: ($) =>
      $.model.open
        ? $.evolve({ open: false }).emit(
            TooltipRootEvents.ChangedOpen({ open: false }),
          )
        : $,
    // Base UI drops open requests while disabled.
    RequestedOpenTooltip: ($) =>
      $.props.disabled === true
        ? $
        : $.evolve({ open: true, mounted: true, started: false }).emit(
            TooltipRootEvents.ChangedOpen({ open: true }),
          ),
    RequestedCloseTooltip: ($) =>
      $.evolve({ open: false }).emit(
        TooltipRootEvents.ChangedOpen({ open: false }),
      ),
    StartedPresence: ($) => $.evolve({ started: true, mounted: true }),
    FinishedPresence: ($) =>
      ($.props.open ?? $.model.open) && $.props.disabled !== true
        ? $.model
        : $.evolve({ mounted: false, started: false }),
  },
  parts: (p, model) => {
    const open = (p.props.open ?? model.open) && p.props.disabled !== true;
    const rendered = open || model.mounted;
    const status = open
      ? model.started
        ? null
        : "starting"
      : rendered
        ? "ending"
        : null;
    const triggerId = p.props.triggerId ?? p.id("trigger");
    const portalId = p.id("portal");
    return p.child(KitTooltip, {
      props: {
        open,
        topLayer: false,
        sideOffset: p.props.sideOffset ?? 10,
        ...(p.props.disabled !== undefined
          ? { disabled: p.props.disabled }
          : {}),
        ...(p.props.delay !== undefined ? { delay: p.props.delay } : {}),
        ...(p.props.closeDelay !== undefined
          ? { closeDelay: p.props.closeDelay }
          : {}),
        ...(p.props.side !== undefined ? { side: p.props.side } : {}),
        ...(p.props.align !== undefined ? { align: p.props.align } : {}),
        ...(p.props.closeOnClick !== undefined
          ? { closeOnClick: p.props.closeOnClick }
          : {}),
      },
      onEmit: {
        RequestedOpen: () => TooltipRootMessage.RequestedOpenTooltip(),
        RequestedClose: () => TooltipRootMessage.RequestedCloseTooltip(),
      },
      parts: (tooltip) => {
        const transition = <
          B extends { attr(name: string, value: string | undefined): B },
        >(
          b: B,
        ): B =>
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
              .attr(
                "data-base-ui-tooltip-trigger",
                p.props.disabled === true ? undefined : "",
              ),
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
            b
              .attr("hidden", undefined)
              .style({ width: "max-content" } as Html.Style),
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

/**
 * The kit's provider. It runs `view` again when a tooltip in it mounts, in
 * the same pass, so the view's `scopedKey` counts restart on each run: the
 * tooltips keep their keys, and their triggers aren't replaced.
 */
export const TooltipProvider = ((h: Html.H<any>, options: any) =>
  KitTooltipProvider(h, {
    ...options,
    view: restartScopedKeys(h, options.view),
  })) as typeof KitTooltipProvider;

type TooltipParts = Parameters<
  Parameters<typeof TooltipRoot>[1]["view"] & {}
>[0];

const tooltipPortal = <M>(
  h: Html.H<M>,
  tooltip: TooltipParts,
  content: unknown,
) =>
  tooltip.rendered
    ? tooltip
        .portal(h.div)
        .children(
          tooltip
            .positioner(h.div.class("max-w-[var(--available-width)]"))
            .children(
              tooltip
                .popup(h.div.class(POPUP_CLASSES))
                .children(
                  tooltip
                    .arrow(h.div.class(ARROW_CLASSES))
                    .children(ArrowSvg(h)),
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
  /**
   * How the trigger's class joins `render`'s: `"merge"` through `cn`, as a
   * Kumo component taking `className` does, or `"append"`, as Base UI does
   * for a plain DOM element such as `h.button`.
   * @default "merge"
   */
  readonly renderClass?: "merge" | "append" | undefined;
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
  Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  ) as {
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
    // Sibling tooltips would otherwise share a key, which Effect UI refuses.
    key: props.key ?? scopedKey(h, "tooltip", "tooltip"),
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
    view: restartScopedKeys(h, (tooltip) => {
      const triggerClass = cn(
        !useRender &&
          "m-0 inline-flex h-auto min-h-0 items-center border-none bg-transparent p-0 shadow-none",
        "cursor-default",
        className,
      );
      // Base UI hands the trigger's className to the rendered component,
      // which merges it with its own through `cn`.
      const renderClass = (element: any) =>
        props.renderClass === "append"
          ? element.class(cn("cursor-default", className))
          : element.attr(
              "class",
              cn(element.elementAttrs?.class, "cursor-default", className),
            );
      const trigger = useRender
        ? tooltip.trigger(renderClass(render))
        : tooltip
            .trigger(
              h.button
                .attr("type", "button")
                .class(triggerClass)
                .attr("tabindex", triggerTabIndex),
            )
            .children(children as any);
      return fragment(h, trigger, tooltipPortal(h, tooltip, content));
    }),
  });
};

/**
 * What `<Tooltip content={title} render={element} />` draws for a titled
 * Button or LinkButton.
 */
export const tooltipTrigger = <M>(
  h: Html.H<M>,
  element: TooltipTriggerElement,
  content: string | number,
  /** Tells sibling triggers apart (see `autoId`). */
  key: string = `title:${content}`,
) => {
  const node = TooltipRoot(h, {
    key,
    props: {},
    onEmit: { ChangedOpen: () => undefined },
    view: restartScopedKeys(h, (tooltip) =>
      fragment(
        h,
        // A DOM element as `render`: Base UI appends the class.
        tooltip.trigger((element as any).class("cursor-default")),
        tooltipPortal(h, tooltip, String(content)),
      )),
  });
  if (typeof node === "object" && node !== null)
    tooltipSources.set(node, { element, content, key });
  return node;
};

interface TooltipSource {
  readonly element: TooltipTriggerElement;
  readonly content: string | number;
  readonly key: string;
}

const tooltipSources = new WeakMap<object, TooltipSource>();

/**
 * Base UI's `render` merging through a titled Button: when `node` is
 * `tooltipTrigger`'s result, wraps its button with `wrap` (a menu or popover
 * trigger) and puts the tooltip back around it, so one button carries both.
 * Returns `undefined` for anything else.
 */
export const retargetTooltip = <M>(
  h: Html.H<M>,
  node: unknown,
  wrap: (element: TooltipTriggerElement) => unknown,
) => {
  const source =
    typeof node === "object" && node !== null
      ? tooltipSources.get(node)
      : undefined;
  return source
    ? tooltipTrigger(
        h,
        wrap(source.element) as TooltipTriggerElement,
        source.content,
        source.key,
      )
    : undefined;
};
