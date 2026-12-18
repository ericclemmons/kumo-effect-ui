// Port of kumo-docs-astro/src/components/demos/Chart/ColorDemo.tsx.
import {
  ChartPalette,
  LayerCard,
  Table,
  type KumoChartOption,
} from "@kumo-effect/kumo";
import * as echarts from "echarts/core";
import {
  BarChart as EchartsBarChart,
  HeatmapChart as EchartsHeatmapChart,
  LineChart as EchartsLineChart,
  PieChart as EchartsPieChart,
} from "echarts/charts";
import {
  AxisPointerComponent as EchartsAxisPointerComponent,
  BrushComponent as EchartsBrushComponent,
  GridComponent as EchartsGridComponent,
  TooltipComponent as EchartsTooltipComponent,
  VisualMapComponent as EchartsVisualMapComponent,
  AriaComponent as EchartsAriaComponent,
} from "echarts/components";
import {
  LabelLayout as EchartsLabelLayout,
  UniversalTransition as EchartsUniversalTransition,
} from "echarts/features";
import { CanvasRenderer as EchartsCanvasRenderer } from "echarts/renderers";
import type { Html } from "effect/ui/html";
import { ChartSlot, islandDemo, perMode } from "./island.ts";

// The modules this demo's React original registers. Registered when a
// chart renders, not at import, so a page registers only its own demos'
// modules, as Astro bundles them per page.
const registered = () => {
  echarts.use([
    EchartsBarChart,
    EchartsHeatmapChart,
    EchartsLineChart,
    EchartsPieChart,
    EchartsAxisPointerComponent,
    EchartsBrushComponent,
    EchartsGridComponent,
    EchartsTooltipComponent,
    EchartsVisualMapComponent,
    EchartsAriaComponent,
    EchartsLabelLayout,
    EchartsUniversalTransition,
    EchartsCanvasRenderer,
  ]);
  return echarts;
};

// ─── Chart example data ─────────────────

// 6-series line — requests by region over 7 days at 6-hour granularity
const SIX_SERIES = ["US", "EU", "APAC", "LATAM", "MEA", "Other"];
const REGION_BASELINES = [4820, 3610, 2190, 1120, 640, 870]; // req/s order of magnitude
const LINE_TIMESTAMPS = (() => {
  const end = Date.now();
  const step = 6 * 60 * 60 * 1000; // 6-hour buckets
  return Array.from({ length: 28 }, (_, i) => end - (27 - i) * step);
})();

// ─── Donut — traffic share by country ────────────────────────────────────────
const COUNTRY_SLICES = [
  { name: "United States", value: 2000 },
  { name: "United Kingdom", value: 1500 },
  { name: "Germany", value: 1000 },
  { name: "France", value: 500 },
  { name: "Japan", value: 300 },
  { name: "Canada", value: 250 },
];

// ─── Stacked bar — cache status breakdown ────────────────────────────────────

const BAR_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// Daily cache status counts — Hit dominates (healthy cache), Miss/Expired are minority
const CACHE_DATA: Record<string, number[]> = {
  Hit: [18200, 19400, 21000, 20500, 22100, 16800, 15200],
  Miss: [4200, 4800, 5100, 4900, 5300, 3900, 3600],
  Revalidated: [2800, 3100, 3300, 3200, 3500, 2600, 2400],
  Expired: [1100, 1200, 1300, 1250, 1400, 1050, 950],
  Unknown: [900, 1000, 1100, 1050, 1150, 850, 780],
};

const HEATMAP_HOURS = ["00:00", "06:00", "12:00", "18:00"];
const HEATMAP_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HEATMAP_VALUES = [
  [4, 12, 24, 36],
  [6, 14, 26, 38],
  [8, 16, 28, 40],
  [10, 18, 30, 42],
  [12, 20, 32, 44],
  [14, 22, 34, 46],
  [16, 24, 36, 48],
];

