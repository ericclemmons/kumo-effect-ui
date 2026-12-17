import type { Fixture } from "@kumo-effect/kumo/fixtures";

const markers = [
  {
    name: "SFO",
    description: "San Francisco",
    latitude: 37.77,
    longitude: -122.42,
  },
  { name: "ORD", description: "Chicago", latitude: 41.88, longitude: -87.63 },
  { name: "EWR", description: "New York", latitude: 40.71, longitude: -74.01 },
  {
    name: "GRU",
    description: "São Paulo",
    latitude: -23.55,
    longitude: -46.63,
  },
  { name: "LHR", description: "London", latitude: 51.51, longitude: -0.13 },
  { name: "FRA", description: "Frankfurt", latitude: 50.11, longitude: 8.68 },
  { name: "LOS", description: "Lagos", latitude: 6.52, longitude: 3.38 },
  { name: "DXB", description: "Dubai", latitude: 25.2, longitude: 55.27 },
  { name: "NRT", description: "Tokyo", latitude: 35.68, longitude: 139.69 },
  { name: "SYD", description: "Sydney", latitude: -33.87, longitude: 151.21 },
];

// A fixed width: the fixture root is an inline-block, so `w-full` alone has nothing to fill.
const base = { className: "w-96" };

export const globeMapFixtures: ReadonlyArray<Fixture> = [
  { id: "globe-map/default", component: "GlobeMap", props: base },
  {
    id: "globe-map/markers",
    component: "GlobeMap",
    props: { ...base, markers },
  },
  {
    id: "globe-map/marker-overrides",
    component: "GlobeMap",
    props: {
      ...base,
      markers: [
        {
          name: "Paris",
          latitude: 48.86,
          longitude: 2.35,
          color: "var(--color-kumo-danger)",
          radius: 12,
        },
        { name: "Madrid", latitude: 40.42, longitude: -3.7 },
        { name: "Cairo", latitude: 30.04, longitude: 31.24, radius: 4 },
      ],
      markerColor: "var(--color-kumo-brand)",
      markerRadius: 9,
    },
  },
  {
    id: "globe-map/rotation",
    component: "GlobeMap",
    props: { ...base, markers, defaultRotation: [-120, -30, 0] },
  },
  {
    id: "globe-map/graticule",
    component: "GlobeMap",
    props: {
      ...base,
      markers,
      showGraticule: true,
      defaultRotation: [80, 10, 15],
    },
  },
  {
    id: "globe-map/colors",
    component: "GlobeMap",
    props: {
      ...base,
      markers,
      landColor: "var(--text-color-kumo-inactive)",
      landHatchSpacing: 6,
      oceanColor: "transparent",
      showGraticule: true,
      markerColor: "var(--color-kumo-brand)",
      markerRadius: 8,
    },
  },
  {
    id: "globe-map/hatch-spacing",
    component: "GlobeMap",
    props: { ...base, landHatchSpacing: 20 },
  },
  {
    id: "globe-map/height",
    component: "GlobeMap",
    props: { ...base, markers, height: 240 },
  },
  {
    id: "globe-map/not-draggable",
    component: "GlobeMap",
    props: {
      ...base,
      markers,
      draggable: false,
      "aria-label": "Office locations",
    },
  },
  {
    id: "globe-map/dark",
    component: "GlobeMap",
    props: { ...base, markers, isDarkMode: true, showGraticule: true },
    themes: ["dark"],
  },
];
