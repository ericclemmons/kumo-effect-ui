// Port of kumo-docs-astro/src/components/demos/LayerCardFilterMockupDemo.tsx.
import { Badge, Input, LayerCard, Tabs } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const ORIGINS = [
  { origin: "challenges.cloudflare.com", s2xx: 1, s4xx: 0, duration: "95.4ms" },
  { origin: "Unknown", s2xx: 19, s4xx: 7, duration: "463.7ms" },
  { origin: "api.example.com", s2xx: 42, s4xx: 3, duration: "128.1ms" },
];

const FilterMessage = UiSchema.TaggedEnum({
  PickedFilter: { filter: Schema.String },
  ChangedSearch: { search: Schema.String },
});

const FilterSubrequests = Html.component({
  name: "LayerCardFilterSubrequestsDemo",
  model: Schema.Struct({ filter: Schema.String, search: Schema.String }),
  message: FilterMessage,
}).make({
  init: () => ({ filter: "all", search: "" }),
  update: {
    PickedFilter: ($, { filter }) => $.evolve({ filter }),
    ChangedSearch: ($, { search }) => $.evolve({ search }),
  },
  view: (h, { filter, search }) => {
    const filtered = ORIGINS.filter((o) => {
      if (filter === "2xx" && o.s2xx === 0) return false;
      if (filter === "4xx" && o.s4xx === 0) return false;
      if (search && !o.origin.toLowerCase().includes(search.toLowerCase()))
        return false;
      return true;
    });
    return LayerCard(h, {
      className: "w-full max-w-[540px]",
      children: [
        LayerCard.Secondary(h, { children: "Subrequests" }),
        LayerCard.Primary(h, {
          children: [
            h.div.class("mb-2 flex items-center gap-3").children(
              Input(h, {
                size: "sm",
                placeholder: "Filter origins…",
                "aria-label": "Filter origins",
                value: search,
                onChange: ({ value }) =>
                  FilterMessage.ChangedSearch({ search: value }),
                className: "min-w-0 flex-1",
              }),
              Tabs(h, {
                variant: "segmented",
                size: "sm",
                className: "shrink-0",
                tabs: [
                  { value: "all", label: "All" },
                  { value: "2xx", label: "2xx" },
                  { value: "3xx", label: "3xx" },
                  { value: "4xx", label: "4xx" },
                  { value: "5xx", label: "5xx" },
                ],
                value: filter,
                onValueChange: (value) =>
                  FilterMessage.PickedFilter({ filter: value }),
              }),
            ),
            h.div.class("-mx-1 text-sm").children(
              h.div
                .class(
                  "grid grid-cols-[1fr_auto_auto] gap-x-4 border-b border-kumo-fill px-1 pb-2 text-xs font-medium text-kumo-subtle",
                )
                .children(
                  h.span.children("Origin"),
                  h.span.class("w-28 text-right").children("Requests"),
                  h.span.class("w-20 text-right").children("Duration"),
                ),
              ...filtered.map((row, i) =>
                h.div
                  .key(row.origin)
                  .class(
                    `grid grid-cols-[1fr_auto_auto] items-center gap-x-4 px-1 py-2.5 ${i < filtered.length - 1 ? "border-b border-kumo-hairline" : ""}`,
                  )
                  .children(
                    h.span
                      .class("truncate font-medium text-kumo-default")
                      .children(row.origin),
                    h.div
                      .class("flex w-28 items-center justify-end gap-1.5")
                      .children(
                        row.s2xx > 0 &&
                          Badge(h, {
                            variant: "success",
                            children: `2xx ${row.s2xx}`,
                          }),
                        row.s4xx > 0 &&
                          Badge(h, {
                            variant: "error",
                            children: `4xx ${row.s4xx}`,
                          }),
                      ),
                    h.span
                      .class("w-20 text-right text-kumo-subtle")
                      .children(row.duration),
                  ),
              ),
            ),
            h.div
              .class(
                "-mx-1 border-t border-kumo-fill pt-2 text-xs text-kumo-subtle",
              )
              // React's JSX text and expressions are separate text nodes.
              .children(
                "Showing ",
                String(filtered.length),
                " of ",
                String(ORIGINS.length),
              ),
          ],
        }),
      ],
    });
  },
});

/** Subrequests card with inline filter toolbar inside Primary. */
export const LayerCardFilterSubrequestsDemo = <M>(h: Html.H<M>) =>
  (FilterSubrequests as any)(h, {});
