// Port of kumo-docs-astro/src/components/demos/TableOfContentsDemo.tsx.
import { TableOfContents } from "@kumo-effect/kumo";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const headings = [
  { text: "Introduction" },
  { text: "Installation" },
  { text: "Usage" },
  { text: "API Reference" },
  { text: "Examples" },
];

const DemoWrapper = <M>(h: Html.H<M>, child: unknown) =>
  h.div.class("min-w-48").children(child as any);

const title = <M>(h: Html.H<M>) =>
  TableOfContents.Title(h, { children: "On this page" });

export const TableOfContentsBasicDemo = <M>(h: Html.H<M>) =>
  DemoWrapper(
    h,
    TableOfContents(h, {
      children: [
        title(h),
        TableOfContents.List(h, {
          children: headings.map((heading) =>
            TableOfContents.Item(h, {
              active: heading.text === "Usage",
              className: "cursor-pointer",
              children: heading.text,
            }).key(heading.text),
          ),
        }),
      ],
    }),
  );

const InteractiveMessage = UiSchema.TaggedEnum({
  ClickedItem: { text: Schema.String },
});

const TableOfContentsInteractive = Html.component({
  name: "TableOfContentsInteractiveDemo",
  model: Schema.Struct({ active: Schema.String }),
  message: InteractiveMessage,
}).make({
  init: () => ({ active: "Introduction" }),
  update: { ClickedItem: ($, { text }) => $.evolve({ active: text }) },
  view: (h, model) =>
    DemoWrapper(
      h,
      TableOfContents(h, {
        children: [
          title(h),
          TableOfContents.List(h, {
            children: headings.map((heading) =>
              TableOfContents.Item(h, {
                active: heading.text === model.active,
                onClick: InteractiveMessage.ClickedItem({ text: heading.text }),
                className: "cursor-pointer",
                children: heading.text,
              }).key(heading.text),
            ),
          }),
        ],
      }),
    ),
});

export const TableOfContentsInteractiveDemo = <M>(h: Html.H<M>, key?: string) =>
  TableOfContentsInteractive(h, key === undefined ? {} : { key });

export const TableOfContentsNoActiveDemo = <M>(h: Html.H<M>) =>
  DemoWrapper(
    h,
    TableOfContents(h, {
      children: [
        title(h),
        TableOfContents.List(h, {
          children: headings.map((heading) =>
            TableOfContents.Item(h, {
              className: "cursor-pointer",
              children: heading.text,
            }).key(heading.text),
          ),
        }),
      ],
    }),
  );

/** Shows both group modes: clickable group labels (with `href`) and plain title labels (without `href`). */
export const TableOfContentsGroupDemo = <M>(h: Html.H<M>) => {
  const item = (text: string) =>
    TableOfContents.Item(h, { className: "cursor-pointer", children: text });
  return DemoWrapper(
    h,
    TableOfContents(h, {
      children: [
        title(h),
        TableOfContents.List(h, {
          children: [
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
          ],
        }),
      ],
    }),
  );
};

export const TableOfContentsWithoutTitleDemo = <M>(h: Html.H<M>) =>
  DemoWrapper(
    h,
    TableOfContents(h, {
      children: [
        TableOfContents.List(h, {
          children: headings.slice(0, 3).map((heading) =>
            TableOfContents.Item(h, {
              active: heading.text === "Introduction",
              className: "cursor-pointer",
              children: heading.text,
            }).key(heading.text),
          ),
        }),
      ],
    }),
  );

const scrollspySections = [
  { id: "scrollspy-demo-overview", title: "Overview" },
  { id: "scrollspy-demo-install", title: "Installation" },
  { id: "scrollspy-demo-usage", title: "Usage" },
  { id: "scrollspy-demo-api", title: "API" },
];

/** How long scrolling must be quiet before a selected section unpins. */
const SCROLL_SETTLE_MS = 150;

/**
 * `useTableOfContentsActiveId` with `root` set to the scroll container and
 * `trackHash: false`: reports the topmost section in view, and on an item
 * click pins that section and scrolls to it until scrolling settles.
 */
