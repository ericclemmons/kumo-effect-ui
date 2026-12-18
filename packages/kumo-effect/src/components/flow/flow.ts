import { Effect, Queue, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";
import { createRoundedPath, flowConnectors } from "./connectors.ts";
import {
  computeDiagramRect,
  computeEdges,
  computePositions,
  type FlowAlign,
  type FlowOrientation,
  type FlowState,
  type TreeNode,
} from "./flow-layout.ts";

export type { FlowAlign, FlowOrientation } from "./flow-layout.ts";

export const KUMO_FLOW_VARIANTS = {} as const;
export const KUMO_FLOW_DEFAULT_VARIANTS = {} as const;

const DEFAULT_PADDING = { y: 64, x: 16 };
/** Minimum scrollbar thumb size in percentage to ensure visibility */
const MIN_SCROLLBAR_THUMB_SIZE = 10;
/** Pointer travel before a press becomes a pan (motion's pan threshold). */
const PAN_THRESHOLD = 3;
const NODE_CLASSES =
  "absolute cursor-default rounded-md bg-kumo-base px-3 py-2 shadow ring ring-kumo-line";

// =============================================================================
// Parts
// =============================================================================

type FlowChildren<M> =
  | Children<M>
  | FlowPart<M>
  | ReadonlyArray<FlowChildren<M>>;

class FlowPart<M> {
  constructor(
    readonly kind: "node" | "parallel" | "list",
    readonly props: FlowNodeProps<M> | FlowParallelProps<M> | FlowListProps<M>,
  ) {}
}

/**
 * FlowNode props.
 *
 * @example Custom render - completely replaces the default element
 * ```ts
 * Flow.Node(h, { render: h.li.class("custom-node").children("Custom content") })
 * ```
 */
export interface FlowNodeProps<M> {
  /** Used as `data-node-id` instead of a generated id. */
  readonly id?: string | undefined;
  /**
   * Element to render instead of the default styled `<li>`. It gets the
   * node's position, data attributes and, if it has none, the children.
   */
  readonly render?: any;
  readonly children?: Children<M> | undefined;
  /** Dims the node's connectors. */
  readonly disabled?: boolean | undefined;
}

export interface FlowParallelProps<M> {
  readonly children: FlowChildren<M>;
  /** When "end", each branch is right-aligned to the widest branch. */
  readonly align?: "end" | undefined;
}

export interface FlowListProps<M> {
  readonly children: FlowChildren<M>;
}

export interface FlowAnchorProps<M> {
  /**
   * "start" for the next connector's start point, "end" for the previous
   * connector's end point. Omitted, it is both.
   */
  readonly type?: "start" | "end" | undefined;
  /** Element to render instead of the default `<div>`. */
  readonly render?: any;
  readonly children?: Children<M> | undefined;
}

export interface FlowDiagramProps<M> {
  /** @default "horizontal" */
  readonly orientation?: FlowOrientation | undefined;
  /** Render the pannable canvas: pan gestures, wheel and scrollbars. @default true */
  readonly canvas?: boolean | undefined;
  /** Cross-axis alignment of nodes. @default "start" */
  readonly align?: FlowAlign | undefined;
  /** Padding around the diagram content. @default { x: 16, y: 64 } */
  readonly padding?:
    | { readonly x?: number | undefined; readonly y?: number | undefined }
    | undefined;
  /** Called with whether the content overflows each axis, when that changes. */
  readonly onOverflowChange?:
    | ((overflow: { x: boolean; y: boolean }) => M | undefined)
    | undefined;
  readonly className?: string | undefined;
  readonly children?: FlowChildren<M> | undefined;
  /** Scopes generated node ids when one component renders several Flows. */
  readonly key?: string | undefined;
}

// =============================================================================
// Anchor
// =============================================================================

const ANCHOR = Symbol.for("kumo/FlowAnchor");
const ANCHOR_EVENT = "kumo-flow-anchor";

// The anchor tells the diagram's layout about itself without an attribute,
// so the DOM stays React's.
const RegisterAnchor = Mount.make(
  "kumo/FlowAnchor",
  { args: { type: Schema.Literals(["start", "end", "both"]) } },
  (node: unknown, { type }) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const el = node as HTMLElement & { [ANCHOR]?: string };
        el[ANCHOR] = type;
        el.dispatchEvent(new Event(ANCHOR_EVENT, { bubbles: true }));
        return el;
      }),
      (el) =>
        Effect.sync(() => {
          delete el[ANCHOR];
          el.parentElement?.dispatchEvent(
            new Event(ANCHOR_EVENT, { bubbles: true }),
          );
        }),
    ).pipe(Effect.andThen(Effect.never), Effect.as(Component.noop)),
);

