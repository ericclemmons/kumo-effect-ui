/**
 * Tabs, on the kit's headless `Tabs`.
 *
 * `KumoTabs` owns the uncontrolled value and the overflow state (Kumo's
 * `useOverflowDetect`); one mount on the root watches the list's overflow,
 * scrolls a clicked tab into the list, runs the overflow controls and the
 * mouse drag-to-scroll, as Kumo's hooks do.
 *
 * DOM differences from Base UI, patched after the kit's parts: Base UI writes
 * `aria-disabled="false"` on enabled tabs and `data-composite-item-active` on
 * the tab in the Tab order, and an unmeasured indicator carries zeroed
 * `--active-tab-*` properties.
 */
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Tabs as KitTabs } from "effect/ui/kit";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";

/** Tabs variant definitions. */
export const KUMO_TABS_VARIANTS = {
  variant: ["segmented", "underline"],
  size: ["base", "sm"],
} as const;

export const KUMO_TABS_DEFAULT_VARIANTS = {
  variant: "segmented",
  size: "base",
} as const;

export const KUMO_TABS_STYLING = {
  container: {
    height: 34,
    borderRadius: 8,
    background: "color-accent",
    padding: 1,
  },
  tab: {
    paddingX: 10,
    verticalMargin: 1,
    fontSize: 16,
    fontWeight: 500,
    borderRadius: 8,
    activeColor: "text-color-surface",
    inactiveColor: "text-color-label",
  },
  indicator: {
    background: "color-surface-secondary",
    ring: "color-color-2",
    borderRadius: 6,
    shadow: "shadow-sm",
  },
} as const;

/** Labels for internationalization of Tabs component. */
export interface TabsLabels {
  /** Aria label for the button that scrolls to earlier tabs. @default "Scroll tabs left" ("Scroll tabs right" in RTL) */
  readonly scrollStart?: string | undefined;
  /** Aria label for the button that scrolls to later tabs. @default "Scroll tabs right" ("Scroll tabs left" in RTL) */
  readonly scrollEnd?: string | undefined;
}

const DEFAULT_LABELS = {
  scrollStart: "Scroll tabs left",
  scrollEnd: "Scroll tabs right",
};

const DEFAULT_RTL_LABELS = {
  scrollStart: "Scroll tabs right",
  scrollEnd: "Scroll tabs left",
};

export type KumoTabsVariant = (typeof KUMO_TABS_VARIANTS.variant)[number];
export type KumoTabsSize = (typeof KUMO_TABS_VARIANTS.size)[number];

export interface KumoTabsVariantsProps {
  /** @default "segmented" */
  readonly variant?: KumoTabsVariant | undefined;
  /** @default "base" */
  readonly size?: KumoTabsSize | undefined;
}

/** Configuration for a single tab within the Tabs component. */
export interface TabsItem<M> {
  /** Unique identifier for the tab, used as the controlled value. */
  readonly value: string;
  /** Display content for the tab trigger. */
  readonly label: Children<M>;
  /** Additional CSS classes for this tab trigger. */
  readonly className?: string | undefined;
  /** Element to draw the tab with instead of a `<button>`, such as `h.a.attr("href", "/settings")`. */
  readonly render?: View.PartTarget<"a" | "button"> | undefined;
  /** Whether the tab is disabled. Remains focusable for keyboard navigation, but cannot be activated. */
  readonly disabled?: boolean | undefined;
}

const OverflowState = {
  isRtl: Schema.Boolean,
  isOverflowing: Schema.Boolean,
  canScrollStart: Schema.Boolean,
  canScrollEnd: Schema.Boolean,
};

type OverflowState = {
  readonly isRtl: boolean;
  readonly isOverflowing: boolean;
  readonly canScrollStart: boolean;
  readonly canScrollEnd: boolean;
};

const TabsMessage = UiSchema.TaggedEnum({
  SelectedTab: { value: Schema.String },
  ChangedOverflow: OverflowState,
});

