import { Flow, Icon } from "@kumo-effect/kumo";
import { CodeHighlighted } from "@kumo-effect/kumo/code";
import { CaretDownIcon } from "@kumo-effect/kumo/icons";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

/** Basic flow diagram with sequential nodes */
export const FlowBasicDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-basic",
    children: [
      Flow.Node(h, { children: "Step 1" }),
      Flow.Node(h, { children: "Step 2" }),
      Flow.Node(h, { children: "Step 3" }),
    ],
  });

/** Vertical flow diagram with sequential nodes */
export const FlowVerticalDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-vertical",
    orientation: "vertical",
    children: [
      Flow.Node(h, { children: "Step 1" }),
      Flow.Node(h, { children: "Step 2" }),
      Flow.Node(h, { children: "Step 3" }),
    ],
  });

/** Vertical flow diagram with parallel branching */
export const FlowVerticalParallelDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-vertical-parallel",
    orientation: "vertical",
    align: "center",
    children: [
      Flow.Node(h, { children: "Start" }),
      Flow.Parallel(h, {
        children: [
          Flow.Node(h, { children: "Branch A" }),
          Flow.Node(h, { children: "Branch B" }),
          Flow.Node(h, { children: "Branch C" }),
        ],
      }),
      Flow.Node(h, { children: "End" }),
    ],
  });

/** Flow diagram with parallel branching */
export const FlowParallelDemo = <M>(h: Html.H<M>, key = "flow-parallel") =>
  Flow(h, {
    key,
    children: [
      Flow.Node(h, { children: "Start" }),
      Flow.Parallel(h, {
        children: [
          Flow.List(h, {
            children: [
              Flow.Node(h, { children: "Branch A1" }),
              Flow.Node(h, { children: "Branch A2" }),
            ],
          }),
          Flow.Node(h, { children: "Branch B" }),
          Flow.Node(h, { children: "Branch C" }),
        ],
      }),
      Flow.Node(h, { children: "End" }),
    ],
  });

/** Flow diagram with custom node styling using render prop */
export const FlowCustomContentDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-custom-content",
    children: [
      Flow.Node(h, {
        render: h.li.class("size-4 rounded-full bg-kumo-hairline"),
      }),
      Flow.Node(h, {
        render: h.li
          .class(
            "rounded-lg bg-kumo-contrast px-3 py-2 font-medium text-kumo-inverse",
          )
          .children("my-worker"),
      }),
    ],
  });

/** Complex flow diagram example */
export const FlowComplexDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-complex",
    children: [
      Flow.Parallel(h, {
        children: [
          Flow.Node(h, { children: "HTTP Trigger" }),
          Flow.Node(h, { children: "Cron Trigger" }),
        ],
      }),
      Flow.Node(h, { children: "Process Request" }),
      Flow.Parallel(h, {
        children: [
          Flow.Node(h, { children: "Log Analytics" }),
          Flow.Node(h, { children: "Update Cache" }),
          Flow.Node(h, { children: "Send Notification" }),
        ],
      }),
      Flow.Node(h, { children: "Complete" }),
    ],
  });

/** Flow diagram with custom anchor points */
export const FlowAnchorDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-anchor",
    children: [
      Flow.Node(h, { children: "Load balancer" }),
      Flow.Node(h, {
        render: h.li
          .class(
            "rounded-lg bg-kumo-overlay shadow-none ring ring-kumo-hairline",
          )
          .children(
            Flow.Anchor(h, {
              type: "end",
              render: h.div
                .class("flex h-10 items-center px-2.5 text-kumo-subtle")
                .children("my-worker"),
            }),
            Flow.Anchor(h, {
              type: "start",
              render: h.div
                .class(
                  "m-1.5 mt-0 rounded bg-kumo-base px-2 py-1.5 shadow ring ring-kumo-hairline",
                )
                .children(
                  "Bindings",
                  h.span.class("ml-3 w-5 text-kumo-subtle").children("2"),
                ),
            }),
          ),
      }),
      Flow.Parallel(h, {
        children: [
          Flow.Node(h, { children: "DATABASE" }),
          Flow.Node(h, { children: "OTHER_SERVICE" }),
        ],
      }),
    ],
  });

