/**
 * Sidebar. `Sidebar.Provider` is a component that holds the open, mobile,
 * peek and resize state and hands its parts to its children, as React's
 * `SidebarContext` does:
 *
 * ```ts
 * Sidebar.Provider(h, {
 *   children: (sidebar) => [
 *     Sidebar(h, sidebar, { children: [Sidebar.Content(h, { children: … }), Sidebar.Footer(h, { children: Sidebar.Trigger(h, sidebar) })] }),
 *     h.main("…"),
 *   ],
 * })
 * ```
 *
 * Parts that read the state (`Sidebar`, `MenuButton`, `Trigger`, `Close`,
 * `Rail`, `ResizeHandle`, `Collapsible`) take `sidebar`; the others are plain
 * view functions. `Sidebar.Collapsible` is a component too, and hands its own
 * parts to `CollapsibleTrigger`, `CollapsibleContent` and `MenuChevron`.
 *
 * React tells children apart by element type (the footer, a `MenuButton`
 * inside a `MenuItem`). Here the parts are registered when they are built.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { ScrollArea } from "effect/ui/kit";
import {
  Icon,
  type IconProp,
  isIconData,
  renderIconProp,
} from "../../icons/icon.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { XIcon } from "../../icons/phosphor/X.ts";
import { cn } from "../../utils/cn.ts";
import { fragment } from "../../utils/overlay.ts";
import {
  type Children,
  type PassThroughAttributes,
  passThrough,
} from "../../utils/props.ts";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import { Button } from "../button/button.ts";
import { SkeletonLine } from "../skeleton-line/skeleton-line.ts";
import { Tooltip } from "../tooltip/tooltip.ts";

// ============================================================================
// Variants (required by Kumo convention)
// ============================================================================

/** Sidebar variant definitions mapping layout, collapse, and side options. */
export const KUMO_SIDEBAR_VARIANTS = {
  variant: {
    sidebar: {
      classes: "",
      description: "Standard sidebar with border separator",
    },
    floating: {
      classes: "",
      description: "Floating sidebar with shadow and rounded corners",
    },
    inset: {
      classes: "",
      description: "Inset sidebar within the content area",
    },
  },
  collapsible: {
    icon: {
      classes: "",
      description: "Collapses to show icons only",
    },
    offcanvas: {
      classes: "",
      description: "Slides off screen when collapsed",
    },
    none: {
      classes: "",
      description: "Cannot be collapsed",
    },
  },
  side: {
    left: {
      classes: "",
      description: "Left-aligned sidebar",
    },
    right: {
      classes: "",
      description: "Right-aligned sidebar",
    },
  },
} as const;

export const KUMO_SIDEBAR_DEFAULT_VARIANTS = {
  variant: "sidebar",
  collapsible: "icon",
  side: "left",
} as const;

export const KUMO_SIDEBAR_STYLING = {
  width: {
    expanded: "16.25rem",
    icon: "57px",
  },
  mobile: {
    breakpoint: 768,
  },
} as const;

export type SidebarSide = "left" | "right";
export type SidebarVariant = "sidebar" | "floating" | "inset";
export type SidebarCollapsible = "icon" | "offcanvas" | "none";
export type SidebarState = "expanded" | "collapsed" | "peeking";

// ============================================================================
// Constants
// ============================================================================

const SIDEBAR_WIDTH = "16.25rem";
const SIDEBAR_WIDTH_ICON = "57px";
const SIDEBAR_WIDTH_ICON_PX = 57;
const SIDEBAR_EASING = "cubic-bezier(0.77, 0, 0.175, 1)";
const SIDEBAR_ANIMATION_DURATION_MS = 250;
const TRANSITION_FALLBACK_GRACE_MS = 50;
const MOBILE_BREAKPOINT = 768;
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const DEFAULT_WIDTH_PX = 256;
const MIN_WIDTH_PX = 200;
const MAX_WIDTH_PX = 480;
const KEYBOARD_STEP = 10;

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ============================================================================
// Scrolling
// ============================================================================

/**
 * Vertical alignment of the target item within the sidebar viewport.
 *
 * - `"start"` — align the item with the top of the viewport
 * - `"center"` — center the item vertically in the viewport
 * - `"end"` — align the item with the bottom of the viewport
 * - `"auto"` — no-op if the item is already visible; otherwise scroll the
 *   minimum distance (like native `scrollIntoView`'s `nearest`)
 */
export type SidebarScrollAlign = "start" | "center" | "end" | "auto";

export interface SidebarScrollToItemOptions {
  /** Where the item lands in the viewport. Defaults to `"auto"`. */
  readonly align?: SidebarScrollAlign | undefined;
  /** `"auto"` jumps instantly (default); `"smooth"` animates. `prefers-reduced-motion` forces `"auto"`. */
  readonly behavior?: "auto" | "smooth" | undefined;
}

/**
 * Vertically scrolls the sidebar viewport that contains `target`.
 *
 * Assigns `scrollTop` on the viewport instead of calling `scrollIntoView`,
 * which walks the ancestor chain and scrolls every scrollable ancestor on both
 * axes, including the `overflow-hidden` SlidingViews track and the document.
 */
const scrollWithinViewport = (
  target: HTMLElement,
  { align = "auto", behavior = "auto" }: SidebarScrollToItemOptions = {},
) => {
  const viewport = target.closest<HTMLElement>('[data-sidebar="viewport"]');
  if (!viewport) return;

  const targetRect = target.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();
  const viewportScaleY =
    viewport.offsetHeight > 0 && viewportRect.height > 0
      ? viewportRect.height / viewport.offsetHeight
      : 1;
  const itemScrollOffset =
    (targetRect.top - viewportRect.top) / viewportScaleY + viewport.scrollTop;

  let desired: number;
  if (align === "center") {
    desired =
      itemScrollOffset - (viewport.clientHeight - target.offsetHeight) / 2;
  } else if (align === "end") {
    desired = itemScrollOffset - (viewport.clientHeight - target.offsetHeight);
  } else if (align === "auto") {
    const itemBottom = itemScrollOffset + target.offsetHeight;
    const viewBottom = viewport.scrollTop + viewport.clientHeight;
    if (itemScrollOffset < viewport.scrollTop) {
      desired = itemScrollOffset;
    } else if (itemBottom > viewBottom) {
      desired = itemBottom - viewport.clientHeight;
    } else {
      return;
    }
  } else {
    desired = itemScrollOffset;
  }

  const clamped = Math.max(
    0,
    Math.min(desired, viewport.scrollHeight - viewport.clientHeight),
  );
  viewport.scrollTo({
    top: clamped,
    behavior: reducedMotion() ? "auto" : behavior,
  });
};

const findItem = (root: ParentNode, id: string) =>
  root.querySelector<HTMLElement>(`[data-sidebar-item-id="${CSS.escape(id)}"]`);

/**
 * Scrolls a tagged nav item (`itemId` on `MenuItem` or `MenuButton`) into its
 * sidebar viewport. React's `useSidebar().scrollToItem`; `root` is the
 * document or any element around the sidebar. No-op when the item isn't
 * mounted.
 */
export const scrollSidebarToItem = (
  root: ParentNode,
  id: string,
  options: SidebarScrollToItemOptions = {},
) => {
  const target = findItem(root, id);
  if (target) scrollWithinViewport(target, options);
};

/** React's `useSidebar().scrollItemIntoView`: scrolls only when the item is outside its viewport. */
export const scrollSidebarItemIntoView = (
  root: ParentNode,
  id: string,
  options: SidebarScrollToItemOptions = {},
) => {
  const target = findItem(root, id);
  const viewport = target?.closest<HTMLElement>('[data-sidebar="viewport"]');
  if (!target || !viewport) return;
  const targetRect = target.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();
  if (
    targetRect.top >= viewportRect.top &&
    targetRect.bottom <= viewportRect.bottom
  )
    return;
  scrollWithinViewport(target, options);
};

// ============================================================================
// Provider
// ============================================================================

type WrapperReport =
  | { readonly _tag: "mobile"; readonly isMobile: boolean }
  | { readonly _tag: "complete"; readonly open: boolean };

/**
 * `useIsMobile` and `useOpenChangeComplete` on the wrapper: reports the media
 * query, and when the sidebar's open or close transition ends (or its
 * duration passes).
 */
