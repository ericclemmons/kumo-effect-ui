import { type Children, SkeletonLine } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const SkeletonLineDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex w-64 flex-col gap-3")
    .children(SkeletonLine(h), SkeletonLine(h), SkeletonLine(h));

export const SkeletonLineWidthDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex w-64 flex-col gap-3")
    .children(
      SkeletonLine(h, { minWidth: 80, maxWidth: 100 }),
      SkeletonLine(h, { minWidth: 60, maxWidth: 80 }),
      SkeletonLine(h, { minWidth: 40, maxWidth: 60 }),
    );

export const SkeletonLineSketchDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex w-64 flex-col gap-3")
    .children(
      SkeletonLine(h, { variant: "sketch" }),
      SkeletonLine(h, { variant: "sketch" }),
      SkeletonLine(h, { variant: "sketch" }),
    );

export const SkeletonLineSketchCardDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-64 rounded-lg p-4 ring ring-kumo-hairline").children(
    h.div.class("mb-4").children(
      SkeletonLine(h, {
        variant: "sketch",
        blockHeight: 16,
        minWidth: 40,
        maxWidth: 60,
      }),
    ),
    h.div
      .class("flex flex-col gap-3")
      .children(
        SkeletonLine(h, { variant: "sketch" }),
        SkeletonLine(h, { variant: "sketch" }),
        SkeletonLine(h, { variant: "sketch", minWidth: 50, maxWidth: 70 }),
      ),
    h.div.class("mt-6 flex gap-2").children(
      SkeletonLine(h, {
        variant: "sketch",
        minWidth: 100,
        maxWidth: 100,
        className: "h-9 w-24",
      }),
      SkeletonLine(h, {
        variant: "sketch",
        minWidth: 100,
        maxWidth: 100,
        className: "h-9 w-24",
      }),
    ),
  );

export const SkeletonLineHeightDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex w-64 flex-col gap-3")
    .children(
      SkeletonLine(h, { className: "h-2" }),
      SkeletonLine(h, { className: "h-4" }),
      SkeletonLine(h, { className: "h-6" }),
      SkeletonLine(h, { className: "h-8" }),
    );

const DemoWrapper = <M>(
  h: Html.H<M>,
  { label, children }: { label: string; children: Children<M> },
) =>
  h.div
    .class("relative")
    .children(
      h.div
        .class(
          "absolute top-0 right-full bottom-0 mr-2 flex items-center border-r-2 border-kumo-fill pr-2 text-sm",
        )
        .children(label),
      children,
    );

export const SkeletonLineBlockHeightDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex w-64 flex-col gap-1").children(
    DemoWrapper(h, {
      label: "32px",
      children: SkeletonLine(h, { blockHeight: 32 }),
    }),
    DemoWrapper(h, {
      label: "48px",
      children: SkeletonLine(h, { blockHeight: 48 }),
    }),
    DemoWrapper(h, {
      label: "64px",
      children: SkeletonLine(h, { blockHeight: 64 }),
    }),
  );

export const SkeletonLineCardDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-64 rounded-lg p-4 ring ring-kumo-hairline")
    .children(
      h.div
        .class("mb-4 h-4")
        .children(SkeletonLine(h, { minWidth: 40, maxWidth: 60 })),
      h.div
        .class("flex flex-col gap-2")
        .children(
          SkeletonLine(h),
          SkeletonLine(h),
          SkeletonLine(h, { minWidth: 50, maxWidth: 70 }),
        ),
    );
