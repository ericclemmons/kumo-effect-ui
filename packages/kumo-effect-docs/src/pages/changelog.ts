// Port of kumo-docs-astro/src/pages/changelog/[...page].astro.
import { Badge, cn, Icon, Pagination, Text } from "@kumo-effect/kumo";
import { GithubLogoIcon, LinkSimpleIcon } from "@kumo-effect/kumo/icons";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { versions } from "virtual:kumo-changelog";
import { gfmMarkdown } from "../demos/gfmMarkdown.ts";
import { definePage, type DocPage } from "../lib/page.ts";

const perPage = 10;
export const changelogPageCount = Math.ceil(versions.length / perPage);

const badgeConfig = {
  major: { variant: "primary", label: "Major" },
  minor: { variant: "secondary", label: "Minor" },
  patch: { variant: "outline", label: "Patch" },
} as const;

const sectionLabels = {
  major: "Major changes",
  minor: "Minor changes",
  patch: "Patch changes",
} as const;

// Port of `ChangelogEntry.tsx`: prose defaults overridden for the entry.
const proseStyles = cn(
  "kumo-prose prose prose-sm max-w-none flex-1",
  "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
  "[&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base",
  "[&_:is(h1,h2,h3)]:font-semibold [&_:is(h1,h2,h3)]:text-kumo-default",
  "[&_pre]:overflow-x-auto [&_pre]:text-base",
);

const ChangelogEntry = <M>(
  h: Html.H<M>,
  hash: string,
  text: string,
  index: number,
) =>
  h.li
    .key(`${index}-${hash}`)
    .class(
      "mb-3 flex flex-col gap-1 last:mb-0 md:mb-0 md:flex-row md:items-baseline md:gap-3.5",
    )
    .children(
      h.a
        .attr("href", `https://github.com/cloudflare/kumo/commit/${hash}`)
        .attr("target", "_blank")
        .attr("rel", "noopener noreferrer")
        .class(
          "shrink-0 text-xs text-kumo-subtle transition-colors hover:text-kumo-default",
        )
        .children(
          Text(h, { as: "span", variant: "mono-secondary", children: hash }),
        ),
      h.div.class(proseStyles).children(...gfmMarkdown(h, text)),
    );

const GoToPage = Command.make(
  "GoToChangelogPage",
  { args: { page: Schema.Number } },
  ({ page }) =>
    Effect.sync(() => {
      window.location.href = page <= 1 ? "/changelog" : `/changelog/${page}`;
    }),
);

const PaginationMessage = UiSchema.TaggedEnum({
  ChangedPage: { page: Schema.Number },
});

// Port of `ChangelogPagination.tsx`.
const ChangelogPagination = Html.component({
  name: "ChangelogPagination",
  props: Schema.Struct({ page: Schema.Number }),
  model: Schema.Struct({}),
  message: PaginationMessage,
}).make({
  init: () => ({}),
  update: {
    ChangedPage: ($, { page }) =>
      $.run(GoToPage.make({ page }).pipe(Command.asNoop)),
  },
  view: (h) =>
    Pagination(h, {
      page: h.props.page,
      setPage: (page) => PaginationMessage.ChangedPage({ page }),
      perPage,
      totalCount: versions.length,
    }),
});

const releaseUrl =
  "https://github.com/cloudflare/kumo/releases/tag/%40cloudflare%2Fkumo%40";

/** Page `page` (1-based) of the changelog, or `undefined` past the end. */
export const changelogPage = (page: number): DocPage | undefined => {
  if (!Number.isInteger(page) || page < 1 || page > changelogPageCount) {
    return undefined;
  }
  const shown = versions.slice((page - 1) * perPage, page * perPage);
  return definePage({
    slug: page === 1 ? "changelog" : `changelog-${page}`,
    title: "Changelog",
    description:
      "Latest updates and features. See what changed in each release.",
    astro: true,
    content: ({ h }) => [
      h.div.class("space-y-6").children(
        shown.map((v, i) =>
          h.article
            .key(v.version)
            .attr("id", `v${v.version}`)
            .class("scroll-mt-24")
            .children(
              h.div
                .class("group relative mb-4 flex flex-wrap items-center gap-3")
                .children(
                  h.a
                    .attr("href", `#v${v.version}`)
                    .class("no-underline hover:underline")
                    .children(
                      h.span
                        .class(
                          "absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100",
                        )
                        .attr("aria-hidden", "true")
                        .children(
                          Icon(h, LinkSimpleIcon, {
                            className: "size-4 text-kumo-subtle",
                          }),
                        ),
                      Text(h, {
                        as: "span",
                        variant: "heading",
                        size: "lg",
                        children: v.version,
                      }),
                    ),
                  Badge(h, {
                    variant: badgeConfig[v.bump].variant,
                    children: badgeConfig[v.bump].label,
                  }),
                  h.a
                    .attr("href", `${releaseUrl}${v.version}`)
                    .attr("target", "_blank")
                    .attr("rel", "noopener noreferrer")
                    .class(
                      "ml-auto text-kumo-subtle transition-colors hover:text-kumo-strong",
                    )
                    .attr("title", "View release on GitHub")
                    .attr("aria-label", `View ${v.version} release on GitHub`)
                    .children(
                      Icon(h, GithubLogoIcon, { size: 18, weight: "fill" }),
                    ),
                ),
              h.div.class("space-y-4").children(
                v.sections.map((section) =>
                  h.div.key(section.type).children(
                    h.div.class("mb-2.5 [&>h3]:m-0").children(
                      Text(h, {
                        as: "h3",
                        bold: true,
                        children: sectionLabels[section.type],
                      }),
                    ),
                    h.ul
                      .class(
                        "list-none p-0 mt-0 mb-0 [&>li]:ps-0 md:[&>li]:ml-4",
                      )
                      .children(
                        section.entries.map((entry, index) =>
                          ChangelogEntry(h, entry.hash, entry.text, index),
                        ),
                      ),
                  ),
                ),
              ),
              i < shown.length - 1
                ? h.div.class("mt-6 border-b border-kumo-hairline")
                : null,
            ),
        ),
      ),
      changelogPageCount > 1
        ? h.div
            .class("mt-8")
            .children(ChangelogPagination(h, { props: { page } }))
        : null,
    ],
  });
};