const WatchSidebarWrapper = Mount.makeStream(
  "WatchSidebarWrapper",
  {
    args: {
      breakpoint: Schema.Number,
      open: Schema.Boolean,
      isMobile: Schema.Boolean,
      duration: Schema.Number,
    },
  },
  (node: unknown, initial, changes) =>
    Stream.callback<WrapperReport>((queue) =>
      Effect.gen(function* () {
        if (!(node instanceof HTMLElement)) return;
        let args = initial;
        let pending: boolean | undefined;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const complete = () => {
          if (pending === undefined) return;
          const open = pending;
          pending = undefined;
          clearTimeout(timer);
          Queue.offerUnsafe(queue, { _tag: "complete", open });
        };
        let mql = window.matchMedia(`(max-width: ${args.breakpoint - 1}px)`);
        const onMedia = () =>
          Queue.offerUnsafe(queue, { _tag: "mobile", isMobile: mql.matches });
        mql.addEventListener("change", onMedia);
        if (mql.matches !== args.isMobile) onMedia();
        const onTransitionEnd = (event: TransitionEvent) => {
          const target = event.target as HTMLElement;
          if (
            target.closest("[data-sidebar-wrapper]") === node &&
            target.dataset.sidebar === "sidebar" &&
            event.propertyName === (args.isMobile ? "transform" : "width")
          )
            complete();
        };
        node.addEventListener("transitionend", onTransitionEnd);
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            clearTimeout(timer);
            mql.removeEventListener("change", onMedia);
            node.removeEventListener("transitionend", onTransitionEnd);
          }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const prev = args;
            args = next;
            if (next.breakpoint !== prev.breakpoint) {
              mql.removeEventListener("change", onMedia);
              mql = window.matchMedia(`(max-width: ${next.breakpoint - 1}px)`);
              mql.addEventListener("change", onMedia);
              onMedia();
            }
            if (next.isMobile !== prev.isMobile) {
              pending = undefined;
              clearTimeout(timer);
              return;
            }
            if (next.open === prev.open) return;
            pending = next.open;
            clearTimeout(timer);
            if (next.duration === 0 || reducedMotion()) complete();
            else
              timer = setTimeout(
                complete,
                next.duration + TRANSITION_FALLBACK_GRACE_MS,
              );
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/**
 * The mobile sheet's focus handling: Escape closes it, opening it moves focus
 * inside, and closing it with Escape or the backdrop gives focus back to the
 * element that opened it.
 */
const WatchMobileSheet = Mount.makeStream(
  "WatchMobileSheet",
  { args: { open: Schema.Boolean, restoreFocus: Schema.Boolean } },
  (node: unknown, initial, changes) =>
    Stream.callback<"escape">((queue) =>
      Effect.gen(function* () {
        if (!(node instanceof HTMLElement)) return;
        let args = initial;
        let trigger: Element | null = null;
        let escaped = false;
        const onKeyDown = (event: KeyboardEvent) => {
          if (event.key !== "Escape" || !args.open) return;
          escaped = true;
          Queue.offerUnsafe(queue, "escape");
        };
        const opened = () => {
          trigger = document.activeElement;
          escaped = false;
          // Wait a frame so the sheet is no longer inert before focusing.
          requestAnimationFrame(() => {
            const first = node.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
            (first ?? node).focus();
          });
        };
        if (args.open) opened();
        document.addEventListener("keydown", onKeyDown);
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => document.removeEventListener("keydown", onKeyDown)),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const prev = args;
            args = next;
            if (next.open === prev.open) return;
            if (next.open) opened();
            else if (
              (escaped || next.restoreFocus) &&
              trigger instanceof HTMLElement
            ) {
              trigger.focus();
              trigger = null;
              escaped = false;
            }
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

const ProviderMessage = UiSchema.TaggedEnum({
  Toggled: {},
  RequestedOpen: { open: Schema.Boolean },
  RequestedOpenMobile: { open: Schema.Boolean, restoreFocus: Schema.Boolean },
  EnteredPeekZone: {},
  LeftPeekZone: {},
  FocusedPeekZone: {},
  BlurredPeekZone: { within: Schema.Boolean },
  ChangedMobile: { isMobile: Schema.Boolean },
  CompletedOpenChange: { open: Schema.Boolean },
  PressedResize: { x: Schema.Number },
  MovedResize: { x: Schema.Number },
  ReleasedResize: {},
  PressedResizeKey: { key: Schema.String },
  Ignored: {},
});

export const SidebarProviderEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ChangedWidth: { width: Schema.Number },
  CompletedOpenChange: { open: Schema.Boolean },
});

const Resize = Schema.Struct({
  startX: Schema.Number,
  startWidth: Schema.Number,
  wasCollapsed: Schema.Boolean,
});

/** React's `SidebarProvider` state, as a component. */
export const SidebarProviderRoot = Html.component({
  name: "KumoSidebarProvider",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
    variant: Schema.Literals(["sidebar", "floating", "inset"]),
    side: Schema.Literals(["left", "right"]),
    collapsible: Schema.Literals(["icon", "offcanvas", "none"]),
    resizable: Schema.Boolean,
    defaultWidth: Schema.Number,
    minWidth: Schema.Number,
    maxWidth: Schema.Number,
    contained: Schema.Boolean,
    peekable: Schema.Boolean,
    animationDuration: Schema.Number,
    mobileBreakpoint: Schema.Number,
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    openMobile: Schema.Boolean,
    restoreFocus: Schema.Boolean,
    isMobile: Schema.Boolean,
    width: Schema.Number,
    isResizing: Schema.Boolean,
    isPeeking: Schema.Boolean,
    pointerInPeekZone: Schema.Boolean,
    resize: Schema.NullOr(Resize),
  }),
  message: ProviderMessage,
  events: SidebarProviderEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.defaultOpen,
    openMobile: false,
    restoreFocus: false,
    // `useSyncExternalStore`'s server snapshot; the wrapper's mount reports the real one.
    isMobile: false,
    width: $.props.defaultWidth,
    isResizing: false,
    isPeeking: false,
    pointerInPeekZone: false,
    resize: null,
  }),
  update: (() => {
    type U = any;
    type Event = typeof SidebarProviderEvents.Type;
    // One patch and its events per message: `$.evolve` returns a result,
    // not `$`, so helpers can't chain on it.
    const apply = (
      $: U,
      patch: Record<string, unknown>,
      events: ReadonlyArray<Event> = [],
    ) =>
      events.reduce((result: U, event) => result.emit(event), $.evolve(patch));
    const openOf = ($: U): boolean => $.props.open ?? $.model.open;
    const openMobileOf = ($: U): boolean =>
      $.model.isMobile && $.props.open !== undefined
        ? $.props.open
        : $.model.openMobile;
    const opened = (open: boolean) => [
      SidebarProviderEvents.ChangedOpen({ open }),
    ];
    const clamp = ($: U, width: number) =>
      Math.min($.props.maxWidth, Math.max($.props.minWidth, width));
    // React's `setWidth`: clamps, then reports.
    const sized = ($: U, width: number) => {
      const clamped = clamp($, width);
      return {
        patch: { width: clamped },
        events: [SidebarProviderEvents.ChangedWidth({ width: clamped })],
      };
    };
    const openAndSize = (
      $: U,
      width: number,
      extra: Record<string, unknown> = {},
    ) => {
      const { patch, events } = sized($, width);
      return apply($, { ...extra, open: true, ...patch }, [
        ...opened(true),
        ...events,
      ]);
    };
    const setOpenMobile = ($: U, open: boolean, restoreFocus: boolean) =>
      apply(
        $,
        { openMobile: open, restoreFocus },
        $.model.isMobile && $.props.open !== undefined ? opened(open) : [],
      );
    const canPeek = ($: U) =>
      $.props.peekable && !openOf($) && !$.model.isMobile;
    return {
      Toggled: ($: U) =>
        $.model.isMobile
          ? setOpenMobile($, !openMobileOf($), false)
          : apply(
              $,
              { isPeeking: false, open: !openOf($) },
              opened(!openOf($)),
            ),
      RequestedOpen: ($: U, { open }: { open: boolean }) =>
        apply($, { open }, opened(open)),
      RequestedOpenMobile: (
        $: U,
        { open, restoreFocus }: { open: boolean; restoreFocus: boolean },
      ) => setOpenMobile($, open, restoreFocus),
      EnteredPeekZone: ($: U) =>
        apply($, {
          pointerInPeekZone: true,
          ...(canPeek($) ? { isPeeking: true } : {}),
        }),
      LeftPeekZone: ($: U) =>
        apply($, { pointerInPeekZone: false, isPeeking: false }),
      FocusedPeekZone: ($: U) =>
        canPeek($) ? apply($, { isPeeking: true }) : $,
      BlurredPeekZone: ($: U, { within }: { within: boolean }) =>
        !within && !$.model.pointerInPeekZone
          ? apply($, { isPeeking: false })
          : $,
      ChangedMobile: ($: U, { isMobile }: { isMobile: boolean }) =>
        apply($, { isMobile }),
      CompletedOpenChange: ($: U, { open }: { open: boolean }) =>
        $.emit(SidebarProviderEvents.CompletedOpenChange({ open })),
      PressedResize: ($: U, { x }: { x: number }) => {
        const open = openOf($);
        // The rail's width, which React measures.
        const startWidth = open
          ? $.model.width
          : $.props.collapsible === "icon"
            ? SIDEBAR_WIDTH_ICON_PX
            : 0;
        return apply($, {
          isResizing: true,
          resize: { startX: x, startWidth, wasCollapsed: !open },
        });
      },
      MovedResize: ($: U, { x }: { x: number }) => {
        const resize = $.model.resize;
        if (resize === null) return $;
        const delta =
          $.props.side === "left" ? x - resize.startX : resize.startX - x;
        const rawWidth = resize.startWidth + delta;
        if (resize.wasCollapsed) {
          // Dragging outward from collapsed — expand once past minWidth
          if (rawWidth < $.props.minWidth) return $;
          return openAndSize($, rawWidth, {
            resize: { ...resize, wasCollapsed: false },
          });
        }
        // Dragging inward while expanded — collapse when below minWidth
        if (rawWidth < $.props.minWidth)
          return apply(
            $,
            { open: false, resize: { ...resize, wasCollapsed: true } },
            opened(false),
          );
        const { patch, events } = sized($, rawWidth);
        return apply($, patch, events);
      },
      ReleasedResize: ($: U) => apply($, { isResizing: false, resize: null }),
      PressedResizeKey: ($: U, { key }: { key: string }) => {
        const grow = $.props.side === "left" ? "ArrowRight" : "ArrowLeft";
        const shrink = $.props.side === "left" ? "ArrowLeft" : "ArrowRight";
        const width: number = $.model.width;
        if (key === grow) {
          if (!openOf($)) return openAndSize($, $.props.minWidth);
          const { patch, events } = sized(
            $,
            Math.min(width + KEYBOARD_STEP, $.props.maxWidth),
          );
          return apply($, patch, events);
        }
        if (key === shrink) {
          if (width - KEYBOARD_STEP < $.props.minWidth)
            return apply($, { open: false }, opened(false));
          const { patch, events } = sized($, width - KEYBOARD_STEP);
          return apply($, patch, events);
        }
        if (key === "Home") return apply($, { open: false }, opened(false));
        if (key === "End") return openAndSize($, $.props.maxWidth);
        return $;
      },
      Ignored: ($: U) => $,
    };
  })(),
  parts: (p, model) => {
    const props = p.props;
    const open = props.open ?? model.open;
    const isMobile = model.isMobile;
    const openMobile =
      isMobile && props.open !== undefined ? props.open : model.openMobile;
    const isPeeking = model.isPeeking;
    const state: SidebarState = isPeeking
      ? "peeking"
      : open
        ? "expanded"
        : "collapsed";
    return {
      state,
      open,
      openMobile,
      isMobile,
      isPeeking,
      isResizing: model.isResizing,
      width: model.width,
      variant: props.variant,
      side: props.side,
      collapsible: props.collapsible,
      resizable: props.resizable,
      minWidth: props.minWidth,
      maxWidth: props.maxWidth,
      contained: props.contained,
      peekable: props.peekable,
      animationDuration: props.animationDuration,
      wrapper: p.part("div", (b) =>
        b.onMount(
          WatchSidebarWrapper({
            breakpoint: props.mobileBreakpoint,
            open: isMobile ? openMobile : open,
            isMobile,
            duration: props.animationDuration,
          }).pipe(
            Mount.map((report) =>
              report._tag === "mobile"
                ? ProviderMessage.ChangedMobile({ isMobile: report.isMobile })
                : ProviderMessage.CompletedOpenChange({ open: report.open }),
            ),
          ),
        ),
      ),
      toggle: p.part("button", (b) => b.on("click", ProviderMessage.Toggled())),
      closeMobile: p.part(["button", "a"], (b) =>
        b.on(
          "click",
          ProviderMessage.RequestedOpenMobile({
            open: false,
            restoreFocus: false,
          }),
        ),
      ),
      backdrop: p.part("div", (b) =>
        b.on(
          "click",
          ProviderMessage.RequestedOpenMobile({
            open: false,
            restoreFocus: true,
          }),
        ),
      ),
      mobileSheet: p.part("nav", (b) =>
        b.onMount(
          WatchMobileSheet({
            open: openMobile,
            restoreFocus: model.restoreFocus,
          }).pipe(
            Mount.map(() =>
              ProviderMessage.RequestedOpenMobile({
                open: false,
                restoreFocus: true,
              }),
            ),
          ),
        ),
      ),
      peekZone: p.part("div", (b) =>
        b
          .on("pointerenter", ProviderMessage.EnteredPeekZone())
          .on("pointerleave", ProviderMessage.LeftPeekZone())
          .on("focusin", ProviderMessage.FocusedPeekZone())
          .on("focusout", ({ within }) =>
            ProviderMessage.BlurredPeekZone({ within }),
          ),
      ),
      resizeHandle: p.part("button", (b) =>
        b
          .on("pointerdown", ({ x }) => ProviderMessage.PressedResize({ x }), {
            capturePointer: true,
            preventDefault: true,
          })
          .on("pointermove", ({ x }) =>
            model.resize ? ProviderMessage.MovedResize({ x }) : undefined,
          )
          .on("pointerup", ProviderMessage.ReleasedResize())
          .on("pointercancel", ProviderMessage.ReleasedResize())
          .on(
            "keydown",
            ({ key }) =>
              ["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)
                ? ProviderMessage.PressedResizeKey({ key })
                : undefined,
            { preventDefault: true },
          ),
      ),
    };
  },
});

/** What a Sidebar.Provider hands its children, like React's `useSidebar()`. */
export type SidebarParts = Parameters<
  NonNullable<Parameters<typeof SidebarProviderRoot>[1]["view"]>
>[0];

export interface SidebarProviderProps<M> {
  /** Initial open state when uncontrolled. @default true */
  readonly defaultOpen?: boolean | undefined;
  /** Controlled open state. */
  readonly open?: boolean | undefined;
  /** Message sent when open state changes. */
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  /** Message sent after the sidebar finishes its open or close transition. */
  readonly onOpenChangeComplete?:
    | ((open: boolean) => M | undefined)
    | undefined;
  /** Sidebar layout variant. @default "sidebar" */
  readonly variant?: SidebarVariant | undefined;
  /** Which side the sidebar is on. @default "left" */
  readonly side?: SidebarSide | undefined;
  readonly collapsible?: SidebarCollapsible | undefined;
  /** Enable drag-to-resize on the sidebar edge. @default false */
  readonly resizable?: boolean | undefined;
  /** Initial width in pixels when resizable. @default 256 */
  readonly defaultWidth?: number | undefined;
  /** Minimum width in pixels when resizing. @default 200 */
  readonly minWidth?: number | undefined;
  /** Maximum width in pixels when resizing. @default 480 */
  readonly maxWidth?: number | undefined;
  /** Message sent when width changes during resize. */
  readonly onWidthChange?: ((width: number) => M | undefined) | undefined;
  /** Keeps the collapsed sidebar inside a bounded parent (absolute, not fixed). @default false */
  readonly contained?: boolean | undefined;
  /** Hovering or focusing the collapsed sidebar temporarily expands it. @default false */
  readonly peekable?: boolean | undefined;
  /** Duration of the expand/collapse animation in milliseconds. @default 250 */
  readonly animationDuration?: number | undefined;
  /** Viewport width (px) below which the sidebar is a mobile sheet. @default 768 */
  readonly mobileBreakpoint?: number | undefined;
  /** Content — typically `Sidebar` + main content, drawn with the sidebar's parts. */
  readonly children: (
    sidebar: SidebarParts,
  ) => ReadonlyArray<View.Input<M, any>> | View.Input<M, any>;
  readonly className?: string | undefined;
  readonly style?: Html.Style | undefined;
  /** Tells several providers under one parent apart. */
  readonly key?: string | undefined;
}

const kids = (children: unknown): Array<any> =>
  (Array.isArray(children) ? children.flat(Infinity) : [children]).filter(
    (child) => child != null && child !== false && child !== true,
  );

/**
 * Sidebar context provider. Manages expand/collapse state and mobile detection.
 * Renders a flex wrapper div with CSS custom properties for sidebar width.
 */
const Provider = <M>(h: Html.H<M>, props: SidebarProviderProps<M>) => {
  const {
    defaultOpen = true,
    variant = KUMO_SIDEBAR_DEFAULT_VARIANTS.variant,
    side = KUMO_SIDEBAR_DEFAULT_VARIANTS.side,
    collapsible = KUMO_SIDEBAR_DEFAULT_VARIANTS.collapsible,
    resizable = false,
    defaultWidth = DEFAULT_WIDTH_PX,
    minWidth = MIN_WIDTH_PX,
    maxWidth = MAX_WIDTH_PX,
    contained = false,
    peekable = false,
    animationDuration = SIDEBAR_ANIMATION_DURATION_MS,
    mobileBreakpoint = MOBILE_BREAKPOINT,
  } = props;
  return SidebarProviderRoot(h, {
    key: props.key ?? scopedKey(h, "sidebar-provider", "provider"),
    props: {
      ...(props.open !== undefined ? { open: props.open } : {}),
      defaultOpen,
      variant,
      side,
      collapsible,
      resizable,
      defaultWidth,
      minWidth,
      maxWidth,
      contained,
      peekable,
      animationDuration,
      mobileBreakpoint,
    },
    onEmit: {
      ChangedOpen: ({ open }) => props.onOpenChange?.(open),
      ChangedWidth: ({ width }) => props.onWidthChange?.(width),
      CompletedOpenChange: ({ open }) => props.onOpenChangeComplete?.(open),
    },
    view: restartScopedKeys(h, (sidebar) =>
      sidebar
        .wrapper(
          h.div
            .attrs({
              "data-sidebar-wrapper": "",
              "data-state": sidebar.state,
              "data-side": side,
            })
            .style({
              "--sidebar-width": resizable
                ? `${sidebar.width}px`
                : SIDEBAR_WIDTH,
              "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
              "--sidebar-animation-duration": `${animationDuration}ms`,
              "--sidebar-easing": SIDEBAR_EASING,
              ...(props.style as object),
            } as Html.Style)
            .class(
              cn(
                "group/sidebar-wrapper relative isolate flex w-full [--sidebar-active-bg:var(--color-kumo-tint)] [--sidebar-bg:var(--color-kumo-base)]",
                !contained && !sidebar.isMobile && "min-h-svh",
                "has-data-[variant=inset]:bg-kumo-recessed",
                sidebar.isResizing && "select-none",
                props.className,
              ),
            ),
        )
        .children(...kids(props.children(sidebar)))),
  });
};

// ============================================================================
// Child registry
// ============================================================================

type PartKind = "footer" | "menu-button" | "menu-sub-button" | "collapsible";
const parts = new WeakMap<
  object,
  { readonly kind: PartKind; readonly bare?: unknown }
>();
const mark = <B extends object>(
  builder: B,
  kind: PartKind,
  bare?: unknown,
): B => {
  parts.set(builder, bare === undefined ? { kind } : { kind, bare });
  return builder;
};

/**
 * React's `MenuItemContext` and `MenuSubItemContext`: every `MenuButton`
 * below a `MenuItem` (and `MenuSubButton` below a `MenuSubItem`) skips its
 * own `<li>`, however deep. Children are built before their parent here, so
 * an item tells a `Collapsible` child it is inside one (by building it
 * again), and the collapsible sets this while it builds its children.
 */
interface ItemContext {
  readonly menuItem: boolean;
  readonly menuSubItem: boolean;
}
let itemContext: ItemContext = { menuItem: false, menuSubItem: false };
const withItemContext = <A>(context: ItemContext, f: () => A): A => {
  const previous = itemContext;
  itemContext = context;
  try {
    return f();
  } finally {
    itemContext = previous;
  }
};
/** A `Collapsible` child, built again inside an item. */
const inItem = (child: unknown, patch: Partial<ItemContext>): any => {
  const part = partOf(child);
  return part?.kind === "collapsible"
    ? (part.bare as (patch: Partial<ItemContext>) => unknown)(patch)
    : child;
};
const partOf = (child: unknown) =>
  typeof child === "object" && child !== null ? parts.get(child) : undefined;

/** A `MenuButton` or `MenuSubButton` without the `<li>` it wraps itself in outside a `MenuItem`. */
const unwrap = (child: unknown, kind: PartKind): any => {
  const part = partOf(child);
  return part?.kind === kind && part.bare !== undefined ? part.bare : child;
};

// ============================================================================
// Sidebar Root
// ============================================================================

export interface SidebarRootProps<M> extends PassThroughAttributes {
  /** Additional CSS classes for the sidebar element. */
  readonly className?: string | undefined;
  /** Additional CSS classes for the inner content container. */
  readonly contentClassName?: string | undefined;
  /** Sidebar content — Header, Content, Footer, etc. */
  readonly children?: Children<M> | undefined;
  /** On mobile, expand the sheet to the full viewport width; the backdrop is suppressed. @default false */
  readonly fullScreenOnMobile?: boolean | undefined;
}

/**
 * Main sidebar container. Renders as `<aside>` on desktop, a modal sheet on mobile.
 */
const SidebarRoot = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: SidebarRootProps<M> = {},
) => {
  const { className, contentClassName, fullScreenOnMobile = false } = props;
  const {
    state,
    open,
    isMobile,
    openMobile,
    side,
    variant,
    collapsible,
    isResizing,
    resizable,
    width,
    isPeeking,
    contained,
  } = sidebar;
  const attrs = passThrough(props);
  const children = kids(props.children);

  if (collapsible === "none") {
    return h.aside
      .attrs({
        "data-state": "expanded",
        "data-side": side,
        "data-variant": variant,
        "data-sidebar": "sidebar",
      })
      .style({
        width: "var(--sidebar-width)",
        minWidth: "var(--sidebar-width)",
        maxWidth: "var(--sidebar-width)",
      })
      .class(
        cn(
          "relative flex h-full shrink-0 grow-0 flex-col overflow-hidden bg-(--sidebar-bg) text-kumo-default",
          variant === "sidebar" &&
            (side === "left"
              ? "border-r border-kumo-line"
              : "border-l border-kumo-line"),
          variant === "floating" &&
            "m-2 rounded-lg border border-kumo-line shadow-lg",
          className,
        ),
      )
      .attrs(attrs)
      .children(...children);
  }

  if (isMobile) {
    return fragment(
      h,
      // Backdrop — click to close
      sidebar.backdrop(
        h.div
          .attr("data-sidebar-backdrop", "")
          .class(
            cn(
              contained
                ? "absolute inset-0 z-40 bg-kumo-recessed"
                : "fixed inset-0 z-40 bg-kumo-recessed",
              "transition-opacity duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
              "motion-reduce:transition-none",
              openMobile && !fullScreenOnMobile
                ? "opacity-80"
                : "pointer-events-none opacity-0",
            ),
          )
          .attr("aria-hidden", "true"),
      ),
      // Mobile sidebar — navigation landmark with focus management
      sidebar
        .mobileSheet(
          h.nav
            .attrs({
              tabindex: "-1",
              "aria-label": "Navigation",
              "aria-hidden": openMobile ? "false" : "true",
              "data-state": openMobile ? "expanded" : "collapsed",
              "data-side": side,
              "data-variant": variant,
              "data-collapsible": collapsible,
              "data-sidebar": "sidebar",
              "data-mobile": "true",
            })
            .class(
              cn(
                "group/sidebar inset-y-0 z-50 flex flex-col overflow-hidden",
                contained ? "absolute" : "fixed",
                fullScreenOnMobile ? "w-full" : "w-(--sidebar-width)",
                "bg-(--sidebar-bg) text-kumo-default",
                // No border when full-screen — there is no adjacent content to divide.
                !fullScreenOnMobile && "border-r border-kumo-line",
                "transition-transform duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
                "motion-reduce:transition-none",
                side === "left" && "left-0",
                side === "right" && "right-0",
                side === "left" &&
                  (openMobile ? "translate-x-0" : "-translate-x-full"),
                side === "right" &&
                  (openMobile ? "translate-x-0" : "translate-x-full"),
                className,
              ),
            )
            .attrs(attrs)
            .attr("inert", openMobile ? undefined : ""),
        )
        .children(...children),
    );
  }

  // --- Desktop two-layer architecture ---
  // Rail: the <aside> whose width drives layout (stays collapsed during peek).
  // Content container: holds actual sidebar content, can overlay when peeking.
  const collapsedWidth =
    collapsible === "icon" ? "var(--sidebar-width-icon)" : "0px";
  const expandedWidth = resizable ? `${width}px` : "var(--sidebar-width)";
  const railWidth = open ? expandedWidth : collapsedWidth;
  const contentWidth = open || isPeeking ? expandedWidth : collapsedWidth;

  const borderClasses =
    variant === "sidebar"
      ? side === "left"
        ? "border-r border-kumo-line"
        : "border-l border-kumo-line"
      : variant === "floating"
        ? "border border-kumo-line"
        : "";

  // Footer children render outside the peek zone, so hovering the footer
  // doesn't trigger peeking.
  const footerChildren = children.filter(
    (child) => partOf(child)?.kind === "footer",
  );
  const nonFooterChildren = children.filter(
    (child) => partOf(child)?.kind !== "footer",
  );

  return h.aside
    .attrs({
      "data-state": state,
      "data-side": side,
      "data-variant": variant,
      "data-collapsible": collapsible,
      "data-sidebar": "sidebar",
    })
    .style({ width: railWidth })
    .class(
      cn(
        "group/sidebar relative h-full shrink-0 grow-0",
        "overflow-visible", // allow content container to overlay when peeking
        "transition-[width] duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
        "motion-reduce:transition-none",
        isResizing && "transition-none!",
        variant === "floating" && "m-2 rounded-lg shadow-lg",
        className,
      ),
    )
    .attrs(attrs)
    .children(
      h.div
        .attr("data-sidebar", "content-container")
        .style({ width: contentWidth })
        .class(
          cn(
            "flex h-full flex-col",
            "min-w-0 overflow-hidden whitespace-nowrap",
            "bg-(--sidebar-bg) text-kumo-default",
            borderClasses,
            "transition-[width] duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
            "motion-reduce:transition-none",
            isResizing && "transition-none!",
            !open &&
              cn(
                contained ? "absolute" : "fixed",
                "inset-y-0 z-40",
                side === "left" && "left-0",
                side === "right" && "right-0",
              ),
            open && "relative",
            contentClassName,
          ),
        )
        .children(
          // Peek zone — header + content (not footer)
          sidebar
            .peekZone(
              h.div
                .attr("data-sidebar", "peek-zone")
                .class("flex min-h-0 flex-1 flex-col"),
            )
            .children(...nonFooterChildren),
          ...footerChildren,
        ),
    );
};

