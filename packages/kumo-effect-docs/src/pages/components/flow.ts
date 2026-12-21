// Port of kumo-docs-astro/src/pages/components/flow.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  FlowAnchorDemo,
  FlowBasicDemo,
  FlowCenteredDemo,
  FlowComplexDemo,
  FlowCustomContentDemo,
  FlowDisabledDemo,
  FlowPanningDemo,
  FlowParallelAlignEndDemo,
  FlowParallelDemo,
  FlowParallelNestedListDemo,
  FlowVerticalDemo,
  FlowVerticalParallelDemo,
} from "../../demos/FlowDemo.ts";
import {
  effectCode,
  effectDemoCode,
  effectOnly,
  highlight,
} from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "flow",
  title: "Flow",
  description:
    "A group of components for building directed flow diagrams with nodes and connectors.",
  sourceFile: "components/flow",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("FlowParallelDemo"),
          children: [FlowParallelDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Flow } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Flow } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        h.p,
        h.p.children(
          "The Flow components work together to create directed flow diagrams. Use\n",
          h.code("Flow"),
          " as the container,\n",
          h.code("Flow.Node"),
          " for individual\nsteps, and\n",
          h.code("Flow.Parallel"),
          " to create\nbranching paths.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Flow } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "steps",
    children: [
      Flow.Node(h, { children: "Step 1" }),
      Flow.Node(h, { children: "Step 2" }),
      Flow.Node(h, { children: "Step 3" }),
    ],
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Sequential Flow"),
        h.p.children("A simple linear flow with nodes connected in sequence."),
        ComponentExample(h, {
          code: effectDemoCode("FlowBasicDemo"),
          children: [FlowBasicDemo(h)],
        }),
        d.h3("Parallel Branches"),
        h.p.children(
          "Use ",
          h.code("Flow.Parallel"),
          " to create branching paths that run in parallel.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("FlowParallelDemo"),
          key: "FlowParallelDemo-2",
          children: [FlowParallelDemo(h, "flow-parallel-2")],
        }),
        d.h3("Vertical Orientation"),
        h.p,
        h.p.children(
          "Set ",
          h.code('orientation="vertical"'),
          " to lay nodes out top-to-bottom instead of the\ndefault left-to-right. Connectors, parallel branches, and ",
          h.code("align"),
          " all adapt\nto the vertical axis.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowVerticalDemo"),
          children: [FlowVerticalDemo(h)],
        }),
        h.p,
        h.p.children(
          "Parallel branches work the same way in vertical flows. In this orientation\n",
          h.code("align"),
          " controls horizontal alignment of nodes.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowVerticalParallelDemo"),
          children: [FlowVerticalParallelDemo(h)],
        }),
        d.h3("Custom Node Styling"),
        h.p,
        effectOnly(
          h.p.children(
            "Use the ",
            h.code("render"),
            " prop to completely customize node appearance. Pass an element builder\n(for example ",
            h.code('h.li.class("…")'),
            ") to draw instead of the default styled node.",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowCustomContentDemo"),
          children: [FlowCustomContentDemo(h)],
        }),
        d.h3("Centered Alignment"),
        h.p,
        h.p.children(
          "Use the ",
          h.code("align"),
          " prop to vertically center nodes. This is useful when nodes\nhave different heights.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowCenteredDemo"),
          children: [FlowCenteredDemo(h)],
        }),
        d.h3("Complex Flow"),
        h.p.children(
          "Combine sequential and parallel nodes to build complex workflows.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("FlowComplexDemo"),
          children: [FlowComplexDemo(h)],
        }),
        d.h3("Custom Anchor Points"),
        h.p,
        h.p.children(
          "By default, connectors attach to the center of each node. Use ",
          h.code("Flow.Anchor"),
          "\nwith its ",
          h.code("render"),
          " prop to specify custom attachment points. The ",
          h.code("type"),
          " prop\ncontrols whether the anchor serves as a ",
          h.code('"start"'),
          " point (where connectors\nleave) or ",
          h.code('"end"'),
          " point (where connectors arrive).",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowAnchorDemo"),
          children: [FlowAnchorDemo(h)],
        }),
        d.h3("Panning Large Diagrams"),
        h.p,
        h.p.children(
          "When a diagram exceeds its container, Flow automatically enables panning. Drag\nto pan the viewport, or use the scroll wheel. Scrollbars appear on hover to\nindicate available scroll area.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowPanningDemo"),
          children: [FlowPanningDemo(h)],
        }),
        d.h3("Disabled Nodes"),
        h.p,
        h.p.children(
          "Use the ",
          h.code("disabled"),
          " prop on a node to visually indicate it’s inactive.\nConnectors linking to disabled nodes are rendered with reduced opacity.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowDisabledDemo"),
          children: [FlowDisabledDemo(h)],
        }),
        d.h3("Parallel Node Alignment"),
        h.p,
        effectOnly(
          h.p.children(
            "Use the ",
            h.code("align"),
            " prop on ",
            h.code("Flow.Parallel"),
            " to control how nodes with different widths are aligned. Omit it to align left (the default), or pass ",
            h.code('"end"'),
            " to align right. Effect UI doesn't take ",
            h.code('"start"'),
            ".",
          ),
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowParallelAlignEndDemo"),
          children: [FlowParallelAlignEndDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Other Examples"),
        d.h3("Nested Node Lists in Parallel"),
        h.p,
        h.p.children(
          "Use\n",
          h.code("Flow.List"),
          "\ninside\n",
          h.code("Flow.Parallel"),
          "\nto create parallel branches where each branch contains a sequence of connected\nnodes.",
        ),
        h.p,
        ComponentExample(h, {
          code: effectDemoCode("FlowParallelNestedListDemo"),
          children: [FlowParallelNestedListDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Components"),
        d.h3("Flow"),
        h.p,
        h.p.children(
          "The root container for flow diagrams. Provides panning and scrolling for large\ndiagrams.",
        ),
        h.p,
        effectOnly(
          PropsTable(h, {
            documentedProps: {
              orientation: {
                type: '"horizontal" | "vertical"',
                default: '"horizontal"',
                description: "Lays nodes out left-to-right or top-to-bottom.",
              },
              align: {
                type: '"start" | "center"',
                default: '"start"',
                description:
                  "Aligns nodes vertically in horizontal flows and horizontally in vertical flows.",
              },
              canvas: {
                type: "boolean",
                default: "true",
                description:
                  "Renders the pannable canvas: pan gestures, wheel and scrollbars.",
              },
              padding: {
                type: "{ x?: number; y?: number }",
                default: "{ x: 16, y: 64 }",
                description: "Padding around the diagram content.",
              },
              onOverflowChange: {
                type: "(overflow: { x: boolean; y: boolean }) => M | undefined",
                description:
                  "Returns a message when the content starts or stops overflowing an axis.",
              },
              className: {
                type: "string",
                description: "Additional CSS classes for the container",
              },
              children: {
                type: "FlowChildren<M>",
                description: "Flow.Node and Flow.Parallel views",
              },
              key: {
                type: "string",
                description:
                  "Scopes generated node ids when one component renders several Flows.",
              },
            },
          }),
        ),
        d.h3("Flow.Node"),
        h.p,
        h.p.children(
          "A single node in the flow diagram. Renders as a styled card with automatic\nconnector points. Use the ",
          h.code("render"),
          " prop to customize the element.",
        ),
        h.p,
        effectOnly(
          h.div
            .attrs({ class: "overflow-x-auto" })
            .children(
              h.table
                .attrs({ class: "w-full" })
                .children(
                  h.thead.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Prop"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Type"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Description"),
                      ),
                  ),
                  h.tbody.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("id"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("string"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children(
                            h.p.children(
                              "Used as data-node-id instead of a generated id",
                            ),
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("render"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("Html element"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children(
                            h.p.children(
                              "Custom element to render instead of the default styled node",
                            ),
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("disabled"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("boolean"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children(
                            h.p.children(
                              "When true, connectors linking to this node are rendered with reduced\nopacity",
                            ),
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("children"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("Children<M>"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children("Content to display inside the node"),
                      ),
                  ),
                ),
            ),
        ),
        d.h3("Flow.Anchor"),
        h.p,
        h.p.children(
          "A component that marks a custom attachment point for connectors within a\nFlow.Node. Use this to control exactly where connector lines attach instead of\nthe default node center by providing a custom element via the ",
          h.code("render"),
          " prop.",
        ),
        h.p,
        effectOnly(
          h.div
            .attrs({ class: "overflow-x-auto" })
            .children(
              h.table
                .attrs({ class: "w-full" })
                .children(
                  h.thead.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Prop"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Type"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Description"),
                      ),
                  ),
                  h.tbody.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("type"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("”start” | “end”"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children(
                            h.p.children(
                              "Whether this anchor serves as a “start” point (outgoing connectors) or\n“end” point (incoming connectors). When omitted, serves as both.",
                            ),
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("render"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("Html element"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children(
                            "Custom element to render for the anchor point",
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("children"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("Children<M>"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children("Content to render at the anchor point"),
                      ),
                  ),
                ),
            ),
        ),
        d.h3("Flow.Parallel"),
        h.p,
        h.p.children(
          "A container for parallel branches. Child Flow.Node components are displayed in\nparallel with junction connectors.",
        ),
        h.p,
        effectOnly(
          h.div
            .attrs({ class: "overflow-x-auto" })
            .children(
              h.table
                .attrs({ class: "w-full" })
                .children(
                  h.thead.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Prop"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Type"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Description"),
                      ),
                  ),
                  h.tbody.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("align"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("“end”"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children(
                            h.p.children(
                              "Controls horizontal alignment of nodes within the parallel group. Omit it to align left, or pass ",
                              h.code('"end"'),
                              " to right-align each branch to the widest branch.",
                            ),
                          ),
                      ),
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("children"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("Children<M>"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children(
                            h.p.children(
                              "Flow.Node or Flow.List views to display in parallel",
                            ),
                          ),
                      ),
                  ),
                ),
            ),
        ),
        d.h3("Flow.List"),
        h.p,
        h.p.children(
          "A container for a sequence of Flow.Node components with automatic\nconnectors between them. Use inside Flow.Parallel to create branches\nwith multiple sequential steps.",
        ),
        h.p,
        effectOnly(
          h.div
            .attrs({ class: "overflow-x-auto" })
            .children(
              h.table
                .attrs({ class: "w-full" })
                .children(
                  h.thead.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Prop"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Type"),
                        h.th
                          .attrs({ class: "px-4 py-3 text-left font-semibold" })
                          .children("Description"),
                      ),
                  ),
                  h.tbody.children(
                    h.tr
                      .attrs({ class: "border-b border-kumo-hairline" })
                      .children(
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("children"),
                        h.td
                          .attrs({ class: "px-4 py-3 font-mono" })
                          .children("Children<M>"),
                        h.td
                          .attrs({ class: "px-4 py-3" })
                          .children("Flow.Node views to display in sequence"),
                      ),
                  ),
                ),
            ),
        ),
      ]),
    ];
  },
});