export const TabsEvents = UiSchema.TaggedEnum({
  ChangedValue: { value: Schema.String },
});

const isRightToLeft = (el: HTMLElement) =>
  getComputedStyle(el).direction === "rtl";

const getNextOverflowState = (el: HTMLElement): OverflowState => {
  const rtl = isRightToLeft(el);
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  // In RTL, scrollLeft runs from 0 at the first tab down to -maxScroll at the last.
  const scrolled = Math.min(
    Math.max(0, rtl ? -el.scrollLeft : el.scrollLeft),
    maxScroll,
  );
  return {
    isRtl: rtl,
    isOverflowing: maxScroll > 1,
    canScrollStart: scrolled > 1,
    canScrollEnd: maxScroll - scrolled > 1,
  };
};

const sameOverflow = (a: OverflowState, b: OverflowState) =>
  a.isRtl === b.isRtl &&
  a.isOverflowing === b.isOverflowing &&
  a.canScrollStart === b.canScrollStart &&
  a.canScrollEnd === b.canScrollEnd;

const getTabsScrollSize = (
  containerWidth: number,
  tabs: ReadonlyArray<HTMLElement>,
) => {
  let totalWidth = 0;
  for (const tab of tabs) {
    const tabWidth = tab.offsetWidth;
    if (totalWidth + tabWidth > containerWidth)
      return totalWidth || containerWidth;
    totalWidth += tabWidth;
  }
  return Math.max(80, Math.floor(containerWidth * 0.8));
};

const scrollTabs = (el: HTMLElement, direction: "start" | "end") => {
  const tabEls = Array.from(
    el.querySelectorAll<HTMLElement>('[data-kumo-part="tab"]'),
  );
  const distance = getTabsScrollSize(el.clientWidth, tabEls);
  const towardEnd = direction === "end" ? distance : -distance;
  el.scrollBy({
    left: isRightToLeft(el) ? -towardEnd : towardEnd,
    behavior: "smooth",
  });
};

const scrollTabIntoList = (
  list: HTMLElement | null,
  tab: HTMLElement,
  isRtl: boolean,
) => {
  if (!list || list.scrollWidth <= list.clientWidth) return;

  const listRect = list.getBoundingClientRect();
  const tabRect = tab.getBoundingClientRect();
  const style = getComputedStyle(list);
  const maxPad = Math.max(0, (listRect.width - tabRect.width) / 2);
  const padLeft = Math.min(parseFloat(style.scrollPaddingLeft) || 0, maxPad);
  const padRight = Math.min(parseFloat(style.scrollPaddingRight) || 0, maxPad);

  let delta = 0;
  if (isRtl) {
    if (tabRect.right > listRect.right - padRight) {
      delta = tabRect.right - (listRect.right - padRight);
    } else if (tabRect.left < listRect.left + padLeft) {
      delta = tabRect.left - (listRect.left + padLeft);
    }
  } else if (tabRect.left < listRect.left + padLeft) {
    delta = tabRect.left - (listRect.left + padLeft);
  } else if (tabRect.right > listRect.right - padRight) {
    delta = tabRect.right - (listRect.right - padRight);
  }

  if (Math.abs(delta) < 1) return;

  const behavior: ScrollBehavior =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
  if (typeof list.scrollTo === "function") {
    list.scrollTo({ left: list.scrollLeft + delta, behavior });
  } else {
    list.scrollLeft += delta;
  }
};

