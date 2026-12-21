// Port of kumo-docs-astro/src/pages/charts/sankey.astro.
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  SankeyChartBasicDemo,
  SankeyChartDrillDownDemo,
  SankeyChartFullWidthDemo,
  SankeyChartInlineLabelDemo,
  SankeyChartInteractiveDemo,
  SankeyChartMultiLevelDemo,
  SankeyChartRichTooltipDemo,
} from "../../demos/Chart/SankeyChartDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "sankey",
  title: "Sankey Chart",
  description:
    "A Sankey diagram component for visualizing flow data between nodes using ECharts.",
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
              `SankeyChart(h, { echarts, nodes, links, height: 300 });`,
            ),
          ),
          children: [SankeyChartBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        lead("SankeyChart requires `echarts` as a peer dependency."),
        CodeBlock(h, { code: highlight("bash", `npm install echarts`) }),
        d.h3("Barrel", "mb-2 mt-6 text-lg"),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { SankeyChart } from "@kumo-effect/kumo";`),
          ),
        }),
        d.h3("Granular", "mb-2 mt-4 text-lg"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { SankeyChart } from "@kumo-effect/kumo";`,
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
              `import { SankeyChart, ChartPalette } from "@kumo-effect/kumo";
import * as echarts from "echarts/core";
import { SankeyChart as SankeyChartType } from "echarts/charts";
import { TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { Html } from "effect/ui/html";

// Register required ECharts modules
echarts.use([SankeyChartType, TooltipComponent, CanvasRenderer]);

const nodes = [
  { name: "Users", value: 103600, color: ChartPalette.categorical(0) },
  { name: "Devices", value: 50800, color: ChartPalette.categorical(1) },
  { name: "Apps", value: 122600, color: ChartPalette.categorical(2) },
  { name: "Tunnels", value: 31800, color: ChartPalette.categorical(3) },
];

const links = [
  { source: 0, target: 2, value: 80000 },
  { source: 0, target: 3, value: 23600 },
  { source: 1, target: 2, value: 42600 },
  { source: 1, target: 3, value: 8200 },
];

export const Example = <M>(h: Html.H<M>) =>
  SankeyChart(h, { echarts, nodes, links, height: 300 });`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Examples", "mb-6"),
        h.div.class("space-y-8").children(
          h.div.children(
            d.h3("Basic Sankey"),
            lead(
              "A simple Sankey diagram showing flow between source and target nodes.",
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `SankeyChart(h, { echarts, nodes, links, height: 300 });`,
                ),
              ),
              children: [SankeyChartBasicDemo(h, "example")],
            }),
          ),
          h.div.children(
            d.h3("Multi-Level Flow"),
            lead(
              "Sankey diagrams can show multiple levels of flow through intermediate nodes.",
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `SankeyChart(h, {
  echarts,
  nodes,
  links,
  height: 350,
  nodeWidth: 20,
  nodePadding: 15,
});`,
                ),
              ),
              children: [SankeyChartMultiLevelDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Full-Width Layout"),
            lead(
              "Use `left` and `right` to control horizontal padding of the Sankey layout within its container. Set both to `0` to eliminate the default 5% padding and fill the full width.",
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `SankeyChart(h, {
  echarts,
  nodes,
  links,
  height: 350,
  left: 0,
  right: 0,
});`,
                ),
              ),
              children: [SankeyChartFullWidthDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Rich Tooltips"),
            lead(
              "Use `tooltipFormatter` for full control over tooltip content.",
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `import { SankeyChart, type SankeyTooltipParams } from "@kumo-effect/kumo";

const customTooltip = (params: SankeyTooltipParams) => {
  if (params.type === "node" && params.node) {
    return "<strong>" + params.name + "</strong>";
  }
  if (params.type === "link" && params.link) {
    return params.link.source + " → " + params.link.target;
  }
  return "";
};

SankeyChart(h, {
  echarts,
  nodes,
  links,
  tooltipFormatter: customTooltip,
});`,
                ),
              ),
              children: [SankeyChartRichTooltipDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Interactive"),
            lead("Use `onNodeClick` and `onLinkClick` to handle interactions."),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `// The handlers return messages for your component's \`update\`.
SankeyChart(h, {
  echarts,
  nodes,
  links,
  onNodeClick: (node) => Message.ClickedNode({ name: node.name }),
  onLinkClick: (link) =>
    Message.ClickedLink({ source: link.source, target: link.target }),
});`,
                ),
              ),
              children: [SankeyChartInteractiveDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Drill-Down Filtering"),
            lead(
              "Click a source node to filter the chart and show only its connections. Click again or use the reset button to restore the full view.",
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `const Message = UiSchema.TaggedEnum({
  ClickedNode: { name: Schema.String },
});

const DrillDown = Html.component({
  name: "DrillDown",
  model: Schema.Struct({ selectedSource: Schema.NullOr(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ selectedSource: null }),
  update: {
    ClickedNode: ($, { name }) =>
      sourceNames.includes(name)
        ? $.evolve({
            selectedSource: $.model.selectedSource === name ? null : name,
          })
        : $,
  },
  view: (h, { selectedSource }) =>
    SankeyChart(h, {
      echarts,
      ...filtered(selectedSource), // { nodes, links }
      onNodeClick: (node) => Message.ClickedNode({ name: node.name }),
    }),
});`,
                ),
              ),
              children: [SankeyChartDrillDownDemo(h)],
            }),
          ),
          h.div.children(
            d.h3("Inline Label Layout"),
            lead(
              'Use `nodeLabelLayout="inline"` to display node values and names on a single line. This prevents label overlap on small nodes where the default stacked layout would cause text to collide.',
            ),
            ComponentExample(h, {
              code: effectCode(
                highlight(
                  "ts",
                  `SankeyChart(h, {
  echarts,
  nodes,
  links,
  height: 300,
  nodeLabelLayout: "inline",
});`,
                ),
              ),
              children: [SankeyChartInlineLabelDemo(h)],
            }),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "SankeyChart",
          effect: effectProps("SankeyChart"),
        }),
      ]),
    ];
  },
});