const FlowAnchor = <M>(h: Html.H<M>, props: FlowAnchorProps<M> = {}) => {
  let el: any = props.render ?? h.div;
  if (props.render === undefined || props.children !== undefined)
    el = el.children(props.children ?? null);
  return el.onMount(RegisterAnchor({ type: props.type ?? "both" }));
};

// =============================================================================
// Layout mount
// =============================================================================

const LayoutArgs = {
  orientation: Schema.Literals(["horizontal", "vertical"]),
  align: Schema.Literals(["start", "center"]),
  canvas: Schema.Boolean,
  padX: Schema.Number,
  padY: Schema.Number,
  tree: Schema.Json,
  disabled: Schema.Array(Schema.String),
};

interface LayoutArgs {
  readonly orientation: FlowOrientation;
  readonly align: FlowAlign;
  readonly canvas: boolean;
  readonly padX: number;
  readonly padY: number;
  readonly tree: unknown;
  readonly disabled: ReadonlyArray<string>;
}

const SVG = "http://www.w3.org/2000/svg";

/**
 * Measures the nodes, positions them and draws the connectors, as Kumo's
 * FlowDiagram does after mount, then pans the canvas. Positions are written
 * to the DOM, like motion's styles, so `render` elements from the caller's
 * view work unchanged.
 */
