import { cn, Icon } from "@kumo-effect/kumo";
import { GithubLogoIcon } from "@kumo-effect/kumo/icons/GithubLogo";
import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ThemeToggle } from "../ThemeToggle.ts";
import { BaseUIIcon } from "./icons.ts";

/**
 * Whether `#page-header` has scrolled under this header, as
 * `StickyDocHeader.tsx`'s IntersectionObserver reports it.
 */
const ObservePageHeader = Mount.makeStream(
  "ObservePageHeader",
  {},
  (node: HTMLElement) =>
    Stream.callback<boolean>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          let pageHeader = document.getElementById("page-header");
          if (!pageHeader) return undefined;
          const margin = Math.round(node.getBoundingClientRect().bottom);
          const observer = new IntersectionObserver(
            ([entry]) => {
              if (entry) Queue.offerUnsafe(queue, !entry.isIntersecting);
            },
            { rootMargin: `-${margin}px 0px 0px 0px` },
          );
          observer.observe(pageHeader);
          // A detached header never reports again: when the page replaces it
          // after mount, watch the live one instead.
          const relink = new MutationObserver(() => {
            if (pageHeader?.isConnected) return;
            observer.disconnect();
            pageHeader = document.getElementById("page-header");
            if (pageHeader) observer.observe(pageHeader);
          });
          relink.observe(document.body, { childList: true, subtree: true });
          return () => {
            observer.disconnect();
            relink.disconnect();
          };
        }),
        (cleanup) => Effect.sync(() => cleanup?.()),
      ),
    ),
);

const sourceLinks = <M>(
  h: Html.H<M>,
  githubSourceUrl: string | null | undefined,
  baseUIUrl: string | null | undefined,
  focusable: boolean,
) => [
  githubSourceUrl &&
    h.a
      .attrs({
        href: githubSourceUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        title: "View source on GitHub",
        "aria-label": "View source on GitHub",
        tabindex: focusable ? "0" : "-1",
      })
      .class("text-kumo-subtle transition-colors hover:text-kumo-default")
      .children(Icon(h, GithubLogoIcon, { size: 14, weight: "fill" })),
  baseUIUrl &&
    h.a
      .attrs({
        href: baseUIUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        title: "View Base UI documentation",
        "aria-label": "View Base UI documentation",
        tabindex: focusable ? "0" : "-1",
      })
      .class("text-kumo-subtle transition-colors hover:text-kumo-default")
      .children(BaseUIIcon(h, { size: 14 })),
];

export interface StickyDocHeaderProps<M> {
  readonly title: string;
  readonly githubSourceUrl: string | null;
  readonly baseUIUrl: string | null;
  /** The sidebar's `data-sidebar-open`. */
  readonly sidebarOpen: boolean;
  readonly showStickyTitle: boolean;
  readonly onShowStickyTitle: (show: boolean) => M;
}

/**
 * Port of `StickyDocHeader.tsx`. It renders two sibling elements and a
 * component's view has one root, so App owns `showStickyTitle` and passes
 * the sidebar state it already has instead of observing the DOM for it.
 */
export const StickyDocHeader = <M>(
  h: Html.H<M>,
  props: StickyDocHeaderProps<M>,
) => {
  const { title, githubSourceUrl, baseUIUrl, sidebarOpen, showStickyTitle } =
    props;
  return [
    !sidebarOpen &&
      h.div
        .class(
          cn(
            "pointer-events-none fixed top-0 left-9 z-50 flex h-12 items-center font-medium transition-opacity duration-200 select-none",
            showStickyTitle ? "opacity-100" : "opacity-0",
          ),
        )
        .style({ paddingLeft: "4.25rem" })
        .children(
          h.span
            .class("pointer-events-auto flex items-center gap-2 text-base")
            .children(
              h.span.class("text-kumo-subtle").children("/ "),
              h.span.class("font-semibold tracking-tight").children(title),
              ...sourceLinks(h, githubSourceUrl, baseUIUrl, showStickyTitle),
            ),
        ),
    h.header
      .class(
        "sticky top-12 z-10 flex h-12 border-b border-kumo-hairline bg-kumo-canvas lg:top-0",
      )
      .onMount(ObservePageHeader().pipe(Mount.map(props.onShowStickyTitle)))
      .children(
        h.div
          .class(
            "flex min-w-0 flex-1 items-center justify-between px-4 md:px-6 lg:border-r lg:border-kumo-hairline lg:px-4",
          )
          .children(
            h.div
              .class(
                cn(
                  "flex items-center gap-2 transition-opacity duration-200",
                  showStickyTitle && sidebarOpen
                    ? "opacity-100"
                    : "pointer-events-none opacity-0",
                ),
              )
              .children(
                h.span.class("text-base font-medium").children(title),
                ...sourceLinks(
                  h,
                  githubSourceUrl,
                  baseUIUrl,
                  showStickyTitle && sidebarOpen,
                ),
              ),
            h.a
              .attrs({
                href: "https://github.com/cloudflare/kumo",
                target: "_blank",
                rel: "noopener noreferrer",
              })
              .class(
                "font-mono text-sm text-kumo-subtle transition-colors hover:text-kumo-default",
              )
              .children("@cloudflare/kumo"),
          ),
        h.div
          .class("hidden w-12 shrink-0 items-center justify-center lg:flex")
          .children(ThemeToggle(h, { key: "sticky-doc-header" })),
      ),
  ];
};
