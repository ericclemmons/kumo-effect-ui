import { Icon, TableOfContents as TOC } from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons/CaretDown";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

export const TocHeading = Schema.Struct({
  depth: Schema.Number,
  slug: Schema.String,
  text: Schema.String,
});
export type TocHeading = typeof TocHeading.Type;

interface HeadingGroup {
  readonly h2: TocHeading;
  readonly h3s: Array<TocHeading>;
}

/** h2 → h3[] pairs; h3s before any h2 are dropped. */
const groupHeadings = (
  headings: ReadonlyArray<TocHeading>,
): Array<HeadingGroup> => {
  const groups: Array<HeadingGroup> = [];
  for (const heading of headings) {
    if (heading.depth === 2) groups.push({ h2: heading, h3s: [] });
    else if (heading.depth === 3) groups.at(-1)?.h3s.push(heading);
  }
  return groups;
};

/** How long scrolling must be quiet before a selected section unpins. */
const SCROLL_SETTLE_MS = 150;

/**
 * `useTableOfContentsActiveId` as a mount: reports the topmost section in
 * view, pins a section picked from this table (link click, `<select>` or
 * hash) until scrolling settles, and follows `location.hash`.
 */
const TrackActiveSection = Mount.makeStream(
  "TrackActiveSection",
  { args: { ids: Schema.Array(Schema.String), offset: Schema.Number } },
  (node: HTMLElement, { ids, offset }) =>
    Stream.callback<string>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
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
            window.addEventListener("scroll", armSettleTimer, {
              passive: true,
            });
            cancelPendingUnpin = () => {
              window.clearTimeout(settleTimer);
              window.removeEventListener("scroll", armSettleTimer);
              cancelPendingUnpin = null;
            };
            armSettleTimer();
          };

          let elements = ids
            .map((id) => document.getElementById(id))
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
            { rootMargin: `-${offset}px 0px 0px 0px` },
          );
          for (const el of elements) observer.observe(el);
          // A detached heading never reports again: when the page replaces
          // its headings after mount, watch the live ones instead.
          const relink = new MutationObserver(() => {
            if (elements.every((el) => el.isConnected)) return;
            observer.disconnect();
            intersecting.clear();
            elements = ids
              .map((id) => document.getElementById(id))
              .filter((el): el is HTMLElement => el !== null);
            for (const el of elements) observer.observe(el);
          });
          relink.observe(document.body, { childList: true, subtree: true });

          const knownIds = new Set(ids);
          const syncFromHash = () => {
            let id = window.location.hash.slice(1);
            try {
              id = decodeURIComponent(id);
            } catch {
              // Browsers leave "%" unencoded in fragments, so match the raw hash.
            }
            if (id && knownIds.has(id)) selectSection(id);
          };
          syncFromHash();
          window.addEventListener("hashchange", syncFromHash);

          const onClick = (event: Event) => {
            const link = (event.target as Element).closest?.("a[href^='#']");
            const id = link?.getAttribute("href")?.slice(1);
            if (id && knownIds.has(id)) selectSection(id);
          };
          const onChange = (event: Event) => {
            const slug = (event.target as HTMLSelectElement).value;
            selectSection(slug);
            document
              .getElementById(slug)
              ?.scrollIntoView({ behavior: "smooth" });
          };
          node.addEventListener("click", onClick);
          node.addEventListener("change", onChange);

          return () => {
            observer.disconnect();
            relink.disconnect();
            cancelPendingUnpin?.();
            window.removeEventListener("hashchange", syncFromHash);
            node.removeEventListener("click", onClick);
            node.removeEventListener("change", onChange);
          };
        }),
        (cleanup) => Effect.sync(cleanup),
      ),
    ),
);

export const TableOfContentsMessage = UiSchema.TaggedEnum({
  ChangedActiveSection: { id: Schema.String },
});

/**
 * Port of the docs' `TableOfContents.tsx`: the sidebar list (`"sidebar"`)
 * or the `<select>` jump menu (`"select"`) for the page's h2/h3 headings.
 */
export const TableOfContents = Html.component({
  name: "TableOfContents",
  props: Schema.Struct({
    headings: Schema.Array(TocHeading),
    layout: Schema.optional(Schema.Literals(["sidebar", "select"])),
    /**
     * The headings an `.astro` page's TableOfContents scrapes after mount:
     * React renders the select on the client, setting the options' `selected`
     * property and no attribute.
     */
    scraped: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({ activeId: Schema.NullOr(Schema.String) }),
  message: TableOfContentsMessage,
}).make({
  init: () => ({ activeId: null }),
  update: {
    ChangedActiveSection: ($, { id }) => $.evolve({ activeId: id }),
  },
  view: (h, { activeId }) => {
    // DocLayout renders this only when there are headings, as React returns null without them.
    const headings = h.props.headings.filter((heading) => heading.depth <= 3);
    const track = TrackActiveSection({
      ids: headings.map((heading) => heading.slug),
      offset: 96,
    }).pipe(
      Mount.map((id) => TableOfContentsMessage.ChangedActiveSection({ id })),
    );

    if (h.props.layout === "select") {
      const value = activeId ?? headings[0]?.slug ?? "";
      const option = (key: string | undefined, slug: string) => {
        const builder = (key ? h.option.key(key) : h.option).attr(
          "value",
          slug,
        );
        return h.props.scraped ? builder : builder.selected(value === slug);
      };
      return h.nav
        .attr("aria-label", "Table of contents")
        .class("relative")
        .onMount(track)
        .children(
          h.select
            .attr("aria-label", "Jump to section")
            .value(value)
            .class("w-full appearance-none p-4 text-base md:px-6 lg:px-12")
            .children(
              ...groupHeadings(headings).map((group) =>
                h.optgroup
                  .key(group.h2.slug)
                  .attr("label", group.h2.text)
                  .children(
                    option(undefined, group.h2.slug).children(group.h2.text),
                    ...group.h3s.map((h3) =>
                      option(h3.slug, h3.slug).children("  ", h3.text),
                    ),
                  ),
              ),
            ),
          Icon(h, CaretDownIcon, {
            size: 16,
            weight: "bold",
            className:
              "pointer-events-none absolute top-1/2 right-4.5 -translate-y-1/2 text-kumo-subtle md:right-6 lg:right-12",
          }),
        );
    }

    return TOC(h, {
      children: [
        TOC.Title(h, { children: "On this page" }),
        TOC.List(h, {
          children: groupHeadings(headings).map((group) =>
            group.h3s.length === 0
              ? TOC.Item(h, {
                  href: `#${group.h2.slug}`,
                  active: activeId === group.h2.slug,
                  className: "overflow-visible text-pretty whitespace-pre-wrap",
                  children: group.h2.text,
                }).key(group.h2.slug)
              : TOC.Group(h, {
                  label: group.h2.text,
                  href: `#${group.h2.slug}`,
                  active: activeId === group.h2.slug,
                  children: group.h3s.map((h3) =>
                    TOC.Item(h, {
                      href: `#${h3.slug}`,
                      active: activeId === h3.slug,
                      className:
                        "overflow-visible text-pretty whitespace-pre-wrap",
                      children: h3.text,
                    }).key(h3.slug),
                  ),
                }).key(group.h2.slug),
          ),
        }),
      ],
    }).onMount(track);
  },
});