// ============================================================================
// Sections
// ============================================================================

export interface SidebarSectionProps<M> extends PassThroughAttributes {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

/** Top section of the sidebar. Typically contains a logo, title, and action button. */
const Header = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.div
    .attr("data-sidebar", "header")
    .class(
      cn(
        "flex h-[58px] shrink-0 items-center gap-1 border-b border-kumo-line",
        "overflow-hidden px-3",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(...kids(props.children));

/** Base UI's ScrollArea as `Sidebar.Content` sets it up. */
const ContentScrollArea = Html.component({
  name: "KumoSidebarContent",
  props: Schema.Struct({}),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: ($) => $,
  parts: (p) =>
    p.child(ScrollArea, {
      props: {},
      onEmit: () => undefined,
      parts: (scrollArea) => ({
        ...scrollArea,
        // Kumo gives the viewport `tabIndex={-1}`, which Base UI keeps.
        viewport: p.part(scrollArea.viewport, (b) =>
          b
            .attrs({
              tabindex: "-1",
              "data-id": `${p.id("scroll-area")}-viewport`,
            })
            .class("base-ui-disable-scrollbar"),
        ),
        scrollbarId: `${p.id("scroll-area")}-scrollbar`,
      }),
    }),
});

/** Scrollable middle section of the sidebar. Contains nav groups and menus. */
const Content = <M>(
  h: Html.H<M>,
  props: SidebarSectionProps<M> & { readonly key?: string | undefined } = {},
) =>
  ContentScrollArea(h, {
    key: props.key ?? scopedKey(h, "sidebar-content", "content"),
    props: {},
    view: restartScopedKeys(h, (scrollArea) =>
      scrollArea
        .root(
          h.div
            .attr("data-sidebar", "content")
            .class(
              cn("relative min-w-0 flex-1 overflow-hidden", props.className),
            )
            .attrs(passThrough(props)),
        )
        .children(
          scrollArea
            .viewport(
              h.div.attr("data-sidebar", "viewport").class(
                cn(
                  "h-full px-[11px] py-3 group-not-data-[state=collapsed]/sidebar:px-3.5",
                  "transition-[padding] duration-(--sidebar-animation-duration)",
                  "overflow-x-hidden!",
                  // Hide the native scrollbar with Kumo's CSS rather than relying on
                  // the <style> Base UI adds to <head>, which head-swapping client
                  // routers and strict CSPs can drop.
                  "no-scrollbar",
                  // Scroll fade via CSS mask driven by Base UI overflow CSS variables
                  "[mask-image:linear-gradient(to_bottom,transparent_0,black_min(24px,var(--scroll-area-overflow-y-start,24px)),black_calc(100%-min(24px,var(--scroll-area-overflow-y-end,24px))),transparent_100%)]",
                ),
              ),
            )
            .children(
              scrollArea
                .content(h.div.class("flex min-w-0! flex-col"))
                .children(...kids(props.children)),
            ),
          scrollArea.scrollbar({
            orientation: "vertical",
            element: h.div
              .attr("data-id", scrollArea.scrollbarId)
              .class(
                cn(
                  "flex w-1.5 touch-none p-px select-none",
                  "opacity-0 transition-opacity duration-150",
                  "data-[hovering]:opacity-100 data-[scrolling]:opacity-100",
                  "group-data-[state=collapsed]/sidebar:hidden",
                ),
              ),
            thumb: h.div.class("flex-1 rounded-full bg-kumo-line"),
          }),
        )),
  });

/**
 * Bottom-pinned section of the sidebar. Rendered outside the peek zone
 * so hovering the footer doesn't trigger a peek.
 */
const Footer = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  mark(
    h.div
      .attr("data-sidebar", "footer")
      .class(
        cn(
          "flex h-12 shrink-0 items-center gap-4 overflow-hidden border-t border-kumo-line whitespace-nowrap",
          "px-[11px] group-not-data-[state=collapsed]/sidebar:px-4",
          "bg-(--sidebar-bg)",
          "w-(--sidebar-width)",
          "transition-[width,padding] duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
          "motion-reduce:transition-none",
          "sticky bottom-0",
          "bg-clip-padding group-data-[state=collapsed]/sidebar:w-(--sidebar-width-icon)",
          "group-data-[state=collapsed]/sidebar:border-r group-data-[state=collapsed]/sidebar:border-kumo-line",
          props.className,
        ),
      )
      .attrs(passThrough(props))
      .children(...kids(props.children)),
    "footer",
  );

/**
 * Placeholder rows for `Sidebar.Loading`, grouped like a real nav. Each string
 * is a label-width utility; each group renders a group label above its items.
 */
const SIDEBAR_LOADING_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ["w-28", "w-40", "w-24"],
  ["w-24", "w-36", "w-32"],
];

export interface SidebarLoadingProps extends PassThroughAttributes {
  readonly className?: string | undefined;
  /** Accessible label announced to assistive tech. @default "Loading" */
  readonly label?: string | undefined;
}

/**
 * Loading state for the whole sidebar nav: nav-item-shaped placeholder rows
 * grouped like the real nav, composed from `SkeletonLine`.
 */
const Loading = <M>(h: Html.H<M>, props: SidebarLoadingProps = {}) =>
  h.div
    .attrs({
      "data-sidebar": "loading",
      role: "status",
      "aria-label": props.label ?? "Loading",
    })
    .class(
      cn(
        "flex min-h-0 w-full flex-1 flex-col gap-4 px-2 py-3",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(
      ...SIDEBAR_LOADING_GROUPS.map((widths) =>
        h.div.class("flex flex-col gap-0.5").children(
          SkeletonLine(h, {
            className:
              "mb-1 ml-2 h-2 w-16 rounded-full group-data-[state=collapsed]/sidebar:hidden",
          }),
          ...widths.map((width) =>
            h.div
              .class(
                "flex min-h-8.5 items-center gap-3 rounded-lg px-3 group-data-[state=collapsed]/sidebar:justify-center group-data-[state=collapsed]/sidebar:px-0",
              )
              .children(
                SkeletonLine(h, { className: "size-4.5 shrink-0 rounded-md" }),
                SkeletonLine(h, {
                  className: cn(
                    "h-2.5 rounded-full group-data-[state=collapsed]/sidebar:hidden",
                    width,
                  ),
                }),
              ),
          ),
        ),
      ),
    );

/** Groups related menu items with an optional label. */
const Group = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.div
    .attr("data-sidebar", "group")
    .class(cn("flex min-w-0 flex-col gap-y-px", props.className))
    .attrs(passThrough(props))
    .children(...kids(props.children));

/**
 * Section label for a sidebar group. When the sidebar is collapsed, renders
 * as a thin horizontal divider (hidden for the first group).
 */
const GroupLabel = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.div
    .attr("data-sidebar", "group-label")
    .class(
      cn(
        // Grid-rows for smooth collapse animation
        "grid overflow-hidden",
        "transition-[grid-template-rows,margin,border-color] duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
        // Mobile: no collapse animation — sidebar is always expanded
        "group-data-[mobile=true]/sidebar:transition-none",
        // Collapsed: spacer with divider line between icon groups
        "my-3 grid-rows-[0fr] border-b border-kumo-line",
        // First group: no spacer or divider needed
        "[[data-sidebar=group]:first-child_&]:my-0 [[data-sidebar=group]:first-child_&]:border-transparent",
        // Expanded: reveal the label text
        "group-not-data-[state=collapsed]/sidebar:my-0 group-not-data-[state=collapsed]/sidebar:grid-rows-[1fr] group-not-data-[state=collapsed]/sidebar:border-transparent",
        // Mobile: always show labels (sidebar content is always expanded on mobile)
        "group-data-[mobile=true]/sidebar:my-0 group-data-[mobile=true]/sidebar:grid-rows-[1fr] group-data-[mobile=true]/sidebar:border-transparent",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(
      h.div.class("min-h-0 min-w-0").children(
        h.div
          .class(
            cn(
              "mt-4 mb-2 truncate px-3 text-sm font-medium text-kumo-subtle",
              // First group: less top margin
              "[[data-sidebar=group]:first-child_&]:mt-2",
            ),
          )
          .children(...kids(props.children)),
      ),
    );

/** Navigation menu list. Renders as `<ul>`; `MenuButton` wraps itself in `<li>`. */
const Menu = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.ul
    .attr("data-sidebar", "menu")
    .class(
      cn(
        "m-0 flex min-w-0 list-none flex-col items-stretch gap-y-px p-0",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(...kids(props.children));

export interface SidebarMenuItemProps<M> extends SidebarSectionProps<M> {
  /** Anchor id for `scrollSidebarToItem(root, id)`. */
  readonly itemId?: string | undefined;
}

/** Individual menu list item. Renders as `<li>`; needed only to wrap a `Collapsible`. */
const MenuItem = <M>(h: Html.H<M>, props: SidebarMenuItemProps<M> = {}) =>
  h.li
    .attrs({
      "data-sidebar": "menu-item",
      "data-sidebar-item-id": props.itemId,
    })
    .class(
      cn(
        "relative group-data-[state=collapsed]/sidebar:overflow-hidden",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(
      ...kids(props.children).map((child) =>
        inItem(unwrap(child, "menu-button"), { menuItem: true }),
      ),
    );

const wrapText = <M>(h: Html.H<M>, children: unknown) =>
  kids(children).map((child) =>
    typeof child === "string" || typeof child === "number"
      ? h.span.class("truncate").children(String(child))
      : child,
  );

export type SidebarMenuButtonSize = "base" | "sm";

export interface SidebarMenuButtonProps<M> extends PassThroughAttributes {
  readonly icon?: IconProp<M> | undefined;
  readonly active?: boolean | undefined;
  /** @default "base" */
  readonly size?: SidebarMenuButtonSize | undefined;
  readonly href?: string | undefined;
  /** Link target — only meaningful when `href` is provided. */
  readonly target?: string | undefined;
  readonly tooltip?: string | undefined;
  /** Anchor id for `scrollSidebarToItem(root, id)`. */
  readonly itemId?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
  /**
   * A part to apply to the button, such as `sidebar.closeMobile` so a click
   * also closes the mobile sheet (React's `setOpenMobile(false)` in `onClick`).
   */
  readonly part?: ((button: any) => any) | undefined;
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

/**
 * Primary interactive element inside a menu item. Renders as a `<button>` or
 * link, with an icon, active state, and a tooltip when the sidebar is collapsed.
 * Wraps itself in `<li>` unless a `MenuItem` (or `CollapsibleTrigger`) holds it.
 */
const MenuButton = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: SidebarMenuButtonProps<M> = {},
) => {
  const {
    className,
    icon,
    active = false,
    size = "base",
    href,
    target,
    tooltip,
    itemId,
    onClick,
  } = props;

  const iconNode =
    icon == null
      ? null
      : isIconData(icon)
        ? Icon(h, icon, {
            className: cn(
              "shrink-0 opacity-40",
              size === "base" ? "size-4" : "size-3.5",
            ),
          })
        : renderIconProp(h, icon);

  const content = h.div
    .class(
      cn(
        "flex min-w-0 flex-1 items-center gap-3",
        "translate-x-[-3px] group-not-data-[state=collapsed]/sidebar:translate-x-0",
        "transition-transform duration-(--sidebar-animation-duration)",
      ),
    )
    .children(
      iconNode,
      h.span
        .class(
          cn(
            "flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-left",
          ),
        )
        .children(...wrapText(h, props.children)),
    );

  const buttonClasses = cn(
    // Layout
    "group/menu-button relative flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-lg outline-none",
    "before:absolute before:inset-x-0 before:-inset-y-px",
    // Sizing
    size === "base" && "min-h-8.5 px-3 py-0 text-sm font-medium",
    size === "sm" && "min-h-7 px-2 py-0 text-sm",
    "text-kumo-default",
    "transition-[color,box-shadow,outline] duration-(--sidebar-animation-duration)",
    !active && "hover:bg-(--sidebar-active-bg)",
    // Active state
    active && "bg-(--sidebar-active-bg)",
    // When a child sub-button is active, don't show active styling on the parent trigger
    "has-[[data-active]]:bg-transparent has-[[data-active]]:hover:bg-(--sidebar-active-bg)",
    // Focus
    "focus:outline-hidden focus-visible:bg-(--sidebar-active-bg) focus-visible:text-kumo-strong",
    className,
  );

  const build = (itemIdOnButton: string | undefined): any => {
    const element = href
      ? h.a
          .class(cn(buttonClasses, "no-underline!"))
          .attrs({
            href,
            target,
            "data-active": active ? "true" : undefined,
            "data-sidebar": "menu-button",
            "data-sidebar-item-id": itemIdOnButton,
            "data-kumo-component": "Sidebar",
            "data-kumo-part": "menu-button-link",
            "data-size": size,
          })
          .attrs(passThrough(props))
          .children(content)
      : h.button
          .attr("type", "button")
          .class(buttonClasses)
          .attrs({
            "data-active": active ? "true" : undefined,
            "data-sidebar": "menu-button",
            "data-sidebar-item-id": itemIdOnButton,
            "data-kumo-component": "Sidebar",
            "data-kumo-part": "menu-button",
            "data-size": size,
          })
          .attrs(passThrough(props))
          .attr("disabled", props.disabled ? "" : undefined)
          .children(content);
    const handled =
      onClick !== undefined ? (element as any).on("click", onClick) : element;
    const clickable = props.part ? props.part(handled) : handled;
    // Always wrap in Tooltip when tooltip text is provided so the DOM stays
    // stable across expand/collapse. The popup only shows when collapsed and
    // peeking is disabled.
    if (!tooltip) return clickable;
    return Tooltip(h, {
      key: scopedKey(h, "sidebar-menu-button-tooltip", itemId ?? tooltip),
      content: tooltip,
      disabled: !(sidebar.state === "collapsed" && !sidebar.peekable),
      side: "right",
      render: clickable,
      renderClass: "append",
    });
  };

  // When auto-wrapping, `itemId` lands on the wrapper <li>; inside an explicit
  // MenuItem, on the button.
  if (itemContext.menuItem) return build(itemId);
  return mark(
    h.li
      .attrs({ "data-sidebar": "menu-item", "data-sidebar-item-id": itemId })
      .class("relative group-data-[state=collapsed]/sidebar:overflow-hidden")
      .children(build(undefined)),
    "menu-button",
    build(itemId),
  );
};

/** Badge pill displayed inside a menu button (e.g., "Beta", "New"). */
const MenuBadge = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.span
    .attr("data-sidebar", "menu-badge")
    .class(
      cn(
        "inline-flex shrink-0 items-center rounded-full border border-dashed border-kumo-line",
        "px-1.5 py-0.5 text-[11px]/none font-medium text-kumo-strong select-none",
        // Hidden when collapsed
        "group-data-[state=collapsed]/sidebar:hidden",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(...kids(props.children));

/** Indented sub-menu container with a left border accent. */
const MenuSub = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.ul
    .attr("data-sidebar", "menu-sub")
    .class(
      cn(
        "relative m-0 flex min-w-0 list-none flex-col gap-y-px overflow-hidden p-0 pr-0 pl-7",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(
      h.li
        .attr("aria-hidden", "true")
        .class(
          "pointer-events-none absolute inset-y-px left-[19px] z-10 block w-px bg-kumo-line",
        ),
      ...kids(props.children),
    );

/** Individual item inside a sub-menu. Renders as `<li>`; optional. */
const MenuSubItem = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.li
    .attr("data-sidebar", "menu-sub-item")
    .class(cn("relative", props.className))
    .attrs(passThrough(props))
    .children(
      ...kids(props.children).map((child) =>
        inItem(unwrap(child, "menu-sub-button"), { menuSubItem: true }),
      ),
    );

export interface SidebarMenuSubButtonProps<M> extends PassThroughAttributes {
  /** Marks this sub-item as currently active/selected. @default false */
  readonly active?: boolean | undefined;
  /** Navigation URL. When set, renders as a link. */
  readonly href?: string | undefined;
  /** Link target — only meaningful when `href` is provided. */
  readonly target?: string | undefined;
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
  /**
   * A part to apply to the button, such as `sidebar.closeMobile` so a click
   * also closes the mobile sheet (React's `setOpenMobile(false)` in `onClick`).
   */
  readonly part?: ((button: any) => any) | undefined;
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

/** Button inside a sub-menu item. Wraps itself in `<li>` unless a `MenuSubItem` holds it. */
const MenuSubButton = <M>(
  h: Html.H<M>,
  props: SidebarMenuSubButtonProps<M> = {},
) => {
  const { className, active = false, href, target, onClick } = props;
  const buttonClasses = cn(
    "group/menu-button relative flex min-h-8.5 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-0 text-sm font-medium outline-none",
    "before:absolute before:inset-x-0 before:-inset-y-px",
    "text-kumo-default transition-[color] duration-150",
    !active && "hover:bg-(--sidebar-active-bg)",
    active && "bg-(--sidebar-active-bg)",
    "focus:outline-hidden focus-visible:bg-(--sidebar-active-bg) focus-visible:text-kumo-strong",
    className,
  );
  const content = h.span
    .class("flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-left")
    .children(...wrapText(h, props.children));
  const element = href
    ? h.a
        .class(cn(buttonClasses, "no-underline!"))
        .attrs({
          href,
          target,
          "data-active": active ? "true" : undefined,
          "data-sidebar": "menu-sub-button",
          "data-kumo-component": "Sidebar",
          "data-kumo-part": "menu-sub-button-link",
        })
        .attrs(passThrough(props))
        .children(content)
    : h.button
        .attr("type", "button")
        .class(buttonClasses)
        .attrs({
          "data-active": active ? "true" : undefined,
          "data-sidebar": "menu-sub-button",
          "data-kumo-component": "Sidebar",
          "data-kumo-part": "menu-sub-button",
        })
        .attrs(passThrough(props))
        .children(content);
  const handled =
    onClick !== undefined ? (element as any).on("click", onClick) : element;
  const button = props.part ? props.part(handled) : handled;
  if (itemContext.menuSubItem) return button;
  return mark(
    h.li
      .attr("data-sidebar", "menu-sub-item")
      .class("relative")
      .children(button),
    "menu-sub-button",
    button,
  );
};

/** Horizontal divider line between sidebar sections. */
const Separator = <M>(h: Html.H<M>, props: SidebarSectionProps<M> = {}) =>
  h.div
    .attr("data-sidebar", "separator")
    .class(cn("my-3 px-2", props.className))
    .attrs(passThrough(props))
    .children(h.div.class("border-b border-kumo-line"));

// ============================================================================
// Trigger, Close, Rail, ResizeHandle
// ============================================================================

/** Animated sidebar panel icon. The divider line slides with the open state. */
const PanelIcon = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: { readonly className?: string | undefined } = {},
) =>
  h.svg
    .attrs({
      width: "18",
      height: "18",
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      focusable: "false",
      stroke: "currentColor",
      "stroke-width": "1.5",
      "stroke-linecap": "round",
    } as never)
    .class(cn("shrink-0", props.className))
    .children(
      h.path.attr(
        "d",
        "M21.25 6.72v10.56a2.97 2.97 0 0 1-2.97 2.97H5.72a2.97 2.97 0 0 1-2.97-2.97V6.72a2.97 2.97 0 0 1 2.97-2.97h12.56a2.97 2.97 0 0 1 2.97 2.97",
      ),
      h.path
        .attr("d", "M6.25 7.25v9.5")
        .class(
          cn(
            "transition-transform duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
            sidebar.open ? "translate-x-px" : "translate-x-[10.5px]",
          ),
        ),
    );

/** Button that toggles the sidebar open/collapsed. Defaults to an animated `PanelIcon`. */
const Trigger = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: SidebarSectionProps<M> = {},
) =>
  sidebar
    .toggle(
      h.button
        .attrs({
          type: "button",
          "data-sidebar": "trigger",
          "data-kumo-component": "Sidebar",
          "data-kumo-part": "trigger",
          "aria-expanded": sidebar.open ? "true" : "false",
          "aria-label": sidebar.open ? "Collapse sidebar" : "Expand sidebar",
        })
        .class(
          cn(
            "flex size-8.5 shrink-0 cursor-pointer items-center justify-center rounded-lg",
            "text-kumo-subtle hover:bg-(--sidebar-active-bg) hover:text-kumo-default",
            "focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset",
            props.className,
          ),
        )
        .attrs(passThrough(props)),
    )
    .children(
      ...(props.children !== undefined
        ? kids(props.children)
        : [PanelIcon(h, sidebar)]),
    );

/**
 * Close button for the mobile sidebar sheet. On desktop it does nothing, so it
 * can be rendered unconditionally.
 */
const Close = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: { readonly className?: string | undefined } = {},
) =>
  sidebar.closeMobile(
    Button(h, {
      variant: "ghost",
      shape: "square",
      size: "sm",
      "data-sidebar": "close",
      "data-kumo-component": "Sidebar",
      "data-kumo-part": "close",
      "aria-label": "Close navigation",
      className: cn("shrink-0", props.className),
      children: Icon(h, XIcon, { size: 18 }),
    }) as any,
  );

/** Invisible interaction strip at the sidebar edge for click-to-toggle. */
const Rail = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: { readonly className?: string | undefined } = {},
) =>
  sidebar.toggle(
    h.button
      .attrs({
        type: "button",
        "data-sidebar": "rail",
        "data-kumo-component": "Sidebar",
        "data-kumo-part": "rail",
        "aria-label": "Toggle sidebar",
        tabindex: "-1",
      })
      .class(
        cn(
          "absolute inset-y-0 z-1 hidden w-4 -translate-x-1/2 cursor-pointer transition-all",
          "after:absolute after:inset-y-0 after:left-1/2 after:w-0.5",
          "hover:after:bg-kumo-brand/20",
          "group-data-[side=left]/sidebar-wrapper:right-0",
          "group-data-[side=right]/sidebar-wrapper:left-0",
          "sm:flex",
          props.className,
        ),
      ),
  );

/**
 * Drag handle for resizing the sidebar, when `resizable`. Dragging inward
 * past `minWidth` collapses it; dragging outward from collapsed expands it.
 */
const ResizeHandle = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: { readonly className?: string | undefined } = {},
) => {
  if (!sidebar.resizable) return null;
  return sidebar.resizeHandle(
    h.button
      .attrs({
        type: "button",
        "aria-label": "Resize sidebar",
        tabindex: "0",
        "data-sidebar": "resize-handle",
      })
      .class(
        cn(
          // Hit area inside the sidebar edge; thin visual line pinned to the edge via ::after
          "absolute inset-y-0 z-2 hidden w-3 cursor-col-resize sm:block",
          "after:absolute after:inset-y-0 after:w-0.5",
          "after:bg-transparent after:transition-colors",
          "hover:after:bg-kumo-hairline focus-visible:after:bg-kumo-hairline active:after:bg-kumo-hairline",
          "focus:outline-hidden",
          sidebar.side === "left" && "right-0 after:right-0",
          sidebar.side === "right" && "left-0 after:left-0",
          props.className,
        ),
      ),
  );
};

// ============================================================================
// Collapsible
// ============================================================================

/**
 * The collapsible's focus handling: keyboard focus (`:focus-visible`) inside
 * a closed section opens it, and focus leaving a section it opened closes it
 * again unless a child has `data-active`.
 */
const WatchCollapsibleFocus = Mount.makeStream(
  "WatchCollapsibleFocus",
  {
    args: {
      open: Schema.Boolean,
      keyboardExpanded: Schema.Boolean,
      contentId: Schema.String,
    },
  },
  (node: unknown, initial, changes) =>
    Stream.callback<boolean>((queue) =>
      Effect.gen(function* () {
        if (!(node instanceof HTMLElement)) return;
        let args = initial;
        const onFocusIn = (event: FocusEvent) => {
          if (
            !args.open &&
            (event.target as HTMLElement).matches(":focus-visible")
          ) {
            // React opens the section within the focus event, so the next Tab
            // already reaches its items. The render that follows is async.
            const content = document.getElementById(args.contentId);
            content?.removeAttribute("inert");
            content?.setAttribute("aria-hidden", "false");
            Queue.offerUnsafe(queue, true);
          }
        };
        const onFocusOut = (event: FocusEvent) => {
          if (
            args.keyboardExpanded &&
            !node.contains(event.relatedTarget as Node) &&
            !node.querySelector("[data-active]")
          )
            Queue.offerUnsafe(queue, false);
        };
        node.addEventListener("focusin", onFocusIn);
        node.addEventListener("focusout", onFocusOut);
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            node.removeEventListener("focusin", onFocusIn);
            node.removeEventListener("focusout", onFocusOut);
          }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => (args = next)),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/**
 * The content's transitions: reports when it finishes showing or hiding,
 * and scrolls the sidebar to it after the section itself opens.
 */
const WatchCollapsibleContent = Mount.makeStream(
  "WatchCollapsibleContent",
  {
    args: {
      open: Schema.Boolean,
      shown: Schema.Boolean,
      autoScrollOnOpen: Schema.Boolean,
      duration: Schema.Number,
    },
  },
  (node: unknown, initial, changes) =>
    Stream.callback<boolean>((queue) =>
      Effect.gen(function* () {
        if (!(node instanceof HTMLElement)) return;
        let args = initial;
        let pending: boolean | undefined;
        let completeTimer: ReturnType<typeof setTimeout> | undefined;
        let scrollTimer: ReturnType<typeof setTimeout> | undefined;
        let scrollPending = false;
        const complete = () => {
          if (pending === undefined) return;
          const shown = pending;
          pending = undefined;
          clearTimeout(completeTimer);
          Queue.offerUnsafe(queue, shown);
        };
        const onTransitionEnd = (event: TransitionEvent) => {
          if (
            event.target === node &&
            event.propertyName === "grid-template-rows"
          )
            complete();
        };
        node.addEventListener("transitionend", onTransitionEnd);
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            clearTimeout(completeTimer);
            clearTimeout(scrollTimer);
            node.removeEventListener("transitionend", onTransitionEnd);
          }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const prev = args;
            args = next;
            // Auto-scroll once per closed → open change of the collapsible itself.
            if (next.open && !prev.open) scrollPending = true;
            else if (!next.open) scrollPending = false;
            if (next.shown !== prev.shown) {
              pending = next.shown;
              clearTimeout(completeTimer);
              if (next.duration === 0 || reducedMotion()) complete();
              else
                completeTimer = setTimeout(
                  complete,
                  next.duration + TRANSITION_FALLBACK_GRACE_MS,
                );
            }
            clearTimeout(scrollTimer);
            if (next.shown && next.autoScrollOnOpen && scrollPending)
              scrollTimer = setTimeout(() => {
                scrollPending = false;
                scrollWithinViewport(node, { behavior: "smooth" });
              }, next.duration);
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

const CollapsibleMessage = UiSchema.TaggedEnum({
  Toggled: {},
  FocusedByKeyboard: { open: Schema.Boolean },
  CompletedOpenChange: { shown: Schema.Boolean },
});

export const SidebarCollapsibleEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  CompletedOpenChange: { open: Schema.Boolean },
});

/** React's `SidebarCollapsible` state, as a component. */
export const SidebarCollapsibleRoot = Html.component({
  name: "KumoSidebarCollapsible",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.Boolean,
    autoScrollOnOpen: Schema.Boolean,
    /** Whether the sidebar shows open sections: expanded, or the mobile sheet open. */
    sidebarShows: Schema.Boolean,
    duration: Schema.Number,
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    keyboardExpanded: Schema.Boolean,
  }),
  message: CollapsibleMessage,
  events: SidebarCollapsibleEvents,
  restore: false,
}).make({
  init: ($) => ({ open: $.props.defaultOpen, keyboardExpanded: false }),
  update: {
    Toggled: ($) => {
      const open = !($.props.open ?? $.model.open);
      // An explicit click clears the keyboard-expanded flag.
      return $.evolve({ open, keyboardExpanded: false }).emit(
        SidebarCollapsibleEvents.ChangedOpen({ open }),
      );
    },
    FocusedByKeyboard: ($, { open }) =>
      $.evolve({ open, keyboardExpanded: open }).emit(
        SidebarCollapsibleEvents.ChangedOpen({ open }),
      ),
    CompletedOpenChange: ($, { shown }) =>
      $.emit(SidebarCollapsibleEvents.CompletedOpenChange({ open: shown })),
  },
  parts: (p, model) => {
    const isOpen = p.props.open ?? model.open;
    const shown = isOpen && p.props.sidebarShows;
    const contentId = p.id("collapsible-content");
    return {
      isOpen,
      isCollapsible: true as boolean,
      shown,
      contentId,
      root: p.part("div", (b) =>
        b.onMount(
          WatchCollapsibleFocus({
            open: isOpen,
            keyboardExpanded: model.keyboardExpanded,
            contentId,
          }).pipe(
            Mount.map((open) => CollapsibleMessage.FocusedByKeyboard({ open })),
          ),
        ),
      ),
      trigger: p.part(["button", "a"], (b) =>
        b.on("click", CollapsibleMessage.Toggled()),
      ),
      content: p.part("div", (b) =>
        b.onMount(
          WatchCollapsibleContent({
            open: isOpen,
            shown,
            autoScrollOnOpen: p.props.autoScrollOnOpen,
            duration: p.props.duration,
          }).pipe(
            Mount.map((shown) =>
              CollapsibleMessage.CompletedOpenChange({ shown }),
            ),
          ),
        ),
      ),
    };
  },
});

/** What a `Sidebar.Collapsible` hands its children. */
export type SidebarCollapseParts = Parameters<
  NonNullable<Parameters<typeof SidebarCollapsibleRoot>[1]["view"]>
>[0];

export interface SidebarCollapsibleProps<M> extends PassThroughAttributes {
  /** Initial open state (uncontrolled). @default false */
  readonly defaultOpen?: boolean | undefined;
  /** Controlled open state. */
  readonly open?: boolean | undefined;
  /** Message sent when open state changes. */
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  /** Message sent after the content finishes showing or hiding. */
  readonly onOpenChangeComplete?:
    | ((open: boolean) => M | undefined)
    | undefined;
  /** After the section opens, scroll the sidebar so its content is visible. @default false */
  readonly autoScrollOnOpen?: boolean | undefined;
  readonly className?: string | undefined;
  /** The trigger and content, drawn with the collapsible's parts. */
  readonly children: (
    collapse: SidebarCollapseParts,
  ) => ReadonlyArray<View.Input<M, any>> | View.Input<M, any>;
  /** Tells several collapsibles under one parent apart. */
  readonly key?: string | undefined;
}

/**
 * Collapsible wrapper for sidebar sub-menu expand/collapse.
 *
 * Keyboard behaviour: when a child receives keyboard focus (`focus-visible`)
 * while collapsed, the section auto-expands. It collapses again on blur
 * unless it was explicitly opened via click or a child has `data-active`.
 */
const Collapsible = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: SidebarCollapsibleProps<M>,
) => {
  const key = props.key ?? scopedKey(h, "sidebar-collapsible", "collapsible");
  const build = (context: ItemContext) =>
    buildCollapsible(h, sidebar, props, key, context);
  const context = itemContext;
  return mark(build(context), "collapsible", (patch: Partial<ItemContext>) =>
    build({ ...context, ...patch }),
  );
};

const buildCollapsible = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  props: SidebarCollapsibleProps<M>,
  key: string,
  context: ItemContext,
) =>
  SidebarCollapsibleRoot(h, {
    key,
    props: {
      ...(props.open !== undefined ? { open: props.open } : {}),
      defaultOpen: props.defaultOpen ?? false,
      autoScrollOnOpen: props.autoScrollOnOpen ?? false,
      sidebarShows: sidebar.isMobile
        ? sidebar.openMobile
        : sidebar.state !== "collapsed",
      duration: sidebar.animationDuration,
    },
    onEmit: {
      ChangedOpen: ({ open }) => props.onOpenChange?.(open),
      CompletedOpenChange: ({ open }) => props.onOpenChangeComplete?.(open),
    },
    view: restartScopedKeys(h, (collapse) =>
      collapse
        .root(
          h.div
            .attr("data-open", collapse.isOpen ? "true" : undefined)
            .class(cn("min-w-0", props.className))
            .attrs(passThrough(props)),
        )
        .children(
          ...kids(withItemContext(context, () => props.children(collapse))),
        )),
  });

export interface SidebarCollapsibleTriggerProps {
  /** Element to render as the trigger, such as `Sidebar.MenuButton(h, sidebar, {...})`. */
  readonly render: unknown;
}

/**
 * Trigger for a sidebar collapsible section: adds `aria-expanded`,
 * `aria-controls`, `data-open` and the toggle to `render`.
 */
const CollapsibleTrigger = <M>(
  h: Html.H<M>,
  collapse: SidebarCollapseParts,
  props: SidebarCollapsibleTriggerProps,
) => {
  void h;
  // React's trigger sits inside a MenuItem, so its MenuButton has no <li>.
  const element = unwrap(
    unwrap(props.render, "menu-button"),
    "menu-sub-button",
  ) as any;
  if (typeof element?.attrs !== "function") return element;
  return collapse.trigger(
    element.attrs({
      "aria-expanded": collapse.isOpen ? "true" : "false",
      "aria-controls": collapse.contentId,
      "data-open": collapse.isOpen ? "true" : undefined,
    }),
  );
};

/**
 * Animated collapsible content panel. Uses CSS grid-rows for smooth height
 * transitions; always mounted so exit animations play.
 */
const CollapsibleContent = <M>(
  h: Html.H<M>,
  collapse: SidebarCollapseParts,
  props: SidebarSectionProps<M> = {},
) =>
  collapse
    .content(
      h.div
        .attrs({
          id: collapse.contentId,
          role: "region",
          "aria-hidden": collapse.shown ? "false" : "true",
        })
        .class(
          cn(
            "grid",
            "transition-[grid-template-rows] duration-(--sidebar-animation-duration) ease-(--sidebar-easing)",
            "motion-reduce:transition-none",
            collapse.shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
            props.className,
          ),
        )
        .attrs(passThrough(props))
        .attr("inert", collapse.shown ? undefined : ""),
    )
    .children(h.div.class("overflow-hidden").children(...kids(props.children)));

/** Auto-rotating chevron for collapsible menu items. */
const MenuChevron = <M>(
  h: Html.H<M>,
  collapse: SidebarCollapseParts | undefined,
  props: { readonly className?: string | undefined } = {},
) =>
  Icon(h, CaretRightIcon, {
    size: 12,
    weight: "bold",
    className: cn(
      "ml-auto shrink-0 opacity-40 transition-[transform,rotate,opacity] duration-200 group-hover/menu-button:opacity-100",
      collapse?.isCollapsible && collapse.isOpen && "rotate-90",
      // Hidden when sidebar is collapsed
      "group-data-[state=collapsed]/sidebar:hidden",
      props.className,
    ),
  });

// ============================================================================
// SlidingViews
// ============================================================================

const SlidingViewTypeId = Symbol.for("@kumo-effect/kumo/Sidebar.SlidingView");

interface SlidingViewChild<M> {
  readonly [SlidingViewTypeId]: SidebarSlidingViewProps<M>;
}

const isSlidingView = (child: unknown): child is SlidingViewChild<any> =>
  typeof child === "object" && child !== null && SlidingViewTypeId in child;

export interface SidebarSlidingViewProps<M> extends SidebarSectionProps<M> {
  /** Unique key matching this view. Must correspond to `activeKey` on `SlidingViews`. */
  readonly value: string;
}

/** Individual panel inside `SlidingViews`; inactive views are `aria-hidden` and `inert`. */
const SlidingView = <M>(
  _h: Html.H<M>,
  props: SidebarSlidingViewProps<M>,
): SlidingViewChild<M> => ({
  [SlidingViewTypeId]: props,
});

export interface SidebarSlidingViewsProps<M> extends PassThroughAttributes {
  /** Key of the currently active view. Must match a child `SlidingView` value. */
  readonly activeKey: string;
  /** Slide direction for the transition. @default "left" */
  readonly direction?: "left" | "right" | undefined;
  readonly className?: string | undefined;
  readonly children?:
    | ReadonlyArray<SlidingViewChild<M>>
    | SlidingViewChild<M>
    | undefined;
}

/**
 * Container for animated horizontal transitions between navigation surfaces
 * (e.g., account ↔ zone). Animation respects `prefers-reduced-motion`.
 */
const SlidingViews = <M>(h: Html.H<M>, props: SidebarSlidingViewsProps<M>) => {
  const { activeKey } = props;
  const childArray = kids(props.children);
  const activeIndex = childArray.findIndex(
    (child) =>
      isSlidingView(child) && child[SlidingViewTypeId].value === activeKey,
  );
  const translateX = activeIndex > 0 ? `-${activeIndex * 100}%` : "0%";
  return h.div
    .attr("data-sidebar", "sliding-views")
    .class(
      cn(
        "flex min-h-0 max-w-(--sidebar-width) flex-1 overflow-hidden",
        props.className,
      ),
    )
    .attrs(passThrough(props))
    .children(
      h.div
        .class("flex min-h-0 w-full shrink-0")
        .style({
          transform: `translateX(${translateX})`,
          transition: reducedMotion()
            ? "none"
            : "transform var(--sidebar-animation-duration) var(--sidebar-easing)",
        })
        .children(
          ...childArray.map((child) => {
            if (!isSlidingView(child)) return child;
            const view = child[SlidingViewTypeId];
            const isActive = activeKey === view.value;
            return h.div
              .attrs({
                "data-sidebar": "sliding-view",
                "data-value": view.value,
                "aria-hidden": isActive ? "false" : "true",
              })
              .class(
                cn(
                  "flex min-h-0 w-full shrink-0 flex-col",
                  !isActive && "pointer-events-none",
                  view.className,
                ),
              )
              .attrs(passThrough(view))
              .attr("inert", isActive ? undefined : "")
              .children(...kids(view.children));
          }),
        ),
    );
};

// ============================================================================
// Compound Component Export
// ============================================================================

/**
 * Sidebar — responsive navigation panel with expand/collapse support.
 * Mirrors `@cloudflare/kumo`'s `Sidebar`.
 */
export const Sidebar = Object.assign(SidebarRoot, {
  Provider,
  Header,
  Content,
  Footer,
  Loading,
  Group,
  GroupLabel,
  Menu,
  MenuItem,
  MenuButton,
  MenuBadge,
  MenuSub,
  MenuSubItem,
  MenuSubButton,
  Separator,
  Trigger,
  PanelIcon,
  Close,
  Rail,
  ResizeHandle,
  MenuChevron,
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
  SlidingViews,
  SlidingView,
});
