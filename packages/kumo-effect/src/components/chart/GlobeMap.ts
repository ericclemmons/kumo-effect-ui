// GlobeMap re-renders its SVG paths from the rotation on every change, as
// Kumo's React `GlobeMap.tsx` does through state, so it's an `Html.component`
// whose Model holds the rotation and the tooltip, and whose view is the same
// markup computed with the same d3-geo math. React's pointer, keyboard, focus
// and auto-rotation handlers need the DOM (pointer capture, bounding boxes,
// IntersectionObserver, requestAnimationFrame), so a stream mount on the root
// `<div>` runs that code verbatim and reports each rotation and tooltip
// change as a message. The mount owns the live rotation, like React's
// `rotationRef`; the Model mirrors it for the view.
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { ChartPalette } from "./Color.ts";
import { isCanonicalLand } from "./globe-land-mask.ts";

export interface GlobeMapMarker {
  /** Longitude in decimal degrees. */
  longitude: number;
  /** Latitude in decimal degrees. */
  latitude: number;
  /** Primary tooltip label. */
  name: string;
  /** Optional secondary tooltip text. */
  description?: string;
  /** Marker fill. Overrides `markerColor`. */
  color?: string;
  /** Marker radius in view-box pixels. Overrides `markerRadius`. */
  radius?: number;
}

export interface GlobeMapProps<M> {
  /** Stroke color for the hatched land. Defaults to the neutral Kumo map area color. */
  landColor?: string | undefined;
  /** Spacing between land hatch lines in view-box pixels. Default: `10`. */
  landHatchSpacing?: number | undefined;
  /** Fill behind the land and graticule. Default: the Kumo base surface. */
  oceanColor?: string | undefined;
  /** Geographic points drawn above the land. Points fade at the horizon and back-facing points are hidden. */
  markers?: ReadonlyArray<GlobeMapMarker> | undefined;
  /** Default marker fill. Defaults to the Kumo chart blue. */
  markerColor?: string | undefined;
  /** Default marker radius in view-box pixels. Default: `7`. */
  markerRadius?: number | undefined;
  /** Called when a visible marker is clicked. Returns the message to send. */
  onMarkerClick?: ((marker: GlobeMapMarker) => M | undefined) | undefined;
  /** Initial globe rotation as `[longitude, latitude, roll]`. */
  defaultRotation?: [number, number, number] | undefined;
  /** Allow pointer dragging to rotate the globe. Default: `true`. */
  draggable?: boolean | undefined;
  /** Continuously rotate the globe horizontally. Default: `false`. */
  autoRotate?: boolean | undefined;
  /** Horizontal auto-rotation speed in degrees per second. Default: `4`. */
  autoRotateSpeed?: number | undefined;
  /** Draw latitude and longitude guides. Default: `false`. */
  showGraticule?: boolean | undefined;
  /** Show the Kumo-styled marker tooltip. Default: `true`. */
  showTooltip?: boolean | undefined;
  /** Called after pointer or keyboard interaction changes the globe rotation. Returns the message to send. */
  onUserRotationChange?:
    | ((rotation: [number, number, number]) => M | undefined)
    | undefined;
  /** Accessible label for the visualization. Default: `"Interactive globe map"`. */
  "aria-label"?: string | undefined;
  /** Fixed component height. Otherwise the globe uses a square aspect ratio. */
  height?: number | undefined;
  className?: string | undefined;
  isDarkMode?: boolean | undefined;
  /** The instance's key among its siblings, when a view renders more than one GlobeMap. */
  key?: string | undefined;
}

type Rotation = [number, number, number];

const GLOBE_VIEWBOX_SIZE = 640;
const GLOBE_PADDING = 18;
const GLOBE_RADIUS = GLOBE_VIEWBOX_SIZE / 2 - GLOBE_PADDING;
const MARKER_EDGE_FADE_DISTANCE = 24;
const AUTO_ROTATE_INTERVAL = 1000 / 30;

