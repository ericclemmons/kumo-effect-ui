import { Icon } from "@kumo-effect/kumo";
import { GithubLogoIcon } from "@kumo-effect/kumo/icons/GithubLogo";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { SidebarNav, type SidebarNavProps } from "../components/SidebarNav.ts";
import { ThemeToggle } from "../components/ThemeToggle.ts";
import { CopyPageButton } from "../components/docs/CopyPageButton.ts";
import { BaseUIIcon } from "../components/docs/icons.ts";
import { StickyDocHeader } from "../components/docs/StickyDocHeader.ts";
import {
  TableOfContents,
  type TocHeading,
} from "../components/docs/TableOfContents.ts";

/**
 * Port of `MainLayout.astro`: the sidebar and `#main-content`.
 */
export const MainLayout = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  {
    sidebar,
    children,
  }: { readonly sidebar: SidebarNavProps<M>; readonly children: C },
) =>
  h.div
    .class("isolate")
    .children(
      ...SidebarNav(h, sidebar),
      h.div
        .id("main-content")
        .class(
          "main-content mt-12 lg:mt-0 lg:ml-12 transition-[margin] duration-300",
        )
        .children(children),
    );

/** Port of `Header.astro`, the home and 404 page header. */
export const Header = <M>(h: Html.H<M>) =>
  h.header
    .class(
      "sticky top-0 z-10 h-12 border-b border-kumo-hairline bg-kumo-canvas hidden lg:flex",
    )
    .children(
      h.div
        .class(
          "flex min-w-0 flex-1 items-center justify-end border-r border-kumo-hairline px-4",
        )
        .children(
          h.a
            .attrs({
              href: "https://github.com/cloudflare/kumo",
              target: "_blank",
              rel: "noopener noreferrer",
            })
            .class(
              "font-mono text-sm text-kumo-subtle transition-colors hover:text-kumo-default",
            )
            .children(
              "@cloudflare/kumo",
              h.span
                .class("ml-1 rounded bg-kumo-control px-1.5 py-0.5 text-xs")
                .children(`v${__KUMO_VERSION__}`),
            ),
        ),
      h.div
        .class("flex w-12 shrink-0 items-center justify-center")
        .children(ThemeToggle(h, { key: "header" })),
    );

export interface DocLayoutProps<M, C extends View.Children<M>> {
  /** Remounts the page's stateful parts when the page changes. */
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly baseUIComponent?: string | undefined;
  /** Path in packages/kumo/src, e.g. `"components/button"`; links to GitHub. */
  readonly sourceFile?: string | undefined;
  readonly headings: ReadonlyArray<TocHeading>;
  readonly sidebarOpen: boolean;
  readonly showStickyTitle: boolean;
  readonly onShowStickyTitle: (show: boolean) => M;
  readonly children: C;
}

const githubSourceUrlFor = (sourceFile: string | undefined) => {
  if (!sourceFile) return null;
  const base =
    "https://github.com/cloudflare/kumo/blob/main/packages/kumo/src/";
  if (/\.\w+$/.test(sourceFile)) return `${base}${sourceFile}`;
  return `${base}${sourceFile}/${sourceFile.split("/").pop()}.tsx`;
};

const titleLink = <M>(
  h: Html.H<M>,
  href: string,
  title: string,
  icon: unknown,
) =>
  h.a
    .attrs({
      href,
      target: "_blank",
      rel: "noopener noreferrer",
      title,
      "aria-label": title,
    })
    .class("text-kumo-subtle transition-colors hover:text-kumo-strong")
    .children(icon as any);

/** Port of `DocLayout.astro` (and `MdxDocLayout.astro`, which only forwards frontmatter). */
export const DocLayout = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  props: DocLayoutProps<M, C>,
) => {
  const {
    key,
    title,
    description,
    baseUIComponent,
    sourceFile,
    headings,
    children,
  } = props;
  const hasHeadings = headings.some((heading) => heading.depth <= 3);
  const baseUIUrl = baseUIComponent
    ? `https://base-ui.com/react/components/${baseUIComponent}`
    : null;
  const githubSourceUrl = githubSourceUrlFor(sourceFile);
  return h.div.class("flex flex-col").children(
    ...StickyDocHeader(h, {
      title,
      githubSourceUrl,
      baseUIUrl,
      sidebarOpen: props.sidebarOpen,
      showStickyTitle: props.showStickyTitle,
      onShowStickyTitle: props.onShowStickyTitle,
    }),
    h.div
      .id("page-header")
      .class("border-b border-kumo-hairline lg:pr-12")
      .children(
        h.div
          .class("mx-auto lg:border-r lg:border-kumo-hairline")
          .children(
            h.div
              .class("mx-auto max-w-6xl px-4 py-6 md:px-6 lg:p-12")
              .children(
                h.div
                  .class("mb-3 lg:hidden")
                  .children(
                    CopyPageButton(h, {
                      key: `${key}:mobile`,
                      props: { align: "center" },
                    }),
                  ),
                h.div
                  .class("mb-3 flex items-center gap-3")
                  .children(
                    h.h1.class("text-4xl font-semibold").children(title),
                    githubSourceUrl &&
                      titleLink(
                        h,
                        githubSourceUrl,
                        "View source on GitHub",
                        Icon(h, GithubLogoIcon, { size: 28, weight: "fill" }),
                      ),
                    baseUIUrl &&
                      titleLink(
                        h,
                        baseUIUrl,
                        "View Base UI documentation",
                        BaseUIIcon(h, { size: 28 }),
                      ),
                    h.div
                      .class("hidden lg:block lg:ml-auto")
                      .children(
                        CopyPageButton(h, { key: `${key}:desktop`, props: {} }),
                      ),
                  ),
                h.p
                  .class("text-lg text-kumo-strong leading-normal")
                  .children(description),
              ),
          ),
      ),
    h.main
      .class("flex grow flex-col pb-24 lg:pr-12")
      .children(
        h.div
          .class("mx-auto w-full grow lg:border-r lg:border-kumo-hairline")
          .children(
            h.div
              .class(
                "xl:hidden sticky top-24 lg:top-12 z-1 border-b border-kumo-hairline bg-kumo-canvas",
              )
              .children(
                h.div
                  .class("mx-auto max-w-6xl")
                  .children(
                    hasHeadings &&
                      TableOfContents(h, {
                        key: `${key}:select`,
                        props: { headings, layout: "select" },
                      }),
                  ),
              ),
            h.div
              .class(
                "isolate mx-auto max-w-6xl px-4 py-6 md:px-6 lg:p-12 lg:pr-10 lg:pb-28",
              )
              .children(
                h.div
                  .class(
                    "grid grid-cols-1 gap-16 xl:grid-cols-[3fr_1fr] xl:gap-20",
                  )
                  .children(
                    h.div
                      .class("kumo-prose prose max-w-none min-w-0")
                      .children(children),
                    h.aside
                      .class("hidden xl:block min-w-0")
                      .children(
                        h.div
                          .class("sticky top-24")
                          .children(
                            hasHeadings &&
                              TableOfContents(h, {
                                key: `${key}:sidebar`,
                                props: { headings },
                              }),
                          ),
                      ),
                  ),
              ),
          ),
      ),
  );
};
