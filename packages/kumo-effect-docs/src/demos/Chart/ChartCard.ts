// Port of kumo-docs-astro/src/components/demos/Chart/ChartCard.astro.
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export interface ChartCardProps<M> {
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly children?: View.Children<M> | undefined;
}

export const ChartCard = <M>(
  h: Html.H<M>,
  { title, description, href, children }: ChartCardProps<M>,
) =>
  h.div
    .class("rounded-lg border border-kumo-hairline bg-kumo-elevated")
    .children(
      h.div
        .class("p-4")
        .children(
          h.div.class("text-kumo-default").children(title),
          h.div.class("mt-1 text-sm text-kumo-subtle").children(description),
          h.div
            .class("mt-4")
            .children(
              h.a
                .attr("href", href)
                .class(
                  "inline-flex items-center justify-center rounded-md border border-kumo-hairline bg-kumo-control px-3 py-1.5 text-sm font-medium text-kumo-default transition-colors hover:bg-kumo-recessed",
                )
                .children("Learn more"),
            ),
        ),
      h.div
        .class("border-kumo-hairline border-t bg-kumo-base p-2")
        .children(children ?? []),
    );