function finiteNumber(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function normalizeRotation(
  rotation: readonly [number, number, number],
): Rotation {
  return [
    finiteNumber(rotation[0], -10),
    Math.max(-90, Math.min(90, finiteNumber(rotation[1], -20))),
    finiteNumber(rotation[2], 0),
  ];
}

function createLandHatchPath(
  projection: ReturnType<typeof geoOrthographic>,
  spacing: number,
): string | undefined {
  if (spacing <= 0) return undefined;
  if (!projection.invert) return undefined;

  const commands: string[] = [];
  const sampleStep = 3;
  for (
    let offset = -GLOBE_VIEWBOX_SIZE;
    offset < GLOBE_VIEWBOX_SIZE * 2;
    offset += spacing
  ) {
    let drawing = false;
    for (let y = 0; y <= GLOBE_VIEWBOX_SIZE; y += sampleStep) {
      const x = y + offset;
      const coordinates =
        x >= 0 && x <= GLOBE_VIEWBOX_SIZE ? projection.invert?.([x, y]) : null;
      const onLand =
        coordinates != null && isCanonicalLand(coordinates[0], coordinates[1]);

      if (onLand && !drawing) {
        commands.push(`M${x.toFixed(1)},${y.toFixed(1)}`);
        drawing = true;
      } else if (onLand) {
        commands.push(`L${x.toFixed(1)},${y.toFixed(1)}`);
      } else {
        drawing = false;
      }
    }
  }
  return commands.join("") || undefined;
}

// React memoizes the hatch path on the projection, so a tooltip move doesn't
// recompute it. The view runs on every Model change, so keep the last one.
let lastHatch: { key: string; path: string | undefined } | undefined;
const landHatchPathFor = (
  projection: ReturnType<typeof geoOrthographic>,
  rotation: Rotation,
  spacing: number,
) => {
  const key = `${rotation.join(",")}|${spacing}`;
  if (lastHatch?.key !== key)
    lastHatch = { key, path: createLandHatchPath(projection, spacing) };
  return lastHatch.path;
};

const projectionFor = (rotation: Rotation) =>
  geoOrthographic()
    .translate([GLOBE_VIEWBOX_SIZE / 2, GLOBE_VIEWBOX_SIZE / 2])
    .scale(GLOBE_RADIUS)
    .clipAngle(90)
    .rotate(rotation);

const markerDetail = (marker: GlobeMapMarker) =>
  marker.description ??
  `${marker.latitude.toFixed(2)}, ${marker.longitude.toFixed(2)}`;

const MarkerSchema = Schema.Struct({
  longitude: Schema.Number,
  latitude: Schema.Number,
  name: Schema.String,
  description: Schema.optionalKey(Schema.String),
  color: Schema.optionalKey(Schema.String),
  radius: Schema.optionalKey(Schema.Number),
});

const RotationSchema = Schema.Tuple([
  Schema.Number,
  Schema.Number,
  Schema.Number,
]);

const GlobeMapComponentProps = Schema.Struct({
  landColor: Schema.optional(Schema.String),
  landHatchSpacing: Schema.optional(Schema.Number),
  oceanColor: Schema.optional(Schema.String),
  markers: Schema.optional(Schema.Array(MarkerSchema)),
  markerColor: Schema.optional(Schema.String),
  markerRadius: Schema.optional(Schema.Number),
  interactive: Schema.Boolean,
  defaultRotation: Schema.optional(RotationSchema),
  draggable: Schema.optional(Schema.Boolean),
  autoRotate: Schema.optional(Schema.Boolean),
  autoRotateSpeed: Schema.optional(Schema.Number),
  showGraticule: Schema.optional(Schema.Boolean),
  showTooltip: Schema.optional(Schema.Boolean),
  ariaLabel: Schema.optional(Schema.String),
  height: Schema.optional(Schema.Number),
  className: Schema.optional(Schema.String),
  isDarkMode: Schema.optional(Schema.Boolean),
});
type GlobeMapComponentProps = typeof GlobeMapComponentProps.Type;

const Tooltip = Schema.Struct({
  name: Schema.String,
  detail: Schema.String,
  x: Schema.Number,
  y: Schema.Number,
});

const GlobeMapMessage = UiSchema.TaggedEnum({
  Rotated: { rotation: RotationSchema, notify: Schema.Boolean },
  // `index` is the circle's position among the rendered markers.
  HoveredMarker: { index: Schema.Number, x: Schema.Number, y: Schema.Number },
  ClearedTooltip: {},
  ClickedMarker: { index: Schema.Number },
});
type GlobeMapMessage = typeof GlobeMapMessage.Type;

const GlobeMapEvents = UiSchema.TaggedEnum({
  // `index` is the marker's position in `markers`.
  ClickedMarker: { index: Schema.Number },
  ChangedRotation: { rotation: RotationSchema },
});

/** The indexes in `markers` of the markers on the visible side of the globe, in render order. */
const visibleMarkers = (props: GlobeMapComponentProps, rotation: Rotation) => {
  const projection = projectionFor(rotation);
  const center = projection.invert?.([
    GLOBE_VIEWBOX_SIZE / 2,
    GLOBE_VIEWBOX_SIZE / 2,
  ]);
  const visible: Array<{ index: number; position: [number, number] }> = [];
  (props.markers ?? []).forEach((marker, index) => {
    const position = projection([marker.longitude, marker.latitude]);
    const isVisible =
      center &&
      geoDistance(center, [marker.longitude, marker.latitude]) <= Math.PI / 2;
    if (!position || !isVisible) return;
    visible.push({ index, position });
  });
  return visible;
};

/**
 * Runs React's handlers on the GlobeMap's `<div>`: pointer drag, arrow keys,
 * marker hover, focus and click, and auto-rotation.
 */
const RunGlobe = Mount.makeStream(
  "RunGlobe",
  {
    args: {
      rotation: RotationSchema,
      draggable: Schema.Boolean,
      interactive: Schema.Boolean,
      autoRotate: Schema.Boolean,
      autoRotateSpeed: Schema.Number,
    },
  },
  (node: HTMLDivElement, initial, changes) =>
    Stream.callback<GlobeMapMessage>(
      Effect.fnUntraced(function* (queue) {
        let args = initial;
        const svg = node.querySelector<SVGSVGElement>(":scope > svg");
        if (!svg) return;
        const send = (message: GlobeMapMessage) =>
          Queue.offerUnsafe(queue, message);
        let rotationRef: Rotation = [...initial.rotation];
        let dragRef: {
          pointerId: number;
          x: number;
          y: number;
          rotation: Rotation;
        } | null = null;
        let isFocusedRef = false;
        let pointerMoveFrameRef: number | null = null;
        let pendingPointerMoveRef: {
          pointerId: number;
          x: number;
          y: number;
        } | null = null;

        const updateRotation = (nextRotation: Rotation, notify = false) => {
          rotationRef = nextRotation;
          send(GlobeMapMessage.Rotated({ rotation: nextRotation, notify }));
        };
        const markerOf = (target: EventTarget | null) =>
          target instanceof SVGCircleElement &&
          target.hasAttribute("data-globe-marker")
            ? target
            : null;
        const indexOf = (circle: SVGCircleElement) =>
          Array.prototype.indexOf.call(
            svg.querySelectorAll("[data-globe-marker]"),
            circle,
          );

        const moveTooltip = (event: PointerEvent, circle: SVGCircleElement) => {
          const bounds = circle.ownerSVGElement?.getBoundingClientRect();
          if (!bounds) return;
          send(
            GlobeMapMessage.HoveredMarker({
              index: indexOf(circle),
              x: event.clientX - bounds.left,
              y: event.clientY - bounds.top,
            }),
          );
        };

        const applyPointerMove = (pointerId: number, x: number, y: number) => {
          const drag = dragRef;
          if (!drag || drag.pointerId !== pointerId) return;
          const deltaX = x - drag.x;
          const deltaY = y - drag.y;
          updateRotation(
            [
              drag.rotation[0] + deltaX * 0.3,
              Math.max(-90, Math.min(90, drag.rotation[1] - deltaY * 0.3)),
              drag.rotation[2],
            ],
            true,
          );
        };
        const finishPointerDrag = (event: PointerEvent) => {
          if (dragRef?.pointerId !== event.pointerId) return;
          if (pointerMoveFrameRef !== null) {
            cancelAnimationFrame(pointerMoveFrameRef);
            pointerMoveFrameRef = null;
          }
          const pending = pendingPointerMoveRef;
          pendingPointerMoveRef = null;
          if (pending)
            applyPointerMove(pending.pointerId, pending.x, pending.y);
          dragRef = null;
          if (svg.hasPointerCapture?.(event.pointerId)) {
            svg.releasePointerCapture(event.pointerId);
          }
        };

        const controller = new AbortController();
        const { signal } = controller;
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            controller.abort();
            if (pointerMoveFrameRef !== null)
              cancelAnimationFrame(pointerMoveFrameRef);
          }),
        );

        node.addEventListener(
          "focusin",
          () => {
            isFocusedRef = true;
          },
          { signal },
        );
        node.addEventListener(
          "focusout",
          (event) => {
            if (!node.contains(event.relatedTarget as Node | null))
              isFocusedRef = false;
          },
          { signal },
        );

        svg.addEventListener(
          "pointerdown",
          (event) => {
            if (!args.draggable) return;
            if (event.isPrimary === false || event.button !== 0) return;
            if (
              event.target instanceof Element &&
              event.target.closest('[data-globe-marker-interactive="true"]')
            ) {
              return;
            }
            svg.setPointerCapture(event.pointerId);
            dragRef = {
              pointerId: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              rotation: rotationRef,
            };
            send(GlobeMapMessage.ClearedTooltip());
          },
          { signal },
        );
        svg.addEventListener(
          "pointermove",
          (event) => {
            const circle = markerOf(event.target);
            if (circle && !dragRef) moveTooltip(event, circle);
            const drag = dragRef;
            if (!drag || drag.pointerId !== event.pointerId) return;
            pendingPointerMoveRef = {
              pointerId: event.pointerId,
              x: event.clientX,
              y: event.clientY,
            };
            if (pointerMoveFrameRef !== null) return;
            pointerMoveFrameRef = requestAnimationFrame(() => {
              pointerMoveFrameRef = null;
              const pending = pendingPointerMoveRef;
              pendingPointerMoveRef = null;
              if (pending)
                applyPointerMove(pending.pointerId, pending.x, pending.y);
            });
          },
          { signal },
        );
        svg.addEventListener("pointerup", finishPointerDrag, { signal });
        svg.addEventListener("pointercancel", finishPointerDrag, { signal });
        svg.addEventListener(
          "lostpointercapture",
          (event) => {
            if (dragRef?.pointerId === event.pointerId) dragRef = null;
          },
          { signal },
        );
        // `pointerenter` and `pointerleave` don't bubble: a capturing listener
        // hears the markers', and the svg's own at its target.
        svg.addEventListener(
          "pointerenter",
          (event) => {
            const circle = markerOf(event.target);
            if (circle) moveTooltip(event, circle);
          },
          { signal, capture: true },
        );
        svg.addEventListener(
          "pointerleave",
          (event) => {
            if (markerOf(event.target)) send(GlobeMapMessage.ClearedTooltip());
            else if (event.target === svg && !dragRef)
              send(GlobeMapMessage.ClearedTooltip());
          },
          { signal, capture: true },
        );
        svg.addEventListener(
          "focusin",
          (event) => {
            const circle = markerOf(event.target);
            if (!circle) return;
            const svgBounds = circle.ownerSVGElement?.getBoundingClientRect();
            if (!svgBounds) return;
            const markerBounds = circle.getBoundingClientRect();
            send(
              GlobeMapMessage.HoveredMarker({
                index: indexOf(circle),
                x: markerBounds.left + markerBounds.width / 2 - svgBounds.left,
                y: markerBounds.top - svgBounds.top,
              }),
            );
          },
          { signal },
        );
        svg.addEventListener(
          "focusout",
          (event) => {
            if (markerOf(event.target)) send(GlobeMapMessage.ClearedTooltip());
          },
          { signal },
        );
        svg.addEventListener(
          "click",
          (event) => {
            const circle = markerOf(event.target);
            if (circle && args.interactive)
              send(GlobeMapMessage.ClickedMarker({ index: indexOf(circle) }));
          },
          { signal },
        );
        svg.addEventListener(
          "keydown",
          (event) => {
            const circle = markerOf(event.target);
            if (circle) {
              if (!args.interactive) return;
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              send(GlobeMapMessage.ClickedMarker({ index: indexOf(circle) }));
              return;
            }
            if (!args.draggable || event.target !== svg) return;
            if (
              event.key !== "ArrowLeft" &&
              event.key !== "ArrowRight" &&
              event.key !== "ArrowUp" &&
              event.key !== "ArrowDown"
            ) {
              return;
            }
            event.preventDefault();
            const [longitude, latitude, roll] = rotationRef;
            const nextRotation: Rotation =
              event.key === "ArrowLeft"
                ? [longitude - 10, latitude, roll]
                : event.key === "ArrowRight"
                  ? [longitude + 10, latitude, roll]
                  : event.key === "ArrowUp"
                    ? [longitude, Math.min(90, latitude + 10), roll]
                    : event.key === "ArrowDown"
                      ? [longitude, Math.max(-90, latitude - 10), roll]
                      : [longitude, latitude, roll];
            if (nextRotation[0] === longitude && nextRotation[1] === latitude) {
              return;
            }
            updateRotation(nextRotation, true);
          },
          { signal },
        );

        // React's auto-rotation effect, re-run when `autoRotate` or the speed changes.
        const startAutoRotate = () => {
          if (!args.autoRotate) return () => {};
          if (
            typeof matchMedia === "function" &&
            matchMedia("(prefers-reduced-motion: reduce)").matches
          ) {
            return () => {};
          }
          const speed = args.autoRotateSpeed;

          let frame: number | null = null;
          let previousTime: number | null = null;
          const rotate = (time: number) => {
            if (dragRef || isFocusedRef) {
              previousTime = time;
            } else if (
              previousTime !== null &&
              time - previousTime >= AUTO_ROTATE_INTERVAL
            ) {
              const deltaSeconds = Math.min((time - previousTime) / 1000, 0.1);
              const current = rotationRef;
              updateRotation([
                current[0] + speed * deltaSeconds,
                current[1],
                current[2],
              ]);
              previousTime = time;
            }
            if (previousTime === null) previousTime = time;
            frame = requestAnimationFrame(rotate);
          };
          const start = () => {
            if (frame === null) frame = requestAnimationFrame(rotate);
          };
          const stop = () => {
            if (frame !== null) cancelAnimationFrame(frame);
            frame = null;
            previousTime = null;
          };
          const observer =
            typeof IntersectionObserver === "undefined"
              ? null
              : new IntersectionObserver(([entry]) => {
                  if (entry?.isIntersecting) start();
                  else stop();
                });

          if (observer) observer.observe(svg);
          else start();
          return () => {
            observer?.disconnect();
            stop();
          };
        };
        let stopAutoRotate = startAutoRotate();
        yield* Effect.addFinalizer(() => Effect.sync(() => stopAutoRotate()));

        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const previous = args;
            args = next;
            if (
              next.autoRotate !== previous.autoRotate ||
              next.autoRotateSpeed !== previous.autoRotateSpeed
            ) {
              stopAutoRotate();
              stopAutoRotate = startAutoRotate();
            }
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

const GlobeMapComponent = Html.component({
  name: "GlobeMap",
  props: GlobeMapComponentProps,
  model: Schema.Struct({
    rotation: RotationSchema,
    tooltip: Schema.NullOr(Tooltip),
  }),
  message: GlobeMapMessage,
  events: GlobeMapEvents,
}).make({
  init: ($) => ({
    rotation: normalizeRotation($.props.defaultRotation ?? [-10, -20, 0]),
    tooltip: null,
  }),
  update: {
    Rotated: ($, { rotation, notify }) => {
      const next = $.evolve({ rotation });
      return notify
        ? next.emit(GlobeMapEvents.ChangedRotation({ rotation }))
        : next;
    },
    HoveredMarker: ($, { index, x, y }) => {
      if ($.props.showTooltip === false) return $.model;
      const visible = visibleMarkers($.props, [...$.model.rotation])[index];
      const marker = visible && $.props.markers?.[visible.index];
      if (!marker) return $.model;
      return $.evolve({
        tooltip: { name: marker.name, detail: markerDetail(marker), x, y },
      });
    },
    ClearedTooltip: ($) =>
      $.model.tooltip === null ? $.model : $.evolve({ tooltip: null }),
    ClickedMarker: ($, { index }) => {
      const visible = visibleMarkers($.props, [...$.model.rotation])[index];
      return visible
        ? $.emit(GlobeMapEvents.ClickedMarker({ index: visible.index }))
        : $.model;
    },
  },
  view: (h, model) => {
    const {
      landColor,
      landHatchSpacing = 10,
      oceanColor = "var(--color-kumo-base)",
      markers = [],
      markerColor,
      markerRadius = 7,
      interactive: isInteractive,
      draggable = true,
      autoRotate = false,
      autoRotateSpeed = 4,
      showGraticule = false,
      ariaLabel = "Interactive globe map",
      height,
      className,
      isDarkMode,
    } = h.props;
    const rotation: Rotation = [...model.rotation];
    const sphereClipId = h.id("sphere-clip");
    const instructionsId = h.id("instructions");

    const palette = ChartPalette.mapColors(isDarkMode);
    const resolvedLandColor = landColor ?? palette.area;
    const resolvedMarkerColor = markerColor ?? palette.bubble;
    const safeHatchSpacing = Math.max(3, finiteNumber(landHatchSpacing, 10));
    const safeMarkerRadius = Math.max(0, finiteNumber(markerRadius, 7));
    const safeAutoRotateSpeed = Math.max(
      -60,
      Math.min(60, finiteNumber(autoRotateSpeed, 4)),
    );
    const projection = projectionFor(rotation);
    const path = geoPath(projection);
    const spherePath = path({ type: "Sphere" }) ?? undefined;
    const graticulePath = showGraticule
      ? (path(geoGraticule10()) ?? undefined)
      : undefined;
    const landHatchPath = landHatchPathFor(
      projection,
      rotation,
      safeHatchSpacing,
    );

    return h.div
      .class(cn("relative w-full overflow-hidden", className))
      .style(
        (height === undefined
          ? { aspectRatio: "1" }
          : { height: `${height}px` }) as Html.Style,
      )
      .onMount(
        RunGlobe({
          rotation: model.rotation,
          draggable,
          interactive: isInteractive,
          autoRotate,
          autoRotateSpeed: safeAutoRotateSpeed,
        }),
      )
      .children(
        draggable
          ? h.span
              .attr("id", instructionsId)
              .class("sr-only")
              .children("Use the arrow keys to rotate the globe.")
          : null,
        h.svg
          .attrs({
            role: "group",
            "aria-label": ariaLabel,
            "aria-describedby": draggable ? instructionsId : undefined,
            tabindex: draggable ? "0" : undefined,
            viewBox: `0 0 ${GLOBE_VIEWBOX_SIZE} ${GLOBE_VIEWBOX_SIZE}`,
          })
          .class(
            cn(
              "block size-full touch-none select-none",
              draggable && "cursor-grab active:cursor-grabbing",
            ),
          )
          .children(
            h.defs(
              h.clipPath
                .attr("id", sphereClipId)
                .children(h.path.attr("d", spherePath)),
            ),
            h.path
              .attrs({ d: spherePath, fill: oceanColor, "stroke-width": "1.5" })
              .class("stroke-kumo-line"),
            showGraticule
              ? h.path
                  .attrs({
                    d: graticulePath,
                    fill: "none",
                    "stroke-width": "0.75",
                  })
                  .class("stroke-kumo-line")
              : null,
            h.path
              .attrs({
                "data-land-style": "hatched",
                d: landHatchPath,
                fill: "none",
                stroke: resolvedLandColor,
                "stroke-width": "1.25",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                "clip-path": `url(#${sphereClipId})`,
              })
              .class("pointer-events-none"),
            h.path
              .attrs({
                "data-globe-outline": "",
                d: spherePath,
                fill: "none",
                "stroke-width": "2",
              })
              .class("pointer-events-none stroke-kumo-line"),
            visibleMarkers(h.props, rotation).map(({ index, position }) => {
              const marker = markers[index]!;
              const detail = markerDetail(marker);
              const distanceFromCenter = Math.hypot(
                position[0] - GLOBE_VIEWBOX_SIZE / 2,
                position[1] - GLOBE_VIEWBOX_SIZE / 2,
              );
              const edgeOpacity = Math.max(
                0,
                Math.min(
                  1,
                  (GLOBE_RADIUS - distanceFromCenter) /
                    MARKER_EDGE_FADE_DISTANCE,
                ),
              );
              return h.circle
                .key(`${marker.name}-${index}`)
                .attrs({
                  cx: String(position[0]),
                  cy: String(position[1]),
                  r: String(
                    Math.max(
                      0,
                      finiteNumber(
                        marker.radius ?? safeMarkerRadius,
                        safeMarkerRadius,
                      ),
                    ),
                  ),
                  fill: marker.color ?? resolvedMarkerColor,
                  opacity: String(edgeOpacity),
                  "stroke-width": "2",
                  "data-globe-marker": "",
                  "data-globe-marker-interactive": String(isInteractive),
                  role: isInteractive ? "button" : undefined,
                  "aria-label": isInteractive
                    ? `${marker.name}: ${detail}`
                    : undefined,
                  "aria-hidden": isInteractive ? undefined : "true",
                  tabindex: isInteractive ? "0" : undefined,
                })
                .class("stroke-kumo-base transition-opacity outline-none");
            }),
          ),
        !isInteractive && markers.length > 0
          ? h.ul
              .class("sr-only")
              .attr("aria-label", `${ariaLabel} locations`)
              .children(
                markers.map((marker, index) =>
                  h.li
                    .key(`${marker.name}-${index}`)
                    .children(marker.name, ":", " ", markerDetail(marker)),
                ),
              )
          : null,
        model.tooltip
          ? h.div
              .attr("role", "tooltip")
              .class(
                "pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-full flex-col gap-0.5 rounded-lg border border-kumo-line bg-kumo-base px-2 py-1.5 text-xs text-kumo-default shadow-lg",
              )
              .style({
                left: `${model.tooltip.x}px`,
                top: `${model.tooltip.y - 8}px`,
              } as Html.Style)
              .children(
                h.strong(model.tooltip.name),
                h.span.class("text-kumo-subtle").children(model.tooltip.detail),
              )
          : null,
      );
  },
});

/**
 * GlobeMap — an SVG orthographic globe with hatched land and geographic
 * markers. Rendering is SVG-only and does not use WebGL.
 */
export const GlobeMap = <M>(h: Html.H<M>, props: GlobeMapProps<M>) => {
  const {
    onMarkerClick,
    onUserRotationChange,
    "aria-label": ariaLabel,
    key,
    markers,
    defaultRotation,
    ...rest
  } = props;
  const componentProps: Record<string, unknown> = {
    interactive: onMarkerClick !== undefined,
  };
  for (const [name, value] of Object.entries(rest))
    if (value !== undefined) componentProps[name] = value;
  if (ariaLabel !== undefined) componentProps.ariaLabel = ariaLabel;
  if (markers !== undefined) componentProps.markers = markers;
  if (defaultRotation !== undefined)
    componentProps.defaultRotation = defaultRotation;
  return GlobeMapComponent(h, {
    ...(key !== undefined ? { key } : {}),
    props: componentProps as GlobeMapComponentProps,
    onEmit: {
      ClickedMarker: ({ index }) => {
        const marker = markers?.[index];
        return marker && onMarkerClick ? onMarkerClick(marker) : undefined;
      },
      ChangedRotation: ({ rotation }) => onUserRotationChange?.([...rotation]),
    },
  });
};
