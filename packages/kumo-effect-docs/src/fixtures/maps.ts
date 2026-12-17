import type { Fixture } from "@kumo-effect/kumo/fixtures";

const echarts = { module: "echarts" };

const polygon = (
  name: string,
  ring: ReadonlyArray<readonly [number, number]>,
) => ({
  type: "Feature",
  properties: { name, iso: name.slice(0, 2).toUpperCase() },
  geometry: { type: "Polygon", coordinates: [[...ring, ring[0]]] },
});

const geoJson = {
  type: "FeatureCollection",
  features: [
    polygon("Westland", [
      [-130, 55],
      [-60, 55],
      [-70, 10],
      [-110, 15],
    ]),
    polygon("Southland", [
      [-80, 5],
      [-35, -5],
      [-55, -50],
      [-75, -40],
    ]),
    polygon("Eastland", [
      [-10, 60],
      [140, 65],
      [120, 0],
      [20, -35],
      [-15, 10],
    ]),
  ],
};

const colos = [
  { iata: "SFO", lon: -122.4, lat: 37.6, requests: 9200 },
  { iata: "GRU", lon: -46.5, lat: -23.4, requests: 4100 },
  { iata: "LHR", lon: -0.5, lat: 51.5, requests: 7800 },
  { iata: "SIN", lon: 103.9, lat: 1.4, requests: 2600 },
  { iata: "JNB", lon: 28.2, lat: -26.1, requests: 600 },
];

const countries = [
  { country: "Westland", code: "WE", requests: 1200 },
  { country: "Eastland", code: "EA", requests: 300 },
];

const bubble = {
  echarts,
  geoJson,
  data: colos,
  lng: "lon",
  lat: "lat",
  value: "requests",
};
const choropleth = {
  echarts,
  geoJson,
  data: countries,
  name: "country",
  value: "requests",
};

export const mapFixtures: ReadonlyArray<Fixture> = [
  {
    id: "bubble-map/default",
    component: "BubbleMap",
    props: { ...bubble, name: "iata" },
  },
  {
    id: "bubble-map/styles",
    component: "BubbleMap",
    props: {
      ...bubble,
      minRadius: 4,
      maxRadius: 40,
      bubbleColor: "#f6821f",
      bubbleBorderColor: "#ffffff",
      bubbleBorderWidth: 2,
      showTooltip: false,
    },
  },
  {
    id: "bubble-map/view",
    component: "BubbleMap",
    props: {
      ...bubble,
      mapName: "kumo fixture map",
      center: [-40, 20],
      zoom: 2,
      roam: true,
    },
  },
  {
    id: "bubble-map/no-projection",
    component: "BubbleMap",
    props: { ...bubble, projection: null },
  },
  {
    id: "bubble-map/aspect-ratio",
    component: "BubbleMap",
    props: { ...bubble, aspectRatio: "16 / 9" },
  },
  {
    id: "bubble-map/height",
    component: "BubbleMap",
    props: { ...bubble, height: 240, className: "rounded-lg" },
  },
  {
    id: "bubble-map/dark",
    component: "BubbleMap",
    props: { ...bubble, isDarkMode: true },
    themes: ["dark"],
  },
  {
    id: "choropleth-map/default",
    component: "ChoroplethMap",
    props: choropleth,
  },
  {
    id: "choropleth-map/legend",
    component: "ChoroplethMap",
    props: {
      ...choropleth,
      name: "code",
      nameProperty: "iso",
      colorRange: ["#fde68a", "#f97316", "#7c2d12"],
      min: 0,
      max: 2000,
      noDataColor: "#e5e7eb",
      showLegend: true,
    },
  },
  {
    id: "choropleth-map/view",
    component: "ChoroplethMap",
    props: {
      ...choropleth,
      center: [20, 20],
      zoom: 1.5,
      roam: true,
      showTooltip: false,
    },
  },
  {
    id: "choropleth-map/no-projection",
    component: "ChoroplethMap",
    props: { ...choropleth, projection: null },
  },
  {
    id: "choropleth-map/aspect-ratio",
    component: "ChoroplethMap",
    props: { ...choropleth, aspectRatio: 2 },
  },
  {
    id: "choropleth-map/height",
    component: "ChoroplethMap",
    props: { ...choropleth, height: 240 },
  },
  {
    id: "choropleth-map/dark",
    component: "ChoroplethMap",
    props: { ...choropleth, isDarkMode: true, showLegend: true },
    themes: ["dark"],
  },
];
