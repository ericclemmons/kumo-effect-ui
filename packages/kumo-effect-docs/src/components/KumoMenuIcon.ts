import { cn } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";

// [d, hovered classes, transition delay], in source order.
const CLIPPED_PATHS: ReadonlyArray<readonly [string, string, string]> = [
  [
    "M13.7998 57.96H93.2398V65.04H13.7998V57.96Z",
    "-translate-y-[33px] scale-y-[0.01]",
    "0.05s",
  ],
  [
    "M0 73.5601H107.28V80.7601H0V73.5601Z",
    "-translate-y-12px scale-y-[0.01]",
    "0.1s",
  ],
  [
    "M33.0002 75.2402L43.5602 77.1602C41.0802 81.0802 38.3202 85.1202 35.2802 89.2802C32.3202 93.3602 29.5202 96.8802 26.8802 99.8402L19.2002 97.5602C20.8802 95.5602 22.5602 93.2402 24.2402 90.6002C26.0002 87.9602 27.6402 85.3202 29.1602 82.6802C30.6802 79.9602 31.9602 77.4802 33.0002 75.2402Z",
    "-translate-y-[51px] scale-y-[0.01]",
    "0.15s",
  ],
  [
    "M6.6001 94.92C13.3201 94.76 21.2001 94.6 30.2401 94.44C39.3601 94.28 49.0401 94.08 59.2801 93.84C69.6001 93.52 79.8801 93.24 90.1201 93L89.7601 100.2C79.8401 100.52 69.8401 100.88 59.7601 101.28C49.6801 101.68 40.1601 102 31.2001 102.24C22.2401 102.48 14.3201 102.72 7.4401 102.96L6.6001 94.92Z",
    "-translate-y-[70px] scale-y-[0.01]",
    "0.2s",
  ],
  [
    "M9.35986 0H97.7999V7.2H9.35986V0Z",
    "translate-y-[25px] scale-y-[0.01]",
    "0s",
  ],
  [
    "M17.1602 30.2402H42.6002V36.4802H17.1602V30.2402Z",
    "-translate-y-[5px] scale-y-[0.01]",
    "0.05s",
  ],
  [
    "M14.6401 44.04H42.4801V50.28H14.6401V44.04Z",
    "-translate-y-[19px] scale-y-[0.01]",
    "0.1s",
  ],
  [
    "M63.96 44.04H93V50.28H63.96V44.04Z",
    "-translate-y-[19px] scale-y-[0.01]",
    "0.1s",
  ],
  [
    "M63.96 30.2402H89.76V36.4802H63.96V30.2402Z",
    "-translate-y-[5px] scale-y-[0.01]",
    "0.05s",
  ],
  [
    "M2.75977 15.8398H104.64V41.7598H96.2398V22.9198H10.9198V41.7598H2.75977V15.8398Z",
    "translate-y-[9px] scale-y-[0.01]",
    "0.02s",
  ],
  [
    "M104.64 15.8398H2.75977V22.9198H10.9198H96.2398H104.64V15.8398Z",
    "translate-y-[9px] scale-y-[0.01]",
    "0.02s",
  ],
  [
    "M66.3599 84.6001L73.9199 80.6401C77.1999 82.6401 80.5999 84.9201 84.1199 87.4801C87.7199 90.0401 91.0799 92.6402 94.1999 95.2802C97.3199 97.8402 99.8799 100.2 101.88 102.36L93.8399 106.68C91.9999 104.52 89.5599 102.12 86.5199 99.4801C83.4799 96.9201 80.1999 94.3201 76.6799 91.6801C73.1599 89.0401 69.7199 86.6801 66.3599 84.6001Z",
    "-translate-y-[60px] scale-y-[0.01]",
    "0.25s",
  ],
];

