import type { Fixture } from "@kumo-effect/kumo/fixtures";

const echarts = { module: "echarts" };

// 2026-01-01T00:00:00Z, one point every 5 minutes. Values come from a fixed
// wave, so the fixture is the same on every run.
const start = Date.UTC(2026, 0, 1);
const step = 5 * 60 * 1000;
const wave = (offset: number, scale: number) =>
  Array.from({ length: 48 }, (_, i) => [
    start + i * step,
    Math.round(
      scale *
        (2 + Math.sin(i / 4 + offset) + 0.5 * Math.sin(i / 1.7 + offset * 2)),
    ),
  ]);

const data = [
  { name: "Requests", data: wave(0, 100), color: "#4290F0" },
  { name: "Cached", data: wave(1.3, 60), color: "#F5B647" },
];

const base = { echarts, data };

export const timeseriesChartFixtures: ReadonlyArray<Fixture> = [
  { id: "timeseries-chart/line", component: "TimeseriesChart", props: base },
  {
    id: "timeseries-chart/bar",
    component: "TimeseriesChart",
    props: { ...base, type: "bar" },
  },
  {
    id: "timeseries-chart/gradient",
    component: "TimeseriesChart",
    props: { ...base, gradient: true },
  },
  {
    id: "timeseries-chart/axis-names",
    component: "TimeseriesChart",
    props: {
      ...base,
      xAxisName: "Time",
      yAxisName: "Requests",
      xAxisTickCount: 8,
      yAxisTickCount: 4,
    },
  },
  {
    id: "timeseries-chart/incomplete",
    component: "TimeseriesChart",
    props: {
      ...base,
      incomplete: { before: start + 6 * step, after: start + 40 * step },
    },
  },
  {
    id: "timeseries-chart/markers",
    component: "TimeseriesChart",
    props: {
      ...base,
      markers: [
        { timestamp: start + 10 * step, label: "Deploy" },
        {
          timestamp: start + 30 * step,
          label: "Rollback",
          color: "#FC574A",
          lineStyle: "solid",
        },
        { timestamp: start + 31 * step, label: "Fix" },
      ],
    },
  },
  {
    id: "timeseries-chart/thresholds",
    component: "TimeseriesChart",
    props: {
      ...base,
      thresholds: [
        { value: 400, label: "Limit", color: "#FC574A" },
        { value: 50, color: "#00A63E" },
      ],
    },
  },
  {
    id: "timeseries-chart/height",
    component: "TimeseriesChart",
    props: { ...base, height: 200, yAxisMinInterval: 1 },
  },
  {
    id: "timeseries-chart/dark",
    component: "TimeseriesChart",
    props: { ...base, isDarkMode: true, gradient: true },
    themes: ["dark"],
  },
  {
    id: "timeseries-chart/loading/line",
    component: "TimeseriesChart",
    props: { ...base, loading: true },
  },
  {
    id: "timeseries-chart/loading/bar",
    component: "TimeseriesChart",
    props: { ...base, type: "bar", loading: true, height: 240 },
  },
  {
    id: "timeseries-chart/loading/dark",
    component: "TimeseriesChart",
    props: { ...base, loading: true, isDarkMode: true },
    themes: ["dark"],
  },
  {
    id: "timeseries-chart/aria-description",
    component: "TimeseriesChart",
    props: {
      ...base,
      ariaDescription: "Requests and cached requests over four hours",
      enableLegendSelection: true,
    },
  },
];