/** Flow diagram with vertically centered nodes */
export const FlowCenteredDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-centered",
    align: "center",
    children: [
      Flow.Node(h, {
        render: h.li.class("size-4 rounded-full bg-kumo-hairline"),
      }),
      Flow.Node(h, { children: "my-worker" }),
      Flow.Node(h, {
        render: h.li
          .class(
            "rounded-md bg-kumo-base px-3 py-6 shadow ring ring-kumo-hairline",
          )
          .children("Taller node"),
      }),
    ],
  });

/** Large flow diagram demonstrating panning */
export const FlowPanningDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-panning",
    className: "rounded-lg border border-kumo-hairline",
    children: [
      Flow.Node(h, { children: "Start" }),
      Flow.Node(h, { children: "Authenticate" }),
      Flow.Node(h, { children: "Validate" }),
      Flow.Node(h, { children: "Transform" }),
      Flow.Node(h, { children: "Process" }),
      Flow.Node(h, { children: "Store" }),
      Flow.Node(h, { children: "Notify" }),
      Flow.Node(h, { children: "Log" }),
      Flow.Node(h, { children: "Complete" }),
      Flow.Node(h, { children: "End" }),
    ],
  });

/** Flow diagram with disabled nodes */
export const FlowDisabledDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-disabled",
    children: [
      Flow.Node(h, { children: "Request" }),
      Flow.Parallel(h, {
        children: [
          Flow.Node(h, { children: "Primary Handler" }),
          Flow.Node(h, {
            disabled: true,
            children: "Backup Handler (disabled)",
          }),
        ],
      }),
      Flow.Node(h, { children: "Response" }),
    ],
  });

/** Flow diagram with right-aligned parallel nodes */
export const FlowParallelAlignEndDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-parallel-align-end",
    children: [
      Flow.Node(h, { children: "Start" }),
      Flow.Parallel(h, {
        align: "end",
        children: [
          Flow.Node(h, { children: "Short" }),
          Flow.Node(h, { children: "Medium Length" }),
          Flow.Node(h, { children: "Very Long Node Name" }),
        ],
      }),
      Flow.Node(h, { children: "End" }),
    ],
  });

/** Flow diagram with parallel branches containing nested node sequences */
export const FlowParallelNestedListDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-parallel-nested-list",
    children: [
      Flow.Parallel(h, {
        children: [
          Flow.List(h, {
            children: [
              Flow.Node(h, { children: "Client Users" }),
              Flow.Node(h, { children: "Engineering Team Access" }),
            ],
          }),
          Flow.List(h, {
            children: [
              Flow.Parallel(h, {
                children: [
                  Flow.Node(h, { children: "All Authenticated Users" }),
                  Flow.Node(h, { children: "Client Users" }),
                  Flow.Node(h, { children: "Site Users" }),
                ],
              }),
              Flow.Node(h, { children: "Contractor Access" }),
            ],
          }),
        ],
      }),
      Flow.Node(h, { children: "Destinations" }),
    ],
  });

/** Flow diagram with two sequential parallel groups back-to-back */
export const FlowSequentialParallelDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-sequential-parallel",
    children: [
      Flow.Node(h, { children: "Incoming Request" }),
      Flow.Parallel(h, {
        children: [
          Flow.Node(h, { children: "Validate Headers" }),
          Flow.Node(h, { children: "Check Auth Token" }),
        ],
      }),
      Flow.Parallel(h, {
        children: [
          Flow.Node(h, { children: "Write to DB" }),
          Flow.Node(h, { children: "Update Cache" }),
        ],
      }),
      Flow.Node(h, { children: "Return Response" }),
    ],
  });

const DynamicNodeMessage = UiSchema.TaggedEnum({ ClickedToggle: {} });

const FlowDynamicNode = Html.component({
  name: "FlowDynamicNodeDemo",
  model: Schema.Struct({ showMiddle: Schema.Boolean }),
  message: DynamicNodeMessage,
}).make({
  init: () => ({ showMiddle: false }),
  update: {
    ClickedToggle: ($) => $.evolve({ showMiddle: !$.model.showMiddle }),
  },
  view: (h, { showMiddle }) =>
    h.div.class("flex flex-col items-center gap-6").children(
      h.button
        .attr("type", "button")
        .on("click", DynamicNodeMessage.ClickedToggle())
        .class(
          "rounded-md bg-kumo-elevated px-3 py-1.5 text-sm font-medium text-kumo-default ring ring-kumo-line transition-colors hover:bg-kumo-base",
        )
        .children(showMiddle ? "Remove middle node" : "Add middle node"),
      Flow(h, {
        children: [
          Flow.Node(h, { children: "Start" }),
          showMiddle ? Flow.Node(h, { children: "Middle" }) : [],
          Flow.Node(h, { children: "End" }),
        ],
      }),
    ),
});