/** Base UI's `scrollIntoViewIfNeeded` for a horizontal composite (`offsetLeft` up to `list`). */
const scrollActiveTabIntoView = (list: HTMLElement, isRtl: boolean) => {
  const tab = list.querySelector<HTMLElement>("[data-composite-item-active]");
  if (!tab || list.clientWidth >= list.scrollWidth) return;
  let offset = 0;
  let element: HTMLElement | null = tab;
  while (element?.offsetParent) {
    offset += element.offsetLeft;
    if (element.offsetParent === list) break;
    element = element.offsetParent as HTMLElement;
  }
  const listStyle = getComputedStyle(list);
  const tabStyle = getComputedStyle(tab);
  const padLeft = parseFloat(listStyle.scrollPaddingLeft) || 0;
  const padRight = parseFloat(listStyle.scrollPaddingRight) || 0;
  const marginLeft = parseFloat(tabStyle.scrollMarginLeft) || 0;
  const marginRight = parseFloat(tabStyle.scrollMarginRight) || 0;
  const end = offset + tab.offsetWidth + marginRight;
  const overEnd = end > list.scrollLeft + list.clientWidth - padRight;
  const overStart = offset - marginLeft < list.scrollLeft + padLeft;
  const toEnd = end - list.clientWidth + padRight;
  const toStart = offset - marginLeft - padLeft;
  let left = list.scrollLeft;
  if (isRtl) {
    if (overStart) left = toStart;
    else if (overEnd) left = toEnd;
  } else if (overEnd) left = toEnd;
  else if (overStart) left = toStart;
  list.scrollTo({ left, top: list.scrollTop, behavior: "auto" });
};

/**
 * Kumo's `useOverflowDetect`, `useHorizontalDragScroll`, `scrollTabs` and the
 * tabs' `scrollTabIntoList` on click, on the root so the kit keeps the list's
 * own mount.
 */
const WatchTabsOverflow = Mount.makeStream(
  "WatchTabsOverflow",
  {},
  (node: unknown) =>
    Stream.callback<OverflowState>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          if (!(node instanceof HTMLElement)) return () => {};
          const list = node.querySelector<HTMLElement>(
            ":scope > [role=tablist]",
          );
          if (list === null) return () => {};
          let state: OverflowState = {
            isRtl: false,
            isOverflowing: false,
            canScrollStart: false,
            canScrollEnd: false,
          };
          const check = () => {
            const next = getNextOverflowState(list);
            if (sameOverflow(state, next)) return;
            state = next;
            Queue.offerUnsafe(queue, next);
          };

          let drag: {
            pointerId: number;
            startX: number;
            scrollLeft: number;
            dragging: boolean;
          } | null = null;
          let suppressClick = false;
          const onPointerDown = (event: PointerEvent) => {
            if (
              !state.isOverflowing ||
              event.pointerType !== "mouse" ||
              event.button !== 0
            )
              return;
            drag = {
              pointerId: event.pointerId,
              startX: event.clientX,
              scrollLeft: list.scrollLeft,
              dragging: false,
            };
            suppressClick = false;
          };
          const onPointerMove = (event: PointerEvent) => {
            if (
              !state.isOverflowing ||
              drag === null ||
              drag.pointerId !== event.pointerId
            )
              return;
            const movementX = event.clientX - drag.startX;
            if (!drag.dragging) {
              if (Math.abs(movementX) <= 3) return;
              drag.dragging = true;
              suppressClick = true;
              list.setPointerCapture(event.pointerId);
            }
            event.preventDefault();
            list.scrollLeft = drag.scrollLeft - movementX;
          };
          const onPointerUp = (event: PointerEvent) => {
            if (drag === null || drag.pointerId !== event.pointerId) return;
            drag = null;
            if (list.hasPointerCapture(event.pointerId))
              list.releasePointerCapture(event.pointerId);
            if (suppressClick) setTimeout(() => (suppressClick = false), 0);
          };
          const onPointerCancel = (event: PointerEvent) => {
            if (drag === null || drag.pointerId !== event.pointerId) return;
            drag = null;
            if (list.hasPointerCapture(event.pointerId))
              list.releasePointerCapture(event.pointerId);
          };
          const onClickCapture = (event: MouseEvent) => {
            if (!suppressClick) return;
            event.preventDefault();
            event.stopPropagation();
            suppressClick = false;
          };
          const onClick = (event: MouseEvent) => {
            const target =
              event.target instanceof Element ? event.target : null;
            const tab = target?.closest<HTMLElement>('[data-kumo-part="tab"]');
            if (tab && list.contains(tab)) {
              scrollTabIntoList(list, tab, state.isRtl);
              return;
            }
            const control = target?.closest<HTMLElement>(
              '[data-kumo-part="overflow-control"]',
            );
            if (control && control.parentElement === node) {
              scrollTabs(
                list,
                control.dataset.side === "start" ? "start" : "end",
              );
            }
          };

          const ro = new ResizeObserver(check);
          ro.observe(list);
          const mo = new MutationObserver(check);
          mo.observe(list, {
            childList: true,
            characterData: true,
            subtree: true,
          });
          list.addEventListener("scroll", check, { passive: true });
          list.addEventListener("pointerdown", onPointerDown, true);
          list.addEventListener("pointermove", onPointerMove, true);
          list.addEventListener("pointerup", onPointerUp, true);
          list.addEventListener("pointercancel", onPointerCancel, true);
          list.addEventListener("click", onClickCapture, true);
          node.addEventListener("click", onClick);
          // Base UI's CompositeRoot scrolls the active tab into view on mount.
          scrollActiveTabIntoView(list, isRightToLeft(list));
          check();
          return () => {
            ro.disconnect();
            mo.disconnect();
            list.removeEventListener("scroll", check);
            list.removeEventListener("pointerdown", onPointerDown, true);
            list.removeEventListener("pointermove", onPointerMove, true);
            list.removeEventListener("pointerup", onPointerUp, true);
            list.removeEventListener("pointercancel", onPointerCancel, true);
            list.removeEventListener("click", onClickCapture, true);
            node.removeEventListener("click", onClick);
          };
        }),
        (cleanup) => Effect.sync(cleanup),
      ),
    ),
);