const LINE_STYLE_BY_SERIES: Record<string, "solid" | "dashed" | "dotted"> = {
  US: "dashed",
  EU: "solid",
  APAC: "dashed",
  LATAM: "solid",
  MEA: "dotted",
  Other: "solid",
};

type SemanticColorName =
  | "Attention"
  | "Warning"
  | "Success"
  | "Neutral"
  | "Disabled"
  | "Skeleton";

const semanticColorNames: SemanticColorName[] = [
  "Attention",
  "Warning",
  "Success",
  "Neutral",
  "Disabled",
  "Skeleton",
];

const categoricalColorIndices = Array.from({ length: 6 }, (_, i) => i);

const DEUTERANOPIA_MATRIX = [
  [0.367, 0.861, -0.228],
  [0.28, 0.673, 0.047],
  [-0.012, 0.043, 0.969],
] as const;

function clampChannel(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  const chunk =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : normalized;

  const r = Number.parseInt(chunk.slice(0, 2), 16);
  const g = Number.parseInt(chunk.slice(2, 4), 16);
  const b = Number.parseInt(chunk.slice(4, 6), 16);
  return [r, g, b];
}

function rgbToHex([r, g, b]: [number, number, number]) {
  return `#${[r, g, b]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

function srgbToLinear(channel: number) {
  const normalized = channel / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(channel: number) {
  const clamped = Math.max(0, Math.min(1, channel));
  const encoded =
    clamped <= 0.0031308
      ? clamped * 12.92
      : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return encoded * 255;
}

function simulateCvdHex(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  const [m0, m1, m2] = DEUTERANOPIA_MATRIX;
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const simulated: [number, number, number] = [
    linearToSrgb(m0[0] * lr + m0[1] * lg + m0[2] * lb),
    linearToSrgb(m1[0] * lr + m1[1] * lg + m1[2] * lb),
    linearToSrgb(m2[0] * lr + m2[1] * lg + m2[2] * lb),
  ];

  return rgbToHex(simulated);
}

const COLOR_SYSTEM_ROWS = [
  {
    system: "Semantic",
    when: "Data has inherent polarity — good/bad, pass/fail, blocked/allowed",
    task: "Evaluate",
    examples: "WAF actions, Web Vitals, error rates, TLS versions",
  },
  {
    system: "Categorical",
    when: "Nominal categories with no inherent order or polarity",
    task: "Identify",
    examples: "Countries, URLs, ASNs, worker versions, service names",
  },
  {
    system: "Sequential",
    when: "Single metric varying in magnitude — more = darker",
    task: "Read magnitude",
    examples: "Choropleth maps, heatmaps, bot score histograms",
  },
];

/** A one-row `Table` of cells, as each swatch table renders. */
const rowTable = <M>(h: Html.H<M>, cells: Array<any>) =>
  Table(h, {
    layout: "fixed",
    className: "!p-0 !m-0",
    children: Table.Body(h, { children: Table.Row(h, { children: cells }) }),
  });

const swatch = <M>(h: Html.H<M>, color: string) =>
  h.div
    .class("flex items-center gap-2")
    .children(
      h.div
        .class("size-5 rounded")
        .style({ backgroundColor: color } as Html.Style),
      h.span.class("font-mono text-xs").children(color),
    );

/** The label row above, the swatch row below. */
const swatchCard = <M>(
  h: Html.H<M>,
  labels: Array<string>,
  colors: Array<string>,
  width: string,
  swatchCellClass = width,
) =>
  LayerCard(h, {
    children: [
      LayerCard.Secondary(h, {
        className: "!p-0 !m-0",
        children: rowTable(
          h,
          labels.map((label) =>
            Table.Cell(h, {
              className: `whitespace-nowrap ${width}`,
              children: label,
            }),
          ),
        ),
      }),
      LayerCard.Primary(h, {
        className: "!p-0 !m-0",
        children: rowTable(
          h,
          colors.map((color) =>
            Table.Cell(h, {
              className: swatchCellClass,
              children: swatch(h, color),
            }),
          ),
        ),
      }),
    ],
  });

/**
 * Semantic colour tokens table — Attention, Warning, Success, Neutral,
 * Disabled, Skeleton. Shows values for the active theme only.
 */
export const SemanticColorsDemo = islandDemo(
  "SemanticColorsDemo",
  (h, { isDarkMode }) =>
    swatchCard(
      h,
      semanticColorNames,
      semanticColorNames.map((name) => ChartPalette.semantic(name, isDarkMode)),
      "w-1/6",
    ),
);

/**
 * Categorical colour palette table — 6 slots indexed 0–5.
 * Shows values for the active theme only.
 */
export const CategoricalColorsDemo = islandDemo(
  "CategoricalColorsDemo",
  (h, { isDarkMode }) =>
    swatchCard(
      h,
      categoricalColorIndices.map(String),
      categoricalColorIndices.map((i) =>
        String(ChartPalette.categorical(i, isDarkMode)),
      ),
      "w-1/6",
    ),
);

/**
 * Deuteranopia simulation for categorical palette readability.
 */
export const CategoricalCvdDemo = islandDemo(
  "CategoricalCvdDemo",
  (h, { isDarkMode }) =>
    swatchCard(
      h,
      categoricalColorIndices.map(String),
      categoricalColorIndices.map((i) =>
        simulateCvdHex(String(ChartPalette.categorical(i, isDarkMode))),
      ),
      "w-1/6",
      "text-center w-1/6",
    ),
);

/**
 * Sequential colour scale table — 5 steps derived from the first categorical
 * colour (index 0). Uses light-mode ordering in light theme and inverted
 * ordering in dark theme (step 1 = darkest).
 */
export const SequentialColorsDemo = islandDemo(
  "SequentialColorsDemo",
  (h, { isDarkMode }) => {
    const scale = ChartPalette.sequential("blues", isDarkMode);
    return swatchCard(
      h,
      scale.map((_, i) => `Step ${i + 1}`),
      scale,
      "w-1/5",
    );
  },
);

const heatmapMax = Math.max(...HEATMAP_VALUES.flat());
const heatmapData = HEATMAP_DAYS.flatMap((_day, dayIndex) =>
  HEATMAP_HOURS.map(
    (_hour, hourIndex) =>
      [hourIndex, dayIndex, HEATMAP_VALUES[dayIndex]![hourIndex]!] as [
        number,
        number,
        number,
      ],
  ),
);

const heatmapOptions = perMode((isDarkMode): KumoChartOption => {
  const scale = ChartPalette.sequential("blues", isDarkMode);
  const stepSize = Math.max(1, Math.ceil((heatmapMax + 1) / scale.length));
  const visualPieces = scale.map((color, i) => {
    const min = i * stepSize;
    const max = i === scale.length - 1 ? heatmapMax : (i + 1) * stepSize - 1;
    return { min, max, color, label: `${min}–${max}` };
  });
  return {
    backgroundColor: "transparent",
    grid: { left: 72, right: 24, top: 20, bottom: 70 },
    tooltip: {
      appendToBody: true,
      confine: false,
      position: "top",
      dangerousHtmlFormatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        const point = p?.data as [number, number, number] | undefined;
        if (!point) return "";
        const [hourIndex, dayIndex, value] = point;
        const day = HEATMAP_DAYS[dayIndex] ?? "";
        const hour = HEATMAP_HOURS[hourIndex] ?? "";
        return `${day} ${hour}<br/>Request density: ${value}`;
      },
    },
    xAxis: {
      type: "category",
      data: HEATMAP_HOURS,
      splitArea: { show: true },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: "category",
      data: HEATMAP_DAYS,
      splitArea: { show: true },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    visualMap: {
      type: "piecewise",
      show: true,
      dimension: 2,
      orient: "horizontal",
      left: "center",
      bottom: 16,
      itemWidth: 16,
      itemHeight: 10,
      textStyle: { fontSize: 11 },
      pieces: visualPieces,
    },
    series: [
      {
        type: "heatmap",
        data: heatmapData,
        label: { show: false },
        itemStyle: {
          borderColor: isDarkMode ? "#1F2937" : "#bcd8fa",
          borderWidth: 0.5,
        },
      },
    ],
  };
});

const chartCard = <M>(h: Html.H<M>, title: string, chart: any) =>
  LayerCard(h, {
    children: [
      LayerCard.Secondary(h, { children: title }),
      LayerCard.Primary(h, { className: "!overflow-visible", children: chart }),
    ],
  });

/**
 * Heatmap example showing how sequential colours encode magnitude.
 */
export const SequentialHeatmapDemo = islandDemo(
  "SequentialHeatmapDemo",
  (h, { hydrated, isDarkMode }) =>
    chartCard(
      h,
      "Heatmap — request density by day and hour (sequential scale)",
      ChartSlot(h, hydrated, {
        echarts: registered(),
        options: heatmapOptions(isDarkMode),
        height: 300,
        isDarkMode,
      }),
    ),
);

const lineOptions = perMode((isDarkMode): KumoChartOption => {
  const seriesData = SIX_SERIES.map((name, i) => ({
    name,
    data: LINE_TIMESTAMPS.map(
      (ts, j) =>
        [
          ts,
          Math.max(
            0,
            Math.round(
              REGION_BASELINES[i]! * (0.8 + 0.4 * Math.sin(j * 0.4 + i)) +
                (Math.random() - 0.5) * REGION_BASELINES[i]! * 0.15,
            ),
          ),
        ] as [number, number],
    ),
    color: String(ChartPalette.categorical(i, isDarkMode)),
  }));
  return {
    backgroundColor: "transparent",
    legend: {
      top: 4,
      left: 0,
      itemWidth: 10,
      itemHeight: 10,
      icon: "circle",
      textStyle: { fontSize: 11 },
    },
    grid: { left: 56, right: 16, top: 40, bottom: 40 },
    tooltip: {
      trigger: "axis",
      appendToBody: true,
      confine: false,
    },
    xAxis: {
      type: "time",
      name: "Time (UTC)",
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      name: "Requests",
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { type: "dashed", opacity: 0.5 } },
    },
    series: seriesData.map((s) => ({
      name: s.name,
      type: "line",
      data: s.data,
      color: s.color,
      showSymbol: false,
      lineStyle: {
        width: 2,
        type: LINE_STYLE_BY_SERIES[s.name] ?? "solid",
      },
    })),
  };
});

/**
 * 6-series line chart using the full categorical palette.
 */
export const CategoricalLineChartDemo = islandDemo(
  "CategoricalLineChartDemo",
  (h, { hydrated, isDarkMode }) =>
    chartCard(
      h,
      "Line chart — requests by region",
      ChartSlot(h, hydrated, {
        echarts: registered(),
        // Random series: draw them once hydrated, in the page's mode, as React does.
        options: hydrated ? lineOptions(isDarkMode) : {},
        height: 260,
        isDarkMode,
      }),
    ),
);

const cacheSeries = (
  name: string,
  color: SemanticColorName,
  isDarkMode: boolean,
) => ({
  name,
  data: CACHE_DATA[name]!,
  color: String(ChartPalette.semantic(color, isDarkMode)),
  type: "bar" as const,
  stack: "total" as const,
  barWidth: 28,
});

const barOptions = perMode((isDarkMode): KumoChartOption => ({
  // Cache status has inherent polarity — semantic tokens, not categorical palette
  backgroundColor: "transparent",
  grid: { left: 56, right: 16, top: 40, bottom: 40 },
  legend: {
    top: 4,
    left: 0,
    itemWidth: 10,
    itemHeight: 10,
    icon: "circle",
    textStyle: { fontSize: 11 },
  },
  tooltip: {
    trigger: "axis",
    appendToBody: true,
    confine: false,
  },
  xAxis: {
    type: "category",
    data: BAR_LABELS,
    axisLine: { show: false },
    axisTick: { show: false },
  },
  yAxis: {
    type: "value",
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { type: "dashed", opacity: 0.5 } },
  },
  series: [
    cacheSeries("Hit", "Success", isDarkMode),
    cacheSeries("Miss", "Attention", isDarkMode),
    cacheSeries("Revalidated", "Neutral", isDarkMode),
    cacheSeries("Expired", "Warning", isDarkMode),
    cacheSeries("Unknown", "Disabled", isDarkMode),
  ],
}));

/**
 * Stacked bar chart using semantic tokens — cache status has inherent polarity
 * (Hit=success, Miss=danger, Revalidated=neutral, Expired=warning, Unknown=disabled).
 */
export const CategoricalBarChartDemo = islandDemo(
  "CategoricalBarChartDemo",
  (h, { hydrated, isDarkMode }) =>
    chartCard(
      h,
      "Bar chart — cache status by day (semantic tokens)",
      ChartSlot(h, hydrated, {
        echarts: registered(),
        options: barOptions(isDarkMode),
        height: 260,
        isDarkMode,
      }),
    ),
);

const donutOptions = perMode((isDarkMode): KumoChartOption => ({
  color: COUNTRY_SLICES.map((_, i) =>
    String(ChartPalette.categorical(i, isDarkMode)),
  ),
  backgroundColor: "transparent",
  tooltip: {
    trigger: "item",
    dangerousHtmlFormatter: "{b}: {c} req ({d}%)",
    appendToBody: true,
    confine: false,
  },
  series: [
    {
      type: "pie",
      radius: ["42%", "70%"],
      data: COUNTRY_SLICES,
      label: { show: true, formatter: "{b}" },
    },
  ],
}));

/**
 * Donut chart using the categorical palette — shows how colours read at segment scale.
 */
export const CategoricalDonutChartDemo = islandDemo(
  "CategoricalDonutChartDemo",
  (h, { hydrated, isDarkMode }) =>
    chartCard(
      h,
      "Donut chart — traffic by country",
      ChartSlot(h, hydrated, {
        echarts: registered(),
        options: donutOptions(isDarkMode),
        height: 300,
        isDarkMode,
      }),
    ),
);

const colgroup = <M>(h: Html.H<M>) =>
  h.colgroup.children(
    h.col.class("w-[14%]"),
    h.col.class("w-[38%]"),
    h.col.class("w-[16%]"),
    h.col.class("w-[32%]"),
  );

/**
 * Quick reference table explaining when to use each colour system.
 */
export const ChartColorSystemsDemo = islandDemo("ChartColorSystemsDemo", (h) =>
  LayerCard(h, {
    children: [
      LayerCard.Secondary(h, { className: "!m-0 !p-0" }),
      Table(h, {
        className:
          "!m-0 !p-0 [&_tbody]:text-sm [&_tbody]:font-medium [&_tbody]:text-kumo-default",
        children: [
          colgroup(h),
          Table.Body(h, {
            children: Table.Row(h, {
              children: ["System", "When to use", "User task", "Examples"].map(
                (label) => Table.Cell(h, { children: label }),
              ),
            }),
          }),
        ],
      }),
      LayerCard.Primary(h, {
        className: "!p-0 !m-0",
        children: Table(h, {
          layout: "fixed",
          className:
            "!p-0 !m-0 w-full [&_td]:align-top [&_td]:text-kumo-default",
          children: [
            colgroup(h),
            Table.Body(h, {
              children: COLOR_SYSTEM_ROWS.map(
                ({ system, when, task, examples }) =>
                  Table.Row(h, {
                    children: [system, when, task, examples].map((text) =>
                      Table.Cell(h, { children: text }),
                    ),
                  }),
              ),
            }),
          ],
        }),
      }),
    ],
  }),
);

/**
 * Both semantic and categorical colour tables combined — used on the Charts
 * overview page at the Coloring section.
 */
export const ColorDemo = <M>(h: Html.H<M>) => [
  SemanticColorsDemo(h, "semantic-colors"),
  CategoricalColorsDemo(h, "categorical-colors"),
];
