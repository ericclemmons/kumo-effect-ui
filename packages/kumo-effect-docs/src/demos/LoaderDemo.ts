import { Loader } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const LoaderBasicDemo = <M>(h: Html.H<M>) => Loader(h);

export const LoaderSizesDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex items-center gap-4")
    .children(
      Loader(h, { size: "sm" }),
      Loader(h, { size: "base" }),
      Loader(h, { size: "lg" }),
    );

export const LoaderCustomSizeDemo = <M>(h: Html.H<M>) =>
  Loader(h, { size: 24 });

/** Shows how to change the loader color using className */
export const LoaderCustomColorDemo = <M>(h: Html.H<M>) =>
  Loader(h, { className: "text-kumo-subtle" });
