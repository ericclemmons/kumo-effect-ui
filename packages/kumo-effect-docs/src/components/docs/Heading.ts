import { Icon } from "@kumo-effect/kumo";
import { LinkSimpleIcon } from "@kumo-effect/kumo/icons/LinkSimple";
import type { Html } from "effect/ui/html";

const levelStyles = {
  2: "mb-4 text-2xl font-semibold",
  3: "mb-4 text-xl font-semibold",
  4: "mb-3 text-base font-semibold",
} as const;

export interface HeadingProps {
  readonly level: 2 | 3 | 4;
  readonly id: string;
  /** The anchor's label; also the heading's content without `children`. */
  readonly text: string;
  readonly children?: ReadonlyArray<unknown> | undefined;
  readonly className?: string | undefined;
}

/**
 * Port of `Heading.astro`: a heading with a hover anchor link. `className`
 * is appended as Astro's `class:list` does, without merging conflicting
 * utilities.
 */
export const Heading = <M>(
  h: Html.H<M>,
  { level, id, text, children, className }: HeadingProps,
) =>
  h[`h${level}`]
    .id(id)
    .class(
      [`group relative scroll-mt-24 ${levelStyles[level]}`, className]
        .filter(Boolean)
        .join(" "),
    )
    .children(
      h.a
        .attrs({
          href: `#${id}`,
          // Heading.astro reads the text from the rendered slot, still escaped.
          "aria-label": `Link to section: ${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}`,
        })
        .class("no-underline hover:underline")
        .children(
          h.span
            .class(
              "absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100",
            )
            .attr("aria-hidden", "true")
            .children(
              Icon(h, LinkSimpleIcon, { className: "size-4 text-kumo-subtle" }),
            ),
          ...((children ?? [text]) as Array<string>),
        ),
    );