/** Base UI's `Tabs.Root` with Kumo's uncontrolled value and overflow state. */
export const KumoTabs = Html.component({
  name: "KumoTabs",
  props: Schema.Struct({
    tabs: Schema.Array(
      Schema.Struct({
        value: Schema.String,
        disabled: Schema.optional(Schema.Boolean),
      }),
    ),
    value: Schema.optional(Schema.String),
    selectedValue: Schema.optional(Schema.String),
    activateOnFocus: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    value: Schema.NullOr(Schema.String),
    ...OverflowState,
  }),
  message: TabsMessage,
  events: TabsEvents,
  restore: false,
}).make({
  init: ($) => {
    const { tabs } = $.props;
    const fallbackValue =
      tabs.find((tab) => !tab.disabled)?.value ?? tabs[0]?.value ?? null;
    return {
      value: $.props.selectedValue ?? fallbackValue,
      isRtl: false,
      isOverflowing: false,
      canScrollStart: false,
      canScrollEnd: false,
    };
  },
  update: {
    SelectedTab: ($, { value }) =>
      $.evolve({ value }).emit(TabsEvents.ChangedValue({ value })),
    ChangedOverflow: ($, state) => $.evolve(state),
  },
  parts: (p, model) => {
    const value = p.props.value ?? model.value;
    return p.child(KitTabs, {
      props: {
        value,
        tabs: p.props.tabs,
        ...(p.props.activateOnFocus !== undefined
          ? { activateOnFocus: p.props.activateOnFocus }
          : {}),
      },
      onEmit: { Selected: ({ value }) => TabsMessage.SelectedTab({ value }) },
      parts: (tabs) => ({
        ...tabs,
        isRtl: model.isRtl,
        isOverflowing: model.isOverflowing,
        canScrollStart: model.canScrollStart,
        canScrollEnd: model.canScrollEnd,
        root: p.part(tabs.root, (b) =>
          b.onMount(
            WatchTabsOverflow().pipe(
              Mount.map((state) => TabsMessage.ChangedOverflow(state)),
            ),
          ),
        ),
      }),
    });
  },
});