/** Flow diagram where a node can be dynamically added and removed */
export const FlowDynamicNodeDemo = <M>(h: Html.H<M>) => FlowDynamicNode(h, {});

/** Flow diagram with a code block node to verify syntax highlighting works */
export const FlowWithCodeBlockDemo = <M>(h: Html.H<M>) =>
  Flow(h, {
    key: "flow-with-code-block",
    canvas: false,
    children: [
      Flow.Node(h, { children: "Receive Request" }),
      Flow.Node(h, {
        render: h.li
          .class(
            "min-w-64 overflow-hidden rounded-lg bg-kumo-base ring ring-kumo-line",
          )
          .children(
            h.div
              .class(
                "border-b border-kumo-line px-3 py-2 text-sm font-medium text-kumo-default",
              )
              .children("Handler"),
            CodeHighlighted(h, {
              engine: "javascript",
              code: `export default {
  async fetch(req: Request) {
    return new Response("ok");
  },
}`,
              lang: "typescript",
            }),
          ),
      }),
      Flow.Node(h, { children: "Return Response" }),
    ],
  });

// React keeps `open` in each ExpandableNode; Flow needs the node's `li` as its
// render element, so one component holds both nodes' state.
const ExpandableMessage = UiSchema.TaggedEnum({
  ClickedToggle: { node: Schema.Literals(["auth", "rateLimiter"]) },
});

const expandableNode = <M>(
  h: Html.H<M>,
  title: string,
  open: boolean,
  onToggle: M,
  children: ReadonlyArray<any>,
) =>
  h.li
    .class(
      "overflow-hidden rounded-lg bg-kumo-base shadow ring ring-kumo-hairline",
    )
    .children(
      h.button
        .attr("type", "button")
        .on("click", onToggle)
        .class(
          "flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm font-medium text-kumo-default",
        )
        .children(
          title,
          Icon(h, CaretDownIcon, {
            className: `size-4 text-kumo-subtle transition-transform ${open ? "rotate-180" : ""}`,
          }),
        ),
      open
        ? h.div
            .class(
              "border-t border-kumo-hairline px-3 py-2 text-sm text-kumo-subtle",
            )
            .children(...children)
        : null,
    );

const FlowExpandable = Html.component({
  name: "FlowExpandableDemo",
  model: Schema.Struct({ auth: Schema.Boolean, rateLimiter: Schema.Boolean }),
  message: ExpandableMessage,
}).make({
  init: () => ({ auth: false, rateLimiter: false }),
  update: {
    ClickedToggle: ($, { node }) => $.evolve({ [node]: !$.model[node] }),
  },
  view: (h, model) =>
    Flow(h, {
      children: [
        Flow.Node(h, { children: "Incoming Request" }),
        Flow.Parallel(h, {
          children: [
            Flow.Node(h, {
              render: expandableNode(
                h,
                "Auth Service",
                model.auth,
                ExpandableMessage.ClickedToggle({ node: "auth" }),
                [
                  h.p.children("Validates JWT tokens and session cookies."),
                  h.p
                    .class("mt-1")
                    .children("Connects to identity provider via OAuth 2.0."),
                ],
              ),
            }),
            Flow.Node(h, {
              render: expandableNode(
                h,
                "Rate Limiter",
                model.rateLimiter,
                ExpandableMessage.ClickedToggle({ node: "rateLimiter" }),
                [
                  h.p.children("Enforces per-IP request limits."),
                  h.p.class("mt-1").children("Sliding window: 100 req/min."),
                ],
              ),
            }),
          ],
        }),
        Flow.Node(h, { children: "Route to Origin" }),
      ],
    }),
});

/** Flow diagram with expandable nodes in a parallel group */
export const FlowExpandableDemo = <M>(h: Html.H<M>) => FlowExpandable(h, {});
