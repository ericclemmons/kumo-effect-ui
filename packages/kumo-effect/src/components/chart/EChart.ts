// Chart hands its `<div>` to ECharts through a stream mount, like React's
// effects in Kumo's `EChart.tsx`: init (re-created when `isDarkMode` or the
// `echarts` instance changes), `setOption` with the same defaults on every
// options change, events bound by name, and a ResizeObserver that skips its
// first callback. Mounts don't run on the server, so SSR sends the empty
// container, as React's SSR does.
import type {
  EChartsOption,
  SetOptionOpts,
  TooltipComponentOption,
} from "echarts";
import type * as echarts from "echarts/core";
import { Effect, Queue, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { CHART_DARK_COLORS, CHART_LIGHT_COLORS } from "./Color.ts";

/** Parameters passed to mouse event handlers on chart elements */
export type EChartsMouseEventParams = {
  componentType: string;
  seriesType?: string;
  seriesIndex?: number;
  seriesName?: string;
  name?: string;
  dataIndex?: number;
  data?: any;
  dataType?: string;
  value?: number | any[];
  color?: string;
};

/**
 * Tooltip options with the `formatter` property removed and replaced with
 * `dangerousHtmlFormatter` to make the security implications more explicit.
 */
export type SafeTooltipOption = Omit<TooltipComponentOption, "formatter"> & {
  /**
   * USE WITH CAUTION: Use this only for trusted HTML content. Escape
   * user-provided data, for example with `encodeHTML` from `echarts/format`.
   */
  dangerousHtmlFormatter?: TooltipComponentOption["formatter"];
};

export type KumoChartOption = {
  [K in keyof EChartsOption]: K extends "tooltip"
    ? SafeTooltipOption | SafeTooltipOption[] | undefined
    : EChartsOption[K];
};

type LegendSelectParams = { name: string; selected: Record<string, boolean> };

/** ECharts event payloads, by event name. Mirrors `@cloudflare/kumo`'s `ChartEvents`. */
export interface ChartEventParams {
  click: EChartsMouseEventParams;
  dblclick: EChartsMouseEventParams;
  mousedown: EChartsMouseEventParams;
  mousemove: EChartsMouseEventParams;
  mouseup: EChartsMouseEventParams;
  mouseover: EChartsMouseEventParams;
  mouseout: EChartsMouseEventParams;
  globalout: any;
  contextmenu: any;
  legendselectchanged: LegendSelectParams;
  legendselected: LegendSelectParams;
  legendunselected: LegendSelectParams;
  legendscroll: any;
  datazoom: any;
  datarangeselected: any;
  timelinechanged: any;
  timelineplaychanged: any;
  restore: any;
  dataviewchanged: any;
  magictypechanged: any;
  pieselectchanged: any;
  pieselected: any;
  pieunselected: any;
  mapselectchanged: any;
  mapselected: any;
  mapunselected: any;
  geoselectchanged: any;
  geoselected: any;
  geounselected: any;
  axisareaselected: any;
  brush: any;
  brushselected: any;
  brushend: {
    areas: Array<{
      coordRange: any;
      brushType?: string;
      panelId?: string;
      range?: any;
    }>;
  };
}

/**
 * ECharts event handlers that can be attached to a `Chart`. Each returns the
 * message to send (or `undefined` for none), like a React callback.
 */
export type ChartEvents<M> = {
  readonly [K in keyof ChartEventParams]: (
    params: ChartEventParams[K],
  ) => M | undefined;
};

/** Props for the low-level `Chart` wrapper around Apache ECharts */
export interface ChartProps<M> {
  /**
   * The ECharts core instance imported by the consumer, so the consumer
   * controls which ECharts modules are bundled.
   */
  readonly echarts: typeof echarts;
  /** ECharts option object — passed through to `chart.setOption()` */
  readonly options: KumoChartOption;
  /** Second argument to `chart.setOption()`. Defaults to `{ notMerge: false, lazyUpdate: true }`. */
  readonly optionUpdateBehavior?: SetOptionOpts | undefined;
  readonly className?: string | undefined;
  /** Initialises ECharts with its built-in dark theme. Changing it re-creates the chart. */
  readonly isDarkMode?: boolean | undefined;
  /** Height of the chart container in pixels. Defaults to `350`. */
  readonly height?: number | undefined;
  /** Container aspect ratio as `width / height`. When set, `height` is ignored. */
  readonly aspectRatio?: number | string | undefined;
  /** Subset of ECharts events to listen for. */
  readonly onEvents?: Partial<ChartEvents<M>> | undefined;
  /** Called with the ECharts instance after init (and `null` on dispose), like React's `ref`. */
  readonly onInstance?: ((chart: echarts.ECharts | null) => void) | undefined;
}

const transformTooltip = (tooltipObj: SafeTooltipOption) => {
  const { dangerousHtmlFormatter, ...restOfTooltip } = tooltipObj;
  return { ...restOfTooltip, formatter: dangerousHtmlFormatter };
};

export const prepareChartOptions = ({
  options,
  isDarkMode,
}: {
  options: KumoChartOption;
  isDarkMode?: boolean | undefined;
}): EChartsOption => {
  const withDefaults: EChartsOption = {
    backgroundColor: "transparent",
    color: isDarkMode ? CHART_DARK_COLORS : CHART_LIGHT_COLORS,
    ...(options as EChartsOption),
  };

  if (!withDefaults.tooltip) return withDefaults;

  return {
    ...withDefaults,
    tooltip: Array.isArray(withDefaults.tooltip)
      ? withDefaults.tooltip.map((t) =>
          transformTooltip(t as SafeTooltipOption),
        )
      : transformTooltip(withDefaults.tooltip as SafeTooltipOption),
  } as EChartsOption;
};

export interface ChartEvent {
  readonly event: string;
  readonly params: unknown;
}

/** The args `runEChart` follows. */
export interface EChartArgs {
  readonly echarts: unknown;
  readonly options: any;
  readonly optionUpdateBehavior: any;
  readonly isDarkMode: boolean;
  readonly events: ReadonlyArray<string>;
  readonly onInstance: any;
}

/** Hooks for a wrapper (such as `TimeseriesChart`) that drives the instance itself. */
export interface EChartHooks<Args extends EChartArgs> {
  /** After init (and re-init), with the options already set. */
  readonly onInit?: ((chart: echarts.ECharts, args: Args) => void) | undefined;
  /** After a `setOption` on an args change. */
  readonly onOptions?:
    | ((chart: echarts.ECharts, args: Args) => void)
    | undefined;
  /** Each bound event, before it's reported. */
  readonly onEvent?:
    | ((event: string, params: unknown, chart: echarts.ECharts) => void)
    | undefined;
  /** Every args change, after the chart follows it. */
  readonly onArgs?: ((args: Args) => void) | undefined;
}

/**
 * The body of `RunEChart`, shared with wrappers: init (re-created when
 * `isDarkMode` or `echarts` changes), `setOption` on each options change,
 * events bound by name, and a ResizeObserver that skips its first callback.
 */
export const runEChart = <Args extends EChartArgs>(
  node: HTMLElement,
  initial: Args,
  changes: Stream.Stream<Args>,
  hooks: EChartHooks<Args> = {},
) =>
  Stream.callback<ChartEvent>(
    Effect.fnUntraced(function* (queue) {
      let args = initial;
      let chart: echarts.ECharts | null = null;
      const wrappers = new Map<string, (params: unknown) => void>();
      const bound = new Set<string>();
      const wrapper = (event: string) => {
        let fn = wrappers.get(event);
        if (!fn) {
          fn = (params) => {
            if (chart) hooks.onEvent?.(event, params, chart);
            Queue.offerUnsafe(queue, { event, params });
          };
          wrappers.set(event, fn);
        }
        return fn;
      };
      const bind = (events: ReadonlyArray<string>) => {
        if (!chart) return;
        const next = new Set(events);
        for (const event of next)
          if (!bound.has(event)) chart.on(event, wrapper(event));
        for (const event of bound)
          if (!next.has(event)) chart.off(event, wrapper(event));
        bound.clear();
        for (const event of next) bound.add(event);
      };
      const setOption = () =>
        chart?.setOption(
          prepareChartOptions({
            options: args.options,
            isDarkMode: args.isDarkMode,
          }),
          {
            notMerge: false,
            lazyUpdate: true,
            ...args.optionUpdateBehavior,
          },
        );
      const dispose = () => {
        if (!chart) return;
        for (const event of bound) chart.off(event, wrapper(event));
        bound.clear();
        args.onInstance?.(null);
        chart.dispose();
        chart = null;
      };
      const init = () => {
        chart = (args.echarts as typeof echarts).init(
          node,
          args.isDarkMode ? "dark" : undefined,
        );
        args.onInstance?.(chart);
        setOption();
        bind(args.events);
        hooks.onInit?.(chart, args);
      };

      yield* Effect.acquireRelease(Effect.sync(init), () =>
        Effect.sync(dispose),
      );

      let isInitial = true;
      const observer = new ResizeObserver(() => {
        if (isInitial) {
          isInitial = false;
          return;
        }
        chart?.resize();
      });
      observer.observe(node);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => observer.disconnect()),
      );

      yield* Stream.runForEach(changes, (next) =>
        Effect.sync(() => {
          const previous = args;
          args = next;
          if (
            next.echarts !== previous.echarts ||
            next.isDarkMode !== previous.isDarkMode
          ) {
            dispose();
            init();
          } else {
            if (
              next.options !== previous.options ||
              next.optionUpdateBehavior !== previous.optionUpdateBehavior
            ) {
              setOption();
              if (chart) hooks.onOptions?.(chart, next);
            }
            bind(next.events);
          }
          hooks.onArgs?.(next);
        }),
      ).pipe(Effect.forkScoped);
    }),
  );