/** Tabs props. Mirrors `@cloudflare/kumo`'s `TabsProps`. */
export interface TabsProps<M> extends KumoTabsVariantsProps {
  /** Array of tab items to render. */
  readonly tabs?: ReadonlyArray<TabsItem<M>> | undefined;
  /** Controlled value. When set, component becomes controlled. */
  readonly value?: string | undefined;
  /** Default selected value for uncontrolled mode. Ignored when `value` is set. */
  readonly selectedValue?: string | undefined;
  /** Message sent when the active tab changes. */
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  /** When `true`, tabs are activated immediately upon receiving focus via arrow keys. */
  readonly activateOnFocus?: boolean | undefined;
  /** Additional CSS classes for the root element. */
  readonly className?: string | undefined;
  /** Additional CSS classes for the tab list element. */
  readonly listClassName?: string | undefined;
  /** Additional CSS classes for the indicator element. */
  readonly indicatorClassName?: string | undefined;
  /** Labels for internationalization of aria-labels. All labels have English defaults. */
  readonly labels?: TabsLabels | undefined;
  /** Accessible name for the tab list, when no visible heading names it. */
  readonly "aria-label"?: string | undefined;
  /** Id of the element that names the tab list. */
  readonly "aria-labelledby"?: string | undefined;
  /** Tells several Tabs under one parent apart. */
  readonly key?: string | undefined;
}

const UNMEASURED_INDICATOR = {
  "--active-tab-left": "0px",
  "--active-tab-right": "0px",
  "--active-tab-top": "0px",
  "--active-tab-bottom": "0px",
  "--active-tab-width": "0px",
  "--active-tab-height": "0px",
} as Html.Style;

const OverflowControl = <M>(
  h: Html.H<M>,
  options: {
    readonly side: "start" | "end";
    readonly isRtl: boolean;
    readonly visible: boolean;
    readonly variant: KumoTabsVariant;
    readonly size: KumoTabsSize;
    readonly label: string;
  },
) => {
  const { side, isRtl, visible, variant, size, label } = options;
  const isStart = side === "start";
  const isLeft = isStart !== isRtl;
  const isSegmented = variant === "segmented";
  return h.button
    .attrs({
      type: "button",
      "data-kumo-component": "Tabs",
      "data-kumo-part": "overflow-control",
      "data-side": side,
      "aria-label": label,
      "aria-hidden": visible ? "false" : "true",
      tabindex: visible ? "0" : "-1",
    })
    .class(
      cn(
        "absolute inset-y-0 z-3 flex items-center border-0 bg-transparent p-0 transition-opacity duration-150 focus:outline-hidden focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-kumo-brand",
        isLeft
          ? "left-0 justify-start bg-linear-to-r"
          : "right-0 justify-end bg-linear-to-l",
        visible
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0",
        isSegmented
          ? "from-kumo-recessed via-kumo-recessed/95 to-transparent"
          : "from-kumo-base via-kumo-base/95 to-transparent",
        isSegmented && (size === "sm" ? "w-8 rounded" : "w-10 rounded-md"),
        !isSegmented && "w-8",
      ),
    )
    .children(
      h.span
        .class(
          cn(
            "flex items-center justify-center text-kumo-subtle transition-colors hover:text-kumo-default",
            size === "sm" ? "size-5" : "size-6",
            isSegmented
              ? size === "sm"
                ? "rounded-sm"
                : "rounded-md"
              : "rounded",
            isLeft ? "ml-1" : "mr-1",
          ),
        )
        .children(
          h.svg
            .attrs({
              viewBox: "0 0 16 16",
              fill: "none",
              class: "size-3.5",
              "aria-hidden": "true",
            })
            .children(
              h.path.attrs({
                d: isLeft
                  ? "M9.25 4.25L5.75 8L9.25 11.75"
                  : "M6.75 4.25L10.25 8L6.75 11.75",
                stroke: "currentColor",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                "stroke-width": "2",
              }),
            ),
        ),
    );
};