// [x, y, width, hovered classes, resting classes]
const LINES: ReadonlyArray<readonly [string, string, string, string, string]> =
  [
    [
      "9.64014",
      "0.120117",
      "88",
      "h-[6px] translate-x-[0.36px] translate-y-[24.88px]",
      "h-[7px]",
    ],
    [
      "2.64014",
      "16.1201",
      "102",
      "h-[6px] translate-x-[7.36px] translate-y-[30.88px] scale-x-[0.863]",
      "h-[9px]",
    ],
    [
      "13.6401",
      "58.1201",
      "79",
      "h-[6px] -translate-x-[3.64px] -translate-y-[11.12px] scale-x-[1.114] opacity-0",
      "h-[6px] opacity-100",
    ],
    [
      "0.640137",
      "74.1201",
      "106",
      "h-[6px] translate-x-[9.36px] -translate-y-[5.12px] scale-x-[0.83]",
      "h-[6px]",
    ],
  ];

export const KumoMenuIconMessage = UiSchema.TaggedEnum({
  EnteredPointer: {},
  LeftPointer: {},
});

/** The Kumo logo that morphs from a hamburger on hover. Port of `KumoMenuIcon.tsx`. */
export const KumoMenuIcon = Html.component({
  name: "KumoMenuIcon",
  props: Schema.Struct({ className: Schema.optional(Schema.String) }),
  model: Schema.Struct({ hovered: Schema.Boolean }),
  message: KumoMenuIconMessage,
}).make({
  init: () => ({ hovered: false }),
  update: {
    EnteredPointer: ($) => $.evolve({ hovered: true }),
    LeftPointer: ($) => $.evolve({ hovered: false }),
  },
  view: (h, { hovered }) =>
    h.div
      .class(
        cn(
          "h-[19.8px] w-[20px] cursor-pointer overflow-visible",
          h.props.className,
        ),
      )
      .on("pointerenter", KumoMenuIconMessage.EnteredPointer())
      .on("pointerleave", KumoMenuIconMessage.LeftPointer())
      .children(
        h.svg
          .attrs({
            viewBox: "0 0 108 107",
            fill: "none",
            xmlns: "http://www.w3.org/2000/svg",
          })
          .class("h-full w-full")
          .children(
            h.el("defs").children(
              h
                .el("clipPath")
                .attrs({ id: "contentClip" })
                .children(
                  h
                    .el("rect")
                    .attrs({ x: "0", y: "25", width: "108", height: "82" }),
                ),
            ),
            h.path
              .class(
                cn(
                  "origin-center-top transition-all duration-800",
                  hovered
                    ? "translate-y-[22px] scale-y-0 opacity-0"
                    : "translate-y-0 scale-y-100 opacity-100",
                ),
              )
              .attr(
                "style",
                `transition-timing-function:${EASE};transition-delay:0.03s`,
              )
              .attrs({
                d: "M48.8398 2.75977H57.5998V52.9198H48.8398V2.75977Z",
                fill: "currentColor",
              }),
            h
              .el("g")
              .attrs({ "clip-path": "url(#contentClip)" })
              .children(
                ...CLIPPED_PATHS.map(([d, hoveredClasses, delay]) =>
                  h.path
                    .class(
                      cn(
                        "origin-center-top transition-all duration-800",
                        hovered ? hoveredClasses : "translate-y-0 scale-y-100",
                      ),
                    )
                    .attr(
                      "style",
                      `transition-timing-function:${EASE};transition-delay:${delay}`,
                    )
                    .attrs({ d, fill: "currentColor" }),
                ),
              ),
            ...LINES.map(([x, y, width, hoveredClasses, resting]) =>
              h
                .el("rect")
                .attr(
                  "class",
                  cn(
                    "origin-left-center transition-all duration-800",
                    hovered ? hoveredClasses : resting,
                  ),
                )
                .attr("style", `transition-timing-function:${EASE}`)
                .attrs({ x, y, width, fill: "currentColor" }),
            ),
          ),
      ),
});