const TrackScrollspy = Mount.makeStream(
  "TrackScrollspy",
  { args: { ids: Schema.Array(Schema.String) } },
  (node: HTMLElement, { ids }) =>
    Stream.callback<string>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const root = node.lastElementChild as HTMLElement;
          let pinned = false;
          let settleTimer: number | undefined;
          let cancelPendingUnpin: (() => void) | null = null;

          const selectSection = (id: string) => {
            cancelPendingUnpin?.();
            pinned = true;
            Queue.offerUnsafe(queue, id);
            const armSettleTimer = () => {
              window.clearTimeout(settleTimer);
              settleTimer = window.setTimeout(() => {
                cancelPendingUnpin?.();
                pinned = false;
              }, SCROLL_SETTLE_MS);
            };
            root.addEventListener("scroll", armSettleTimer, { passive: true });
            cancelPendingUnpin = () => {
              window.clearTimeout(settleTimer);
              root.removeEventListener("scroll", armSettleTimer);
              cancelPendingUnpin = null;
            };
            armSettleTimer();
          };

          const elements = ids
            .map((id) => root.querySelector<HTMLElement>(`#${id}`))
            .filter((el): el is HTMLElement => el !== null);
          const intersecting = new Set<Element>();
          const observer = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) intersecting.add(entry.target);
                else intersecting.delete(entry.target);
              }
              const first = elements.find((el) => intersecting.has(el));
              if (first && !pinned) Queue.offerUnsafe(queue, first.id);
            },
            { root, rootMargin: "-0px 0px 0px 0px" },
          );
          for (const el of elements) observer.observe(el);

          const onClick = (event: Event) => {
            const button = (event.target as Element).closest?.("nav button");
            if (!button) return;
            const buttons = Array.from(node.querySelectorAll("nav button"));
            const id = ids[buttons.indexOf(button)];
            if (id === undefined) return;
            selectSection(id);
            root
              .querySelector(`#${id}`)
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          };
          node.addEventListener("click", onClick);

          return () => {
            observer.disconnect();
            cancelPendingUnpin?.();
            node.removeEventListener("click", onClick);
          };
        }),
        (cleanup) => Effect.sync(cleanup),
      ),
    ),
);

const ScrollspyMessage = UiSchema.TaggedEnum({
  ChangedActiveSection: { id: Schema.String },
});

/**
 * Live scroll tracking via `useTableOfContentsActiveId`, scoped to a custom
 * scroll container through the `root` option. Scroll the content — the active
 * item follows; click an item to jump.
 */
const TableOfContentsScrollspy = Html.component({
  name: "TableOfContentsScrollspyDemo",
  model: Schema.Struct({ activeId: Schema.NullOr(Schema.String) }),
  message: ScrollspyMessage,
}).make({
  init: () => ({ activeId: null }),
  update: {
    ChangedActiveSection: ($, { id }) => $.evolve({ activeId: id }),
  },
  view: (h, { activeId }) =>
    h.div
      .class("flex w-full max-w-xl gap-6")
      .onMount(
        TrackScrollspy({
          ids: scrollspySections.map((section) => section.id),
        }).pipe(
          Mount.map((id) => ScrollspyMessage.ChangedActiveSection({ id })),
        ),
      )
      .children(
        h.div.class("min-w-40").children(
          TableOfContents(h, {
            children: [
              title(h),
              TableOfContents.List(h, {
                children: scrollspySections.map((section) =>
                  TableOfContents.Item(h, {
                    render: h.button.attr("type", "button"),
                    active: activeId === section.id,
                    children: section.title,
                  }).key(section.id),
                ),
              }),
            ],
          }),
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
                      Array.from(
                        { length: 6 },
                        () =>
                          `Scrollable placeholder copy for the ${section.title} section. `,
                      ).join(""),
                    ),
                ),
            ),
            h.div.class("h-40"),
          ),
      ),
});

export const TableOfContentsScrollspyDemo = <M>(h: Html.H<M>, key?: string) =>
  TableOfContentsScrollspy(h, key === undefined ? {} : { key });

const RenderPropMessage = UiSchema.TaggedEnum({
  ClickedItem: { text: Schema.String },
});

/** Demonstrates using the `render` prop with a custom link component. */
const TableOfContentsRenderProp = Html.component({
  name: "TableOfContentsRenderPropDemo",
  model: Schema.Struct({ clicked: Schema.NullOr(Schema.String) }),
  message: RenderPropMessage,
}).make({
  init: () => ({ clicked: null }),
  update: { ClickedItem: ($, { text }) => $.evolve({ clicked: text }) },
  view: (h, { clicked }) =>
    DemoWrapper(
      h,
      h.div.class("space-y-3").children(
        TableOfContents(h, {
          children: [
            TableOfContents.List(h, {
              children: ["Introduction", "Installation", "Usage"].map((text) =>
                TableOfContents.Item(h, {
                  render: h.button.attr("type", "button"),
                  onClick: RenderPropMessage.ClickedItem({ text }),
                  active: text === "Introduction",
                  children: text,
                }).key(text),
              ),
            }),
          ],
        }),
        clicked
          ? h.p.class("text-xs text-kumo-subtle").children("Clicked: ", clicked)
          : null,
      ),
    ),
});

export const TableOfContentsRenderPropDemo = <M>(h: Html.H<M>, key?: string) =>
  TableOfContentsRenderProp(h, key === undefined ? {} : { key });