/**
 * Tab navigation component with segmented or underline style, with an
 * animated active indicator.
 *
 * ```ts
 * Tabs(h, {
 *   tabs: [{ value: "tab1", label: "Tab 1" }, { value: "tab2", label: "Tab 2" }],
 *   value: model.tab,
 *   onValueChange: (value) => Msg.SelectedTab({ value }),
 * })
 * ```
 */
export const Tabs = <M>(h: Html.H<M>, props: TabsProps<M>) => {
  const {
    tabs: items = [],
    value,
    selectedValue,
    onValueChange,
    activateOnFocus,
    className,
    listClassName,
    indicatorClassName,
    labels: labelsProp,
    variant = KUMO_TABS_DEFAULT_VARIANTS.variant,
    size = KUMO_TABS_DEFAULT_VARIANTS.size,
  } = props;
  if (items.length === 0) return null;

  const isSegmented = variant === "segmented";
  const isUnderline = variant === "underline";
  const isSm = size === "sm";

  return KumoTabs(h, {
    // Two Tabs in one view would otherwise share tab ids, and each indicator
    // would measure the first one's active tab.
    key: props.key ?? scopedKey(h, "tabs", "tabs"),
    props: {
      tabs: items.map((item) =>
        item.disabled
          ? { value: item.value, disabled: true }
          : { value: item.value },
      ),
      ...(value !== undefined ? { value } : {}),
      ...(selectedValue !== undefined ? { selectedValue } : {}),
      ...(activateOnFocus !== undefined ? { activateOnFocus } : {}),
    },
    onEmit: { ChangedValue: ({ value }) => onValueChange?.(value) },
    view: restartScopedKeys(h, (tabs) => {
      const { isRtl, isOverflowing, canScrollStart, canScrollEnd } = tabs;
      const labels = {
        ...(isRtl ? DEFAULT_RTL_LABELS : DEFAULT_LABELS),
        ...definedLabels(labelsProp),
      };
      return tabs
        .root(
          h.div.class(
            cn(
              "relative isolate min-w-0 font-medium",
              isSegmented &&
                (isSm ? "h-5.5 rounded" : "h-8 rounded-md") +
                  " ring ring-kumo-hairline/70",
              className,
            ),
          ),
        )
        .children(
          isSegmented
            ? h.div
                .attrs({
                  "aria-hidden": "true",
                  "data-kumo-component": "Tabs",
                  "data-kumo-part": "track",
                })
                .class(
                  cn(
                    "pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 bg-kumo-recessed",
                    isSm ? "h-5.5 rounded" : "h-8 rounded-md",
                  ),
                )
            : null,
          tabs
            .list(
              h.div
                .attrs({
                  "aria-label": props["aria-label"],
                  "aria-labelledby": props["aria-labelledby"],
                  "data-overflowing": isOverflowing ? "" : undefined,
                  "data-overflow-start": canScrollStart ? "" : undefined,
                  "data-overflow-end": canScrollEnd ? "" : undefined,
                })
                .class(
                  cn(
                    "kumo-tabs-list relative flex min-w-0 shrink scroll-px-(--scroll-fade-width) items-stretch [--scroll-fade-width:3rem]",
                    isSegmented && !isOverflowing
                      ? "overflow-visible"
                      : "overflow-x-auto overflow-y-hidden",
                    isSegmented &&
                      (isOverflowing
                        ? isSm
                          ? "-top-1 -mx-0.5 h-7.5 rounded px-0.5 py-1"
                          : "-top-1 -mx-0.5 h-10 rounded-md px-0.5 py-1"
                        : isSm
                          ? "h-5.5 rounded"
                          : "h-8 rounded-md"),
                    isOverflowing && "cursor-grab active:cursor-grabbing",
                    isRtl && "[--scroll-fade-direction:to_left]",
                    isUnderline && "gap-4 border-b border-kumo-hairline pb-2",
                    isUnderline && (isSm ? "h-6.5" : "h-7.5"),
                    listClassName,
                  ),
                ),
            )
            .children(
              ...items.map((item) => {
                const element = (item.render ??
                  h.button) as View.PartTarget<"button">;
                const tab = tabs.tab({
                  element: (element as any)
                    .attrs({
                      "data-kumo-component": "Tabs",
                      "data-kumo-part": "tab",
                    })
                    .class(
                      cn(
                        "relative z-2 flex items-center rounded bg-transparent whitespace-nowrap focus:ring-kumo-focus/50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand",
                        // The scrolling list clips external outlines; keep the forced-colors
                        // fallback inside the tab, like the segmented variant's focus ring.
                        "forced-colors:focus-visible:-outline-offset-2",
                        isOverflowing
                          ? "cursor-grab active:cursor-grabbing"
                          : "cursor-pointer",
                        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
                        isSm ? "text-xs" : "text-base",
                        isSegmented &&
                          "text-kumo-subtle hover:not-data-disabled:text-kumo-default focus-visible:ring-inset aria-selected:text-kumo-default",
                        isSegmented &&
                          (isSm ? "rounded px-2" : "rounded-md px-2.5"),
                        isUnderline &&
                          "text-kumo-subtle hover:not-data-disabled:bg-kumo-tint hover:not-data-disabled:text-kumo-default aria-selected:font-medium aria-selected:text-kumo-default aria-selected:hover:not-data-disabled:bg-kumo-tint",
                        isUnderline && (isSm ? "px-1.5 py-2.5" : "px-2 py-3"),
                        item.className,
                      ),
                    )
                    .key(item.value),
                  value: item.value,
                }) as any;
                const inTabOrder = tab.elementAttrs?.tabindex === "0";
                return tab
                  .attrs({
                    // Base UI writes `aria-disabled="false"` on native buttons only.
                    "aria-disabled": item.disabled
                      ? "true"
                      : tab.tag === "button"
                        ? "false"
                        : undefined,
                    "data-composite-item-active": inTabOrder ? "" : undefined,
                  })
                  .children(item.label as any);
              }),
              tabs.indicator(
                h.div
                  .attrs({
                    "data-kumo-component": "Tabs",
                    "data-kumo-part": "indicator",
                  })
                  .style(UNMEASURED_INDICATOR)
                  .class(
                    cn(
                      "absolute left-0 z-1",
                      "w-(--active-tab-width) translate-x-(--active-tab-left) transition-all duration-200",
                      isSegmented &&
                        cn(
                          "top-(--active-tab-top) h-(--active-tab-height) bg-kumo-base shadow-sm ring ring-kumo-line",
                          isSm ? "rounded" : "rounded-md",
                        ),
                      isUnderline && "bottom-0 h-0.5 bg-kumo-brand",
                      indicatorClassName,
                    ),
                  ),
              ),
            ),
          isSegmented
            ? OverflowControl(h, {
                side: "start",
                isRtl,
                visible: canScrollStart,
                variant,
                size,
                label: labels.scrollStart,
              })
            : null,
          isSegmented
            ? OverflowControl(h, {
                side: "end",
                isRtl,
                visible: canScrollEnd,
                variant,
                size,
                label: labels.scrollEnd,
              })
            : null,
        );
    }),
  });
};

const definedLabels = (labels: TabsLabels | undefined) =>
  Object.fromEntries(
    Object.entries(labels ?? {}).filter(([, v]) => v !== undefined),
  ) as Partial<typeof DEFAULT_LABELS>;