const LayoutFlow = Mount.makeStream(
  "kumo/FlowLayout",
  { args: LayoutArgs },
  (node: unknown, initial, changes) =>
    Stream.callback<{ x: boolean; y: boolean }>((queue) =>
      Effect.gen(function* () {
        const wrapper = node as HTMLElement;
        const document = wrapper.ownerDocument;
        const view = document.defaultView;
        const contents = wrapper.querySelector<HTMLElement>(
          "[data-testid=flow-contents]",
        );
        if (!view || !contents) return;
        const svg = contents.querySelector<SVGSVGElement>(
          ":scope > .pointer-events-none > svg",
        )!;
        const markerId = svg.querySelector("marker")?.id ?? "";

        let args: LayoutArgs = initial;
        let pan = { x: 0, y: 0 };
        let bounds: { x: number; y: number } | null = null;
        let dimensions: {
          viewportWidth: number;
          viewportHeight: number;
          contentWidth: number;
          contentHeight: number;
        } | null = null;
        let overflow: { x: boolean; y: boolean } | null = null;
        let panning = false;
        let press: { x: number; y: number; pointerId: number } | null = null;
        const scrollbars: { x: HTMLElement | null; y: HTMLElement | null } = {
          x: null,
          y: null,
        };
        const thumbSize = { x: 0, y: 0 };

        const nodeEl = (id: string) =>
          contents.querySelector<HTMLElement>(
            `[data-node-id="${view.CSS.escape(id)}"]`,
          );
        const ids = (tree: TreeNode): string[] =>
          tree.kind === "node" ? [tree.id] : tree.children.flatMap(ids);

        const anchorOffsets = (el: HTMLElement) => {
          const offsets: { start?: number; end?: number } = {};
          const nodeRect = el.getBoundingClientRect();
          // Account for the node's margin when measuring its anchor.
          const marginTop =
            parseFloat(view.getComputedStyle(el).marginTop) || 0;
          for (const anchor of el.querySelectorAll<HTMLElement>("*")) {
            const type = (anchor as { [ANCHOR]?: string })[ANCHOR];
            if (type === undefined || anchor.closest("[data-node-id]") !== el)
              continue;
            const rect = anchor.getBoundingClientRect();
            const offset =
              rect.top - nodeRect.top + marginTop + rect.height / 2;
            if (type === "start" || type === "both") offsets.start = offset;
            if (type === "end" || type === "both") offsets.end = offset;
          }
          return offsets;
        };

        const transform = () => {
          const translate = [
            pan.x !== 0 && `translateX(${pan.x}px)`,
            pan.y !== 0 && `translateY(${pan.y}px)`,
          ].filter(Boolean);
          contents.style.transform = translate.length
            ? translate.join(" ")
            : "none";
          const thumbX = scrollbars.x?.firstElementChild as
            | HTMLElement
            | undefined;
          const thumbY = scrollbars.y?.firstElementChild as
            | HTMLElement
            | undefined;
          if (thumbX && bounds)
            thumbX.style.left = `${bounds.x === 0 ? 0 : (pan.x / bounds.x) * (100 - thumbSize.x)}%`;
          if (thumbY && bounds)
            thumbY.style.top = `${bounds.y === 0 ? 0 : (pan.y / bounds.y) * (100 - thumbSize.y)}%`;
        };

        const scrollbar = (axis: "x" | "y", show: boolean, size: number) => {
          if (!show) {
            scrollbars[axis]?.remove();
            scrollbars[axis] = null;
            return;
          }
          if (!scrollbars[axis]) {
            const track = document.createElement("div");
            track.className =
              axis === "y"
                ? "absolute top-1 right-1 bottom-1 w-1.5 rounded-full bg-kumo-hairline/50 opacity-0 group-hover:opacity-100"
                : "absolute right-1 bottom-1 left-1 h-1.5 rounded-full bg-kumo-hairline/50 opacity-0 group-hover:opacity-100";
            const thumb = document.createElement("div");
            thumb.className =
              axis === "y"
                ? "absolute w-full rounded-full bg-kumo-fill"
                : "absolute h-full rounded-full bg-kumo-fill";
            track.append(thumb);
            wrapper.append(track);
            scrollbars[axis] = track;
          }
          thumbSize[axis] = size;
          const thumb = scrollbars[axis]!.firstElementChild as HTMLElement;
          thumb.style[axis === "y" ? "height" : "width"] = `${size}%`;
        };

        const measureBounds = () => {
          if (!args.canvas) return;
          const outer = wrapper.getBoundingClientRect();
          const content = contents.getBoundingClientRect();
          const availableWidth = outer.width - args.padX * 2;
          const availableHeight = outer.height - args.padY * 2;
          bounds = {
            x: Math.min(0, availableWidth - content.width),
            y: Math.min(0, availableHeight - content.height),
          };
          dimensions = {
            viewportWidth: availableWidth,
            viewportHeight: availableHeight,
            contentWidth: content.width,
            contentHeight: content.height,
          };
          const next = {
            x: content.width > availableWidth,
            y: content.height > availableHeight,
          };
          wrapper.style.cursor = (next.x || next.y) && !panning ? "grab" : "";
          if (!overflow || overflow.x !== next.x || overflow.y !== next.y)
            Queue.offerUnsafe(queue, next);
          overflow = next;

          // Content that shrinks after a pan transitions back to the new bounds.
          pan = { x: Math.max(pan.x, bounds.x), y: Math.max(pan.y, bounds.y) };
          const thumbWidth =
            dimensions.contentWidth > 0 && dimensions.viewportWidth > 0
              ? Math.max(
                  MIN_SCROLLBAR_THUMB_SIZE,
                  (dimensions.viewportWidth / dimensions.contentWidth) * 100,
                )
              : 0;
          const thumbHeight =
            dimensions.contentHeight > 0 && dimensions.viewportHeight > 0
              ? Math.max(
                  MIN_SCROLLBAR_THUMB_SIZE,
                  (dimensions.viewportHeight / dimensions.contentHeight) * 100,
                )
              : 0;
          scrollbar("y", bounds.y < 0, thumbHeight);
          scrollbar("x", bounds.x < 0, thumbWidth);
          transform();
        };

        const layout = () => {
          const tree = args.tree as TreeNode;
          const disabled = new Set(args.disabled);
          const nodes: FlowState["nodes"] = {};
          for (const id of ids(tree)) {
            const el = nodeEl(id);
            if (!el) continue;
            const { width, height } = el.getBoundingClientRect();
            const anchors = anchorOffsets(el);
            nodes[id] = {
              width,
              height,
              disabled: disabled.has(id),
              ...(anchors.start !== undefined
                ? { startAnchorOffset: anchors.start }
                : {}),
              ...(anchors.end !== undefined
                ? { endAnchorOffset: anchors.end }
                : {}),
            };
          }
          const state: FlowState = {
            nodes,
            tree,
            align: args.align,
            orientation: args.orientation,
          };
          const positions = computePositions(state);
          const rect = computeDiagramRect(positions, state);
          for (const [id, position] of Object.entries(positions)) {
            const el = nodeEl(id);
            if (!el || !nodes[id]) continue;
            el.style.removeProperty("opacity");
            el.style.top = `${position.y}px`;
            el.style.left = `${position.x}px`;
            el.removeAttribute("aria-hidden");
          }
          contents.style.width = rect.width ? `${rect.width}px` : "";
          contents.style.height = rect.height ? `${rect.height}px` : "";

          for (const g of [...svg.querySelectorAll(":scope > g")]) g.remove();
          flowConnectors(
            computeEdges(state),
            positions,
            nodes,
            args.orientation,
          ).forEach((connector, index) => {
            const g = document.createElementNS(SVG, "g");
            if (connector.disabled) g.setAttribute("class", "opacity-40");
            const path = document.createElementNS(SVG, "path");
            path.setAttribute(
              "d",
              createRoundedPath(connector, {
                ...(connector.isBottom !== undefined
                  ? { isBottom: connector.isBottom }
                  : {}),
                ...(connector.single !== undefined
                  ? { single: connector.single }
                  : {}),
                orientation: args.orientation,
              }),
            );
            path.setAttribute("fill", "none");
            path.setAttribute("stroke", "currentColor");
            path.setAttribute("stroke-width", "2");
            path.setAttribute("marker-end", `url(#${markerId})`);
            path.setAttribute("data-index", String(index));
            path.setAttribute(
              "data-testid",
              `${connector.fromId}-${connector.toId}`,
            );
            g.append(path);
            svg.append(g);
          });
          measureBounds();
        };

        // Each part's index among its siblings, which React assigns once its
        // descendants register. Parts are a group's `li`/`ul` children, in order.
        const index = () => {
          const walk = (
            children: ReadonlyArray<TreeNode>,
            container: Element,
          ) => {
            const els = [...container.children].filter(
              (el) => el.tagName === "UL" || el.hasAttribute("data-node-index"),
            );
            children.forEach((child, i) => {
              const el = child.kind === "node" ? nodeEl(child.id) : els[i];
              if (!el) return;
              if (child.kind !== "list")
                el.setAttribute("data-node-index", String(i));
              if (child.kind !== "node") walk(child.children, el);
            });
          };
          const root = contents.querySelector(":scope > ul");
          const tree = args.tree as TreeNode;
          if (root && tree.kind === "list") walk(tree.children, root);
        };

        // Layout resizes observed elements, so it runs in the next frame, as
        // React's state update does, not inside the observer's callback.
        let frame = 0;
        let stale = false;
        const scheduleLayout = () => {
          if (frame) return;
          frame = view.requestAnimationFrame(() => {
            frame = 0;
            if (stale) {
              stale = false;
              index();
              observe();
            }
            layout();
          });
        };
        const resizeObserver =
          typeof view.ResizeObserver === "undefined"
            ? null
            : new view.ResizeObserver(scheduleLayout);
        const observe = () => {
          if (!resizeObserver) return;
          resizeObserver.disconnect();
          resizeObserver.observe(wrapper);
          resizeObserver.observe(contents);
          for (const id of ids(args.tree as TreeNode)) {
            const el = nodeEl(id);
            if (!el) continue;
            resizeObserver.observe(el);
            for (const anchor of el.querySelectorAll<HTMLElement>("*"))
              if ((anchor as { [ANCHOR]?: string })[ANCHOR] !== undefined)
                resizeObserver.observe(anchor);
          }
        };
        const relayout = () => {
          index();
          observe();
          layout();
        };

        const controller = new AbortController();
        const { signal } = controller;
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            controller.abort();
            resizeObserver?.disconnect();
            if (frame) view.cancelAnimationFrame(frame);
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
          }),
        );
        wrapper.addEventListener(ANCHOR_EVENT, relayout, { signal });
        // A web font that lands after the first layout resizes every node;
        // lay out again then, in case a node's resize went unobserved.
        document.fonts?.addEventListener("loadingdone", scheduleLayout, {
          signal,
        });
        void document.fonts?.ready.then(() => {
          if (!signal.aborted) scheduleLayout();
        });
        // React observes each node through its ref, so a node element that is
        // replaced (for example by hydration) is observed again. Watch for
        // replaced elements; the connector paths are ours, so skip the svg.
        const mutationObserver =
          typeof view.MutationObserver === "undefined"
            ? null
            : new view.MutationObserver((records) => {
                if (
                  records.some(
                    (record) =>
                      record.target !== svg && !svg.contains(record.target),
                  )
                ) {
                  stale = true;
                  scheduleLayout();
                }
              });
        mutationObserver?.observe(contents, { childList: true, subtree: true });
        signal.addEventListener("abort", () => mutationObserver?.disconnect());

        wrapper.addEventListener(
          "wheel",
          (event) => {
            if (!args.canvas || !bounds) return;
            const canScrollX = bounds.x < 0;
            const canScrollY = bounds.y < 0;
            if (!canScrollX && !canScrollY) return;
            event.preventDefault();
            if (canScrollY)
              pan.y = Math.max(bounds.y, Math.min(0, pan.y - event.deltaY));
            if (canScrollX)
              pan.x = Math.max(bounds.x, Math.min(0, pan.x - event.deltaX));
            transform();
          },
          { passive: false, signal },
        );

        const endPan = () => {
          press = null;
          if (!panning) return;
          panning = false;
          document.body.style.cursor = "";
          document.body.style.userSelect = "";
          measureBounds();
        };
        wrapper.addEventListener(
          "pointerdown",
          (event) => {
            if (!args.canvas || event.button !== 0) return;
            if (
              event.target instanceof view.Element &&
              event.target.closest("[data-node-id]") !== null
            )
              return;
            press = {
              x: event.clientX,
              y: event.clientY,
              pointerId: event.pointerId,
            };
          },
          { signal },
        );
        view.addEventListener(
          "pointermove",
          (event) => {
            if (!press || event.pointerId !== press.pointerId) return;
            const dx = event.clientX - press.x;
            const dy = event.clientY - press.y;
            if (!panning) {
              if (Math.hypot(dx, dy) < PAN_THRESHOLD) return;
              panning = true;
              wrapper.style.cursor = "";
              document.body.style.cursor = "grabbing";
              document.body.style.userSelect = "none";
            }
            press = { ...press, x: event.clientX, y: event.clientY };
            if (!bounds) return;
            pan = {
              x: Math.max(bounds.x, Math.min(0, pan.x + dx)),
              y: Math.max(bounds.y, Math.min(0, pan.y + dy)),
            };
            transform();
          },
          { signal },
        );
        view.addEventListener("pointerup", endPan, { signal });
        view.addEventListener("pointercancel", endPan, { signal });

        relayout();
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            args = next;
            if (!args.canvas) {
              pan = { x: 0, y: 0 };
              scrollbar("x", false, 0);
              scrollbar("y", false, 0);
              wrapper.style.cursor = "";
            }
            relayout();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

// =============================================================================
// Diagram
// =============================================================================

interface Scope {
  readonly prefix: string;
  count: number;
  readonly disabled: string[];
}

const flatten = <M>(
  children: FlowChildren<M> | undefined,
): ReadonlyArray<unknown> =>
  ([] as Array<unknown>).concat(children ?? []).flat(Infinity as 1);

const listClasses = (orientation: FlowOrientation) =>
  cn("ml-0 list-none", orientation === "vertical" && "flex flex-col");

// Renders a list's children and returns its tree.
const renderChildren = <M>(
  h: Html.H<M>,
  children: FlowChildren<M> | undefined,
  orientation: FlowOrientation,
  scope: Scope,
): { views: Array<unknown>; tree: Array<TreeNode> } => {
  const views: Array<unknown> = [];
  const tree: Array<TreeNode> = [];
  for (const child of flatten(children)) {
    if (!(child instanceof FlowPart)) {
      views.push(child);
      continue;
    }
    if (child.kind === "node") {
      const props = child.props as FlowNodeProps<M>;
      const id = props.id ?? h.id(`${scope.prefix}flow-node`, scope.count++);
      if (props.disabled) scope.disabled.push(id);
      tree.push({ kind: "node", id });
      const style = { position: "absolute", opacity: "0" };
      const common = {
        "data-node-index": "-1",
        "data-node-id": id,
        "aria-hidden": "true",
      };
      if (props.render !== undefined) {
        let el: any = props.render;
        if (props.children !== undefined) el = el.children(props.children);
        views.push(
          el
            .attrs({ ...common, "data-testid": id })
            .style({ ...style, cursor: "default" }),
        );
      } else {
        views.push(
          h.li
            .class(NODE_CLASSES)
            .style(style)
            .attrs({ ...common, "data-testid": id } as Record<string, string>)
            .children(props.children ?? null),
        );
      }
    } else if (child.kind === "parallel") {
      const props = child.props as FlowParallelProps<M>;
      const inner = renderChildren(h, props.children, orientation, scope);
      tree.push({
        kind: "parallel",
        children: inner.tree,
        ...(props.align !== undefined ? { align: props.align } : {}),
      });
      views.push(
        h.li.attr("data-node-index", "-1").children(...(inner.views as [])),
      );
    } else {
      const inner = renderChildren(
        h,
        (child.props as FlowListProps<M>).children,
        orientation,
        scope,
      );
      tree.push({ kind: "list", children: inner.tree });
      views.push(
        h.ul.class(listClasses(orientation)).children(...(inner.views as [])),
      );
    }
  }
  return { views, tree };
};

const MARKER_PATH =
  "M 0,1.5 Q 0,0 1.5,0 Q 3.5,1 5.8,3.2 Q 6.5,4 5.8,4.8 Q 3.5,7 1.5,8 Q 0,8 0,6.5 Z";

/**
 * Flow - Components for visualizing workflows and data flows.
 *
 * @example
 * ```ts
 * Flow(h, {
 *   children: [
 *     Flow.Node(h, { children: "Step 1" }),
 *     Flow.Parallel(h, {
 *       children: [Flow.Node(h, { children: "Branch A" }), Flow.Node(h, { children: "Branch B" })],
 *     }),
 *     Flow.Node(h, { children: "Step 2" }),
 *   ],
 * })
 * ```
 */
const FlowDiagram = <M>(h: Html.H<M>, props: FlowDiagramProps<M> = {}) => {
  const orientation = props.orientation ?? "horizontal";
  const canvas = props.canvas ?? true;
  const align = props.align ?? "start";
  const padding = {
    x: props.padding?.x ?? DEFAULT_PADDING.x,
    y: props.padding?.y ?? DEFAULT_PADDING.y,
  };
  const prefix = props.key !== undefined ? `${props.key}-` : "";
  const scope: Scope = { prefix, count: 0, disabled: [] };
  const { views, tree } = renderChildren(h, props.children, orientation, scope);
  const markerId = h.id(`${prefix}flow-marker`);
  const onOverflowChange = props.onOverflowChange;

  return h.div
    .class(cn("group isolate grow overflow-hidden", props.className))
    .style({
      padding: `${padding.y}px ${padding.x}px`,
    })
    .onMount(
      LayoutFlow({
        orientation,
        align,
        canvas,
        padX: padding.x,
        padY: padding.y,
        tree: { kind: "list", children: tree } as never,
        disabled: scope.disabled,
      }).pipe(
        Mount.map((overflow) => onOverflowChange?.(overflow) ?? Component.noop),
      ),
    )
    .children(
      h.div
        .attr("data-testid", "flow-contents")
        .class("relative mx-auto")
        .style({ transform: "none" })
        .children(
          h.ul.class(listClasses(orientation)).children(...(views as [])),
          h.div.class("pointer-events-none absolute inset-0").children(
            (h.svg as any)
              .attrs({
                width: "100%",
                height: "100%",
                overflow: "visible",
                "aria-hidden": "true",
                class: "overflow-visible text-kumo-placeholder",
              })
              .children(
                (h as any).defs.children(
                  (h as any).marker
                    .attrs({
                      id: markerId,
                      markerWidth: "8",
                      markerHeight: "8",
                      refX: "0",
                      refY: "4",
                      orient: "auto",
                      markerUnits: "userSpaceOnUse",
                    })
                    .children(
                      (h as any).path.attrs({
                        d: MARKER_PATH,
                        fill: "currentColor",
                        stroke: "none",
                      }),
                    ),
                ),
              ),
          ),
        ),
    );
};

const FlowNode = <M>(_h: Html.H<M>, props: FlowNodeProps<M> = {}) =>
  new FlowPart<M>("node", props);
const FlowParallelNode = <M>(_h: Html.H<M>, props: FlowParallelProps<M>) =>
  new FlowPart<M>("parallel", props);
const FlowNodeList = <M>(_h: Html.H<M>, props: FlowListProps<M>) =>
  new FlowPart<M>("list", props);

export const Flow = Object.assign(FlowDiagram, {
  Node: FlowNode,
  Parallel: FlowParallelNode,
  List: FlowNodeList,
  Anchor: FlowAnchor,
});
