// What a chart demo's Astro island does on kumo-ui.com: `client:visible`
// renders the server HTML until the island scrolls into view, then hydrates;
// the React demos then follow the page's theme with `useIsDarkMode` (ECharts
// and legend dots take colors from `isDarkMode`, not CSS tokens).
import {
  Chart,
  TimeseriesChart,
  type ChartProps,
  type TimeseriesChartProps,
} from "@kumo-effect/kumo";
import { Effect, Queue, Schema, Stream } from "effect";
import { Component, Mount, Subscription, UiSchema } from "effect/ui";
import { Html, HtmlMount } from "effect/ui/html";

const getIsDark = () => {
  const root = document.documentElement;
  const mode = root.getAttribute("data-mode");
  if (mode === "dark") return true;
  if (mode === "light") return false;
  if (root.classList.contains("dark")) return true;
  if (root.classList.contains("light")) return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;
};

/**
 * `useIsDarkMode`'s initial state (`useState(getIsDark)`): the page's mode in
 * the browser, light on the server. Demos that draw random series per mode
 * must start in the right one, or they draw the light series first.
 */
export const initialIsDark = () =>
  typeof document === "undefined" ? false : getIsDark();

/**
 * Port of `useIsDarkMode`: the current mode (`initial`, which React already
 * has from `useState(getIsDark)`), then every change.
 */
export const darkModeSubscription = <M>(
  toMessage: (isDark: boolean, initial: boolean) => M,
) =>
  Subscription.make(
    "darkMode",
    Stream.callback<M>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const update = () =>
            Queue.offerUnsafe(queue, toMessage(getIsDark(), false));
          Queue.offerUnsafe(queue, toMessage(getIsDark(), true));
          const observer = new MutationObserver(update);
          observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["data-mode", "class"],
          });
          const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
          mql?.addEventListener("change", update);
          return { observer, mql, update };
        }),
        ({ observer, mql, update }) =>
          Effect.sync(() => {
            mql?.removeEventListener("change", update);
            observer.disconnect();
          }),
      ),
    ),
  );

/** `client:visible`: sends `message` once the element is on screen. */
export const onScreen = <M>(message: M) =>
  HtmlMount.OnScreen({}).pipe(
    Mount.map((on) => (on ? message : Component.noop)),
  );

/** The island state every chart demo holds. */
export const IslandFields = {
  /** Hydrated: on screen once (`client:visible`) or from the start (`client:only`). */
  hydrated: Schema.Boolean,
  isDarkMode: Schema.Boolean,
  /** The mode markup colors use (see `markupIsDark`). */
  markupDark: Schema.optional(Schema.Boolean),
};

export const IslandMessages = {
  Hydrated: {},
  ChangedDarkMode: {
    isDarkMode: Schema.Boolean,
    initial: Schema.optional(Schema.Boolean),
  },
};

export interface Island {
  readonly hydrated: boolean;
  readonly isDarkMode: boolean;
  readonly markupDark?: boolean | undefined;
}

/**
 * The mode for markup colors (legend dots), not ECharts options. React hydrates
 * an island's server HTML, rendered light, with the page's mode already in
 * state and doesn't patch the mismatched attributes, so that markup keeps the
 * mode it first rendered in until the mode changes. Init `markupDark` with
 * `initialIsDark()`: hydration adopts the server's model (light), a client
 * mount gets the page's mode.
 */
export const markupIsDark = (island: Island) =>
  island.markupDark ?? island.isDarkMode;

/** `ChangedDarkMode`: `markupDark` follows once the mode really changes. */
export const changedDarkMode = <T extends Island>(
  model: T,
  {
    isDarkMode,
    initial,
  }: { isDarkMode: boolean; initial?: boolean | undefined },
): T =>
  initial
    ? { ...model, isDarkMode }
    : isDarkMode === model.isDarkMode
      ? model
      : { ...model, isDarkMode, markupDark: isDarkMode };

