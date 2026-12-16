import type { Html } from "effect/ui/html";
import { HomeGrid } from "../home/HomeGrid.ts";
import { Header } from "../layouts/layouts.ts";

/** Port of `index.astro`. */
export const HomePage = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col")
    .children(
      Header(h),
      h.main
        .class("flex grow flex-col lg:pr-12")
        .children(
          h.div
            .class("mx-auto w-full grow lg:border-r lg:border-kumo-hairline")
            .children(HomeGrid(h)),
        ),
    );
