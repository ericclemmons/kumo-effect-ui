import { cn } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Header } from "../layouts/layouts.ts";
import { NOT_FOUND_LOGO_PATHS } from "./notFoundLogo.ts";

export const notFoundTitle = "Page not found";
export const notFoundDescription =
  "This page isn't available. It may have moved, been renamed, or been removed.";

const ROW =
  "group/row flex flex-col w-full items-center h-full not-last:border-dashed not-last:border-x-0 not-last:border-t-0 not-last:border-b not-last:border-kumo-hairline";
const CORNERS =
  "group-not-last/row:[&::before,&::after]:absolute group-not-last/row:[&::before,&::after]:-bottom-1 group-not-last/row:[&::before,&::after]:size-1.75 group-not-last/row:[&::before,&::after]:rounded-[1.5px] group-not-last/row:[&::before,&::after]:z-10 group-not-last/row:[&::before,&::after]:ring-1 group-not-last/row:[&::before,&::after]:ring-kumo-line group-not-last/row:[&::before,&::after]:bg-kumo-canvas group-not-last/row:[&::before,&::after]:content-[''] group-not-last/row:after:-left-1 group-not-last/row:before:-right-1";

export const NotFoundLogoMessage = UiSchema.TaggedEnum({ ClickedLogo: {} });

/** The dashed Kumo logo; clicking reverses its animation (404.astro's script). */
const NotFoundLogo = Html.component({
  name: "NotFoundLogo",
  model: Schema.Struct({ reversed: Schema.Boolean }),
  message: NotFoundLogoMessage,
}).make({
  init: () => ({ reversed: false }),
  update: {
    ClickedLogo: ($) => $.evolve({ reversed: (reversed) => !reversed }),
  },
  view: (h, { reversed }) =>
    h.button
      .attrs({
        "aria-label": "Reverse logo animation",
        "aria-pressed": reversed ? "true" : "false",
        "data-not-found-logo-toggle": "",
        type: "button",
      })
      .class(cn("not-found-logo-button", reversed && "is-reversed"))
      .on("click", NotFoundLogoMessage.ClickedLogo())
      .children(
        h.svg
          .attrs({
            "aria-hidden": "true",
            fill: "none",
            focusable: "false",
            height: "120",
            viewBox: "0 0 16 16",
            width: "120",
            xmlns: "http://www.w3.org/2000/svg",
          } as Record<string, string>)
          .class("size-30 shrink-0 @2xl:size-42.5")
          .children(
            h
              .el("g")
              .attr("class", "text-kumo-inactive stroke-current")
              .attr(
                "transform",
                "matrix(0.6666666666666666 0 0 0.6666666666666666 -5.333333333333333 -5.333333333333333)",
              )
              .children(
                ...NOT_FOUND_LOGO_PATHS.map(
                  ([className, dasharray, width, d]) =>
                    h.path.class(className).attrs({
                      "stroke-dasharray": dasharray,
                      "stroke-linecap": "square",
                      "stroke-linejoin": "miter",
                      "stroke-width": width,
                      d,
                    }),
                ),
              ),
          ),
      ),
});

/** Port of `404.astro`. */
export const NotFoundPage = <M>(h: Html.H<M>) =>
  h.div
    .class("not-found-page flex flex-col")
    .children(
      Header(h),
      h.main
        .class("flex flex-1 flex-col lg:pr-12")
        .children(
          h.div
            .class(
              "mx-auto flex w-full flex-1 flex-col lg:border-r lg:border-kumo-hairline",
            )
            .children(
              h.div
                .class(
                  "flex flex-col w-full h-full items-center justify-center @container/wireframe",
                )
                .children(
                  h.div
                    .class(ROW)
                    .children(
                      h.div
                        .class(
                          "flex border-dashed border-x border-y-0 border-kumo-hairline @max-2xl:items-center @2xl:items-end h-full p-6 @2xl:p-14 relative w-[calc(100%-2rem)] @2xl:w-[calc(100%-4rem)] max-w-5xl py-4 @2xl:py-6",
                        )
                        .children(
                          h.div.class(
                            `flex justify-between w-full items-center ${CORNERS}`,
                          ),
                        ),
                    ),
                  h.div
                    .class(ROW)
                    .children(
                      h.div
                        .class(
                          "flex border-dashed border-x border-y-0 border-kumo-hairline items-center h-full p-8 @2xl:p-12 relative w-[calc(100%-2rem)] @2xl:w-[calc(100%-4rem)] max-w-5xl gap-6 @2xl:gap-4 @2xl:flex-row flex-col",
                        )
                        .children(
                          h.div
                            .class(
                              `order-1 flex w-full flex-col gap-2 text-center @2xl:order-0 @2xl:gap-3 @2xl:text-left ${CORNERS}`,
                            )
                            .children(
                              h.h1
                                .class(
                                  "text-2xl font-semibold text-kumo-default @2xl:text-3xl",
                                )
                                .children(notFoundTitle),
                              h.p
                                .class(
                                  "max-w-prose text-lg leading-relaxed text-kumo-subtle",
                                )
                                .children(notFoundDescription),
                            ),
                          h.div
                            .class(
                              "flex w-full items-center justify-center @2xl:justify-end",
                            )
                            .children(NotFoundLogo(h, {})),
                        ),
                    ),
                  h.div
                    .class(ROW)
                    .children(
                      h.div
                        .class(
                          "flex border-dashed border-x border-y-0 border-kumo-hairline items-center h-full p-6 @2xl:p-14 relative w-[calc(100%-2rem)] @2xl:w-[calc(100%-4rem)] max-w-5xl py-2",
                        )
                        .children(h.div.class(CORNERS)),
                    ),
                ),
            ),
        ),
    );
