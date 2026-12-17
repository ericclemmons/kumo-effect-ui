import type { Fixture } from "@kumo-effect/kumo/fixtures";

const echarts = { module: "echarts" };

const nodes = [
  { name: "Visitors" },
  { name: "Search" },
  { name: "Direct" },
  { name: "Signup" },
  { name: "Bounce" },
];
const links = [
  { source: 0, target: 1, value: 60 },
  { source: 0, target: 2, value: 40 },
  { source: 1, target: 3, value: 35 },
  { source: 1, target: 4, value: 25 },
  { source: 2, target: 3, value: 15 },
  { source: 2, target: 4, value: 25 },
];
const valuedNodes = [
  { name: "Requests", value: 122600 },
  { name: "Cached", value: 80400 },
  { name: "Origin", value: 42200 },
  { name: "Workers", value: 30100 },
  { name: "Static", value: 12100 },
];
const valuedLinks = [
  { source: 0, target: 1, value: 80400 },
  { source: 0, target: 2, value: 42200 },
  { source: 2, target: 3, value: 30100 },
  { source: 2, target: 4, value: 12100 },
];

export const sankeyChartFixtures: ReadonlyArray<Fixture> = [
  {
    id: "sankey-chart/default",
    component: "SankeyChart",
    props: { echarts, nodes, links },
  },
  {
    id: "sankey-chart/node-values",
    component: "SankeyChart",
    props: { echarts, nodes: valuedNodes, links: valuedLinks },
  },
  {
    id: "sankey-chart/inline-labels",
    component: "SankeyChart",
    props: {
      echarts,
      nodes: valuedNodes,
      links: valuedLinks,
      nodeLabelLayout: "inline",
    },
  },
  {
    id: "sankey-chart/hide-values",
    component: "SankeyChart",
    props: {
      echarts,
      nodes: valuedNodes,
      links: valuedLinks,
      showNodeValues: false,
    },
  },
  {
    id: "sankey-chart/custom-colors",
    component: "SankeyChart",
    props: {
      echarts,
      nodes: [
        { name: "Visitors", color: "#f6821f" },
        { name: "Search", color: "#0051c3" },
        { name: "Direct" },
        { name: "Signup", color: "rgb(22, 163, 74)" },
        { name: "Bounce" },
      ],
      links,
      defaultNodeColor: "#9ca3af",
    },
  },
  {
    id: "sankey-chart/layout",
    component: "SankeyChart",
    props: {
      echarts,
      nodes,
      links,
      height: 300,
      nodeWidth: 20,
      nodePadding: 24,
      left: 40,
      right: "10%",
      className: "rounded-lg",
    },
  },
  {
    id: "sankey-chart/gray-links",
    component: "SankeyChart",
    props: { echarts, nodes, links, linkColor: "gray", showTooltip: false },
  },
  {
    id: "sankey-chart/link-opacity",
    component: "SankeyChart",
    props: { echarts, nodes, links, linkOpacity: 0.2 },
  },
  {
    id: "sankey-chart/dark",
    component: "SankeyChart",
    props: {
      echarts,
      nodes: valuedNodes,
      links: valuedLinks,
      isDarkMode: true,
    },
    themes: ["dark"],
  },
];