/** Hands an element to ECharts and reports the bound events. */
export const RunEChart = Mount.makeStream(
  "RunEChart",
  {
    args: {
      echarts: Schema.Any,
      options: Schema.Any,
      optionUpdateBehavior: Schema.Any,
      isDarkMode: Schema.Boolean,
      events: Schema.Array(Schema.String),
      onInstance: Schema.Any,
    },
  },
  (node: HTMLElement, initial, changes) => runEChart(node, initial, changes),
);

/**
 * Chart — a low-level wrapper around [Apache ECharts](https://echarts.apache.org).
 *
 * Manages the ECharts instance lifecycle (init, option updates, event binding,
 * resize observation, and disposal). Prefer `TimeseriesChart` for time-series
 * data; use this component when you need full control over the option object.
 *
 * ```ts
 * import * as echarts from "echarts/core";
 * Chart(h, { echarts, options: { xAxis: { data: ["A", "B"] }, yAxis: {}, series: [{ type: "bar", data: [1, 2] }] } })
 * ```
 */
export const Chart = <M>(h: Html.H<M>, props: ChartProps<M>) => {
  const {
    echarts,
    options,
    optionUpdateBehavior,
    className,
    isDarkMode,
    height = 350,
    aspectRatio,
    onEvents,
  } = props;
  const events = Object.entries(onEvents ?? {})
    .filter(([, handler]) => typeof handler === "function")
    .map(([event]) => event);
  const ariaEnabled = Boolean(
    (options.aria as { enabled?: boolean } | undefined)?.enabled,
  );
  return h.div
    .class(cn("w-full", className))
    .style(
      (aspectRatio !== undefined
        ? { aspectRatio: String(aspectRatio) }
        : { height: `${height}px` }) as Html.Style,
    )
    .attrs({
      tabindex: ariaEnabled ? "0" : undefined,
      role: ariaEnabled ? "img" : undefined,
    })
    .onMount(
      RunEChart({
        echarts,
        options,
        optionUpdateBehavior,
        isDarkMode: Boolean(isDarkMode),
        events,
        onInstance: props.onInstance,
      }).pipe(
        Mount.map(({ event, params }: ChartEvent) => {
          const handler = (
            onEvents as
              | Record<string, ((p: unknown) => M | undefined) | undefined>
              | undefined
          )?.[event];
          return handler?.(params) ?? Component.noop;
        }),
      ),
    );
};
