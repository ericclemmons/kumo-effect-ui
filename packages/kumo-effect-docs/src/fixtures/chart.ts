import type { Fixture } from "@kumo-effect/kumo/fixtures";

const echarts = { module: "echarts" };

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const bar = {
  animation: false,
  xAxis: { type: "category", data: days },
  yAxis: { type: "value" },
  series: [{ type: "bar", data: [120, 200, 150, 80, 70, 110, 130] }],
};
const lines = {
  animation: false,
  legend: {},
  xAxis: { type: "category", data: days },
  yAxis: { type: "value" },
  series: [
    {
      name: "Requests",
      type: "line",
      data: [820, 932, 901, 934, 1290, 1330, 1320],
    },
    { name: "Errors", type: "line", data: [20, 32, 41, 34, 90, 30, 20] },
  ],
};

export const chartFixtures: ReadonlyArray<Fixture> = [
  { id: "chart/bar", component: "Chart", props: { echarts, options: bar } },
  { id: "chart/line", component: "Chart", props: { echarts, options: lines } },
  {
    id: "chart/dark",
    component: "Chart",
    props: { echarts, options: lines, isDarkMode: true },
    themes: ["dark"],
  },
  {
    id: "chart/height",
    component: "Chart",
    props: { echarts, options: bar, height: 200, className: "rounded-lg" },
  },
  {
    id: "chart/aspect-ratio",
    component: "Chart",
    props: { echarts, options: bar, aspectRatio: "16 / 9" },
  },
  {
    id: "chart/aria",
    component: "Chart",
    props: { echarts, options: { ...bar, aria: { enabled: true } } },
  },
];
