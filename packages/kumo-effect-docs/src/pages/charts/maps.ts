// Port of kumo-docs-astro/src/pages/charts/maps.astro.
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  BubbleMapBasicDemo,
  BubbleMapCloudflareLocationsDemo,
} from "../../demos/Chart/BubbleMapDemo.ts";
import { ChoroplethMapBasicDemo } from "../../demos/Chart/ChoroplethMapDemo.ts";
import { GlobeMapAvailabilityZonesDemo } from "../../demos/Chart/GlobeMapDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "maps",
  title: "Maps",
  description:
    "Map chart components for visualizing geographic data with GeoJSON.",
  sourceFile: "components/chart",
  astro: true,
  content: (d) => {
    const { h } = d;
    // `<p class="mb-4 text-kumo-subtle">` with `<code class="text-kumo-default">`.
    const lead = (text: string) =>
      h.p.class("mb-4 text-kumo-subtle").children(
        ...text
          .split(/(`[^`]+`)/)
          .filter((part) => part !== "")
          .map((part) =>
            part.startsWith("`")
              ? h.code.class("text-kumo-default").children(part.slice(1, -1))
              : part,
          ),
      );
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectCode(
            highlight(
              "ts",
              `const cloudflareLocations = [
  { city: "San Francisco", iata: "SFO", lat: 37.77, lon: -122.42 },
  { city: "London", iata: "LHR", lat: 51.51, lon: -0.13 },
  { city: "Singapore", iata: "SIN", lat: 1.35, lon: 103.82 },
  // ...more locations
];

BubbleMap(h, {
  echarts,
  geoJson,
  data: cloudflareLocations,
  lng: "lon",
  lat: "lat",
  name: "city",
  value: () => 1,
  bubbleColor: "#F6821F",
  minRadius: 8,
  maxRadius: 8,
  tooltipFormatter: (row) =>
    "<strong>" + row.city + "</strong> " + row.iata,
});`,
            ),
          ),
          children: [BubbleMapCloudflareLocationsDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        lead(
          "`BubbleMap` and `ChoroplethMap` require `echarts` as a peer dependency. `GlobeMap` renders a built-in Natural Earth land mask directly to SVG and does not use WebGL or require ECharts. Planar map consumers provide GeoJSON; map components do not fetch map data or use map tiles.",
        ),
        CodeBlock(h, { code: highlight("bash", `npm install echarts`) }),
        d.h3("Barrel", "mb-2 mt-6 text-lg"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `import { BubbleMap, ChoroplethMap, GlobeMap } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
        d.h3("Granular", "mb-2 mt-4 text-lg"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { BubbleMap, ChoroplethMap, GlobeMap } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `import { BubbleMap, ChoroplethMap, type MapGeoJson } from "@kumo-effect/kumo";
import * as echarts from "echarts/core";
import { MapChart, ScatterChart } from "echarts/charts";
import { TooltipComponent, VisualMapComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { Html } from "effect/ui/html";

echarts.use([
  MapChart,
  ScatterChart,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
]);

// Load GeoJSON in your app and pass it to map components.
const geoJson = world as MapGeoJson;

const colos = [
  { iata: "SFO", city: "San Francisco", lat: 37.77, lon: -122.42, requests: 1200 },
  { iata: "LHR", city: "London", lat: 51.5, lon: -0.12, requests: 1500 },
];

const countries = [
  { country: "United States of America", requests: 4200 },
  { country: "Germany", requests: 3100 },
];

export const Example = <M>(h: Html.H<M>) =>
  h.div.children(
    BubbleMap(h, {
      echarts,
      geoJson,
      data: colos,
      lng: "lon",
      lat: "lat",
      name: "city",
      value: "requests",
    }),
    ChoroplethMap(h, {
      echarts,
      geoJson,
      data: countries,
      name: "country",
      value: "requests",
    }),
  );`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Examples", "mb-6"),
        h.div.class("space-y-8").children(
          h.div.children(
            d.h3("Bubble Map"),
            lead(
              "Plot raw rows by longitude and latitude. The `value` accessor controls proportional bubble size.",
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `BubbleMap(h, {
  echarts,
  geoJson,
  data: colos,
  lng: "lon",
  lat: "lat",
  name: "city",
  value: "requests",
  minRadius: 8,
});`,
                ),
              ),
              children: [BubbleMapBasicDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Choropleth Map"),
            lead(
              'Shade regions by value. Data rows are joined to GeoJSON features by `name` (matched against the feature\'s `nameProperty`, default `"name"`).',
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `ChoroplethMap(h, {
  echarts,
  geoJson,
  data: countries,
  name: "country",
  value: "requests",
});`,
                ),
              ),
              children: [ChoroplethMapBasicDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Cloudflare Availability Locations"),
            lead(
              "Plot geographic markers without WebGL. Hatched neutral land, a transparent ocean, horizon-faded markers, and dense geographic guides echo the globe styling on Cloudflare’s marketing homepage while keeping the blue locations prominent. These illustrative locations use major network metros and IATA identifiers; drag the globe or focus it and use the arrow keys to reveal points on the hidden hemisphere.",
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `GlobeMap(h, {
  markers: cloudflareAvailabilityLocations,
  landColor: "var(--text-color-kumo-inactive)",
  landHatchSpacing: 8,
  oceanColor: "transparent",
  showGraticule: true,
  markerColor: "var(--color-kumo-brand)",
  markerRadius: 8,
  autoRotate: true,
});`,
                ),
              ),
              children: [GlobeMapAvailabilityZonesDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Custom Tooltips"),
            lead(
              "Provide `tooltipFormatter` when the default name/value tooltip is not enough. The formatter returns HTML rendered by ECharts, so escape user-provided values.",
            ),
            CodeBlock(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `BubbleMap(h, {
  echarts,
  geoJson,
  data: colos,
  lng: "lon",
  lat: "lat",
  name: "city",
  value: "requests",
  tooltipFormatter: (row) =>
    "<strong>" + row.city + "</strong><br />" + row.requests.toLocaleString(),
});`,
                ),
              ),
            }),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        d.h3("BubbleMap", "mb-2 mt-4 text-lg"),
        PropsTable(h, {
          component: "BubbleMap",
          effect: effectProps("BubbleMap"),
        }),
        d.h3("ChoroplethMap", "mb-2 mt-6 text-lg"),
        PropsTable(h, {
          component: "ChoroplethMap",
          effect: effectProps("ChoroplethMap"),
        }),
        d.h3("GlobeMap", "mb-2 mt-6 text-lg"),
        PropsTable(h, {
          component: "GlobeMap",
          effect: effectProps("GlobeMap"),
        }),
      ]),
    ];
  },
});