/**
 * Runs the island's behavior around a stateful demo's view: until hydrated,
 * the view (rendered without mounts) gets an on-screen mount on its root;
 * once hydrated, the demo follows dark mode.
 */
export const island = <H, D>(
  model: Island,
  messages: {
    readonly Hydrated: () => H;
    readonly ChangedDarkMode: (args: {
      isDarkMode: boolean;
      initial: boolean;
    }) => D;
  },
) => ({
  subscriptions: model.hydrated
    ? [
        darkModeSubscription((isDarkMode, initial) =>
          messages.ChangedDarkMode({ isDarkMode, initial }),
        ),
      ]
    : [],
  root: <B>(builder: B): B =>
    model.hydrated || builder == null
      ? builder
      : (builder as any).onMount(onScreen(messages.Hydrated())),
});

const DemoMessage = UiSchema.TaggedEnum(IslandMessages);

/**
 * A demo whose view only depends on the island state. `hydrated` is `false`
 * until the island would hydrate; the view renders `ChartSlot`/
 * `TimeseriesSlot` for its charts, which stay empty containers until then.
 */
export const islandDemo = (
  name: string,
  view: (h: Html.H<typeof DemoMessage.Type>, island: Island) => any,
  /** `eager`: `client:load` or `client:only`, hydrated from the start. */
  options: { readonly eager?: boolean } = {},
) => {
  const component = Html.component({
    name,
    model: Schema.Struct(IslandFields),
    message: DemoMessage,
  }).make({
    init: () => ({
      hydrated: options.eager ?? false,
      isDarkMode: initialIsDark(),
      markupDark: initialIsDark(),
    }),
    update: {
      // React's island reads the page's mode as it hydrates (`useState(getIsDark)`);
      // the server's model, adopted on hydration, is light.
      Hydrated: ($) =>
        $.evolve({ hydrated: true, isDarkMode: initialIsDark() }),
      ChangedDarkMode: ($, args) => changedDarkMode($.model, args),
    },
    subscriptions: ({ model }) => island(model, DemoMessage).subscriptions,
    view: (h, model) => island(model, DemoMessage).root(view(h, model)),
  });
  // `key` tells apart two instances on one page.
  return <M>(h: Html.H<M>, key?: string) =>
    component(h, key === undefined ? {} : { key });
};

/**
 * `Chart`, or before hydration the container React's SSR sends (the same
 * element without its ECharts mount).
 */
export const ChartSlot = <M>(
  h: Html.H<M>,
  hydrated: boolean,
  props: ChartProps<M>,
) =>
  hydrated
    ? Chart(h, props)
    : h.div
        .class("w-full")
        .style({ height: `${props.height ?? 350}px` } as Html.Style);

/**
 * `TimeseriesChart`, or before hydration the markup React's SSR sends (the
 * same elements without the ECharts mount).
 */
export const TimeseriesSlot = <M>(
  h: Html.H<M>,
  hydrated: boolean,
  props: TimeseriesChartProps<M>,
) => {
  if (hydrated || props.loading) return TimeseriesChart(h, props);
  const height = `${props.height ?? 350}px`;
  return h.div
    .class("relative w-full")
    .style({ height })
    .attrs({
      id: h.id("timeseries-chart-trigger"),
      "data-base-ui-tooltip-trigger": "",
    })
    .children(
      h.div
        .class("w-full")
        .style({ height })
        .attrs({ tabindex: "0", role: "img" }),
    );
};

/**
 * Caches a value per dark mode, like React's `useMemo(…, [isDarkMode])`:
 * `TimeseriesChart` keeps its ECharts options while `data` is the same array.
 */
export const perMode = <T>(make: (isDarkMode: boolean) => T) => {
  const cache = new Map<boolean, T>();
  return (isDarkMode: boolean): T => {
    if (!cache.has(isDarkMode)) cache.set(isDarkMode, make(isDarkMode));
    return cache.get(isDarkMode)!;
  };
};
