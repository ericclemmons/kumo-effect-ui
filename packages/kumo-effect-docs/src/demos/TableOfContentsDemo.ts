// Port of kumo-docs-astro/src/components/demos/TableOfContentsDemo.tsx.
import { TableOfContents } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const headings = [
  "Introduction",
  "Installation",
  "Usage",
  "API Reference",
  "Examples",
];

const wrapper = <M>(h: Html.H<M>, ...children: Array<any>) =>
  h.div.class("min-w-48").children(...children);

const titled = <M>(h: Html.H<M>, items: Array<any>, title = true) =>
  TableOfContents(h, {
    children: [
      title && TableOfContents.Title(h, { children: "On this page" }),
      TableOfContents.List(h, { children: items }),
    ],
  });

export const TableOfContentsBasicDemo = <M>(h: Html.H<M>) =>
  wrapper(
    h,
    titled(
      h,
      headings.map((text) =>
        TableOfContents.Item(h, {
          active: text === "Usage",
          className: "cursor-pointer",
          children: text,
        }),
      ),
    ),
  );

const PickMessage = UiSchema.TaggedEnum({ Picked: { text: Schema.String } });

const Interactive = Html.component({
  name: "TableOfContentsInteractiveDemo",
  model: Schema.Struct({ active: Schema.String }),
  message: PickMessage,
}).make({
  init: () => ({ active: "Introduction" }),
  update: { Picked: ($, { text }) => $.evolve({ active: text }) },
  view: (h, { active }) =>
    wrapper(
      h,
      titled(
        h,
        headings.map((text) =>
          TableOfContents.Item(h, {
            active: text === active,
            onClick: PickMessage.Picked({ text }),
            className: "cursor-pointer",
            children: text,
          }),
        ),
      ),
    ),
});

export const TableOfContentsInteractiveDemo = <M>(h: Html.H<M>) =>
  (Interactive as any)(h, {});

export const TableOfContentsNoActiveDemo = <M>(h: Html.H<M>) =>
  wrapper(
    h,
    titled(
      h,
      headings.map((text) =>
        TableOfContents.Item(h, {
          className: "cursor-pointer",
          children: text,
        }),
      ),
    ),
  );

/** Shows both group modes: clickable group labels (with `href`) and plain title labels (without `href`). */
export const TableOfContentsGroupDemo = <M>(h: Html.H<M>) => {
  const item = (text: string) =>
    TableOfContents.Item(h, { className: "cursor-pointer", children: text });
  return wrapper(
    h,
    titled(h, [
      TableOfContents.Item(h, {
        active: true,
        className: "cursor-pointer",
        children: "Overview",
      }),
      TableOfContents.Group(h, {
        label: "Examples",
        href: "#examples-demo",
        children: [item("Basic example"), item("Advanced example")],
      }),
      TableOfContents.Group(h, {
        label: "Getting Started",
        children: [item("Installation"), item("Configuration")],
      }),
      TableOfContents.Group(h, {
        label: "API",
        href: "#api-demo",
        children: [item("Props"), item("Events")],
      }),
    ]),
  );
};

export const TableOfContentsWithoutTitleDemo = <M>(h: Html.H<M>) =>
  wrapper(
    h,
    titled(
      h,
      headings.slice(0, 3).map((text) =>
        TableOfContents.Item(h, {
          active: text === "Introduction",
          className: "cursor-pointer",
          children: text,
        }),
      ),
      false,
    ),
  );

const scrollspySections = [
  { id: "scrollspy-demo-overview", title: "Overview" },
  { id: "scrollspy-demo-install", title: "Installation" },
  { id: "scrollspy-demo-usage", title: "Usage" },
  { id: "scrollspy-demo-api", title: "API" },
];

const Scrollspy = Html.component({
  name: "TableOfContentsScrollspyDemo",
  model: Schema.Struct({ active: Schema.String }),
  message: PickMessage,
}).make({
  init: () => ({ active: scrollspySections[0]!.id }),
  update: { Picked: ($, { text }) => $.evolve({ active: text }) },
  view: (h, { active }) =>
    h.div.class("flex w-full max-w-xl gap-6").children(
      h.div.class("min-w-40").children(
        titled(
          h,
          scrollspySections.map((section) =>
            // TODO(table-of-contents): React tracks the scroll position with
            // `useTableOfContentsActiveId` and renders each item as a
            // `<button>` through `render`; kumo-effect has neither, so the
            // item links to its section and clicking marks it active.
            TableOfContents.Item(h, {
              href: `#${section.id}`,
              active: active === section.id,
              onClick: PickMessage.Picked({ text: section.id }),
              children: section.title,
            }),
          ),
        ),
      ),
      h.div
        .class(
          "h-64 flex-1 overflow-y-auto rounded-lg border border-kumo-hairline p-4",
        )
        .children(
          ...scrollspySections.map((section) =>
            h.section
              .key(section.id)
              .children(
                h.h4
                  .id(section.id)
                  .class("mb-2 scroll-mt-2 text-sm font-semibold")
                  .children(section.title),
                h.p
                  .class("mb-6 text-sm text-kumo-subtle")
                  .children(
                    `Scrollable placeholder copy for the ${section.title} section. `.repeat(
                      6,
                    ),
                  ),
              ),
          ),
          h.div.class("h-40"),
        ),
    ),
});

/**
 * Live scroll tracking via `useTableOfContentsActiveId`, scoped to a custom
 * scroll container through the `root` option.
 */
export const TableOfContentsScrollspyDemo = <M>(h: Html.H<M>) =>
  (Scrollspy as any)(h, {});

const RenderProp = Html.component({
  name: "TableOfContentsRenderPropDemo",
  model: Schema.Struct({ clicked: Schema.String }),
  message: PickMessage,
}).make({
  init: () => ({ clicked: "" }),
  update: { Picked: ($, { text }) => $.evolve({ clicked: text }) },
  view: (h, { clicked }) =>
    wrapper(
      h,
      h.div.class("space-y-3").children(
        titled(
          h,
          ["Introduction", "Installation", "Usage"].map((text) =>
            // TODO(table-of-contents): React passes `render={<button />}`;
            // kumo-effect's Item always renders an `<a>`.
            TableOfContents.Item(h, {
              onClick: PickMessage.Picked({ text }),
              active: text === "Introduction",
              children: text,
            }),
          ),
          false,
        ),
        clicked &&
          h.p.class("text-xs text-kumo-subtle").children("Clicked: ", clicked),
      ),
    ),
});

/** Demonstrates using the `render` prop with a custom link component. */
export const TableOfContentsRenderPropDemo = <M>(h: Html.H<M>) =>
  (RenderProp as any)(h, {});
