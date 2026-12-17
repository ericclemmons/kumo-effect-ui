import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

export interface ExternalIconProps {
  readonly className?: string | undefined;
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
}

/** Visual indicator for links that open in a new tab or window. */
const ExternalIcon = <M>(h: Html.H<M>, props: ExternalIconProps = {}) =>
  h.svg
    .attrs({
      width: "1em",
      height: "1em",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      class: props.className ?? "link-external-icon",
      ...props.attrs,
    })
    .children(
      h.path.attr(
        "d",
        "M9 4H8.8C7.11984 4 6.27976 4 5.63803 4.32698C5.07354 4.6146 4.6146 5.07354 4.32698 5.63803C4 6.27976 4 7.11984 4 8.8V15.2C4 16.8802 4 17.7202 4.32698 18.362C4.6146 18.9265 5.07354 19.3854 5.63803 19.673C6.27976 20 7.11984 20 8.8 20H15.2C16.8802 20 17.7202 20 18.362 19.673C18.9265 19.3854 19.3854 18.9265 19.673 18.362C20 17.7202 20 16.8802 20 15.2V15",
      ),
      h.path.attr("d", "M14 4H20M20 4V10M20 4L11 13"),
    );

/** Link variant definitions mapping variant names to their Tailwind classes. */
export const KUMO_LINK_VARIANTS = {
  variant: {
    inline: {
      classes:
        // text-kumo-link provides defensive color that won't be overridden by global `a` styles
        "text-kumo-link underline underline-offset-[0.15em] decoration-[0.0625em] link-current transition-colors",
      description: "Inline text link that flows with content",
    },
    current: {
      classes:
        "text-current underline underline-offset-[0.15em] decoration-[0.0625em] link-current transition-colors",
      description: "Link that inherits color from parent text",
    },
    plain: {
      classes:
        // text-kumo-link provides defensive color that won't be overridden by global `a` styles
        "text-kumo-link hover:text-kumo-link/70 transition-colors",
      description: "Link without underline decoration",
    },
  },
} as const;

export const KUMO_LINK_DEFAULT_VARIANTS = { variant: "inline" } as const;

export type KumoLinkVariant = keyof typeof KUMO_LINK_VARIANTS.variant;

export interface KumoLinkVariantsProps {
  /** @default "inline" */
  readonly variant?: KumoLinkVariant | undefined;
}

export function linkVariants({
  variant = KUMO_LINK_DEFAULT_VARIANTS.variant,
}: KumoLinkVariantsProps = {}) {
  return cn(
    resolveVariant(
      KUMO_LINK_VARIANTS.variant,
      variant,
      KUMO_LINK_DEFAULT_VARIANTS.variant,
    ).classes,
  );
}

/** Link props. Mirrors `@cloudflare/kumo`'s `LinkProps`. */
export interface LinkProps<M> extends CommonProps, KumoLinkVariantsProps {
  readonly children?: Children<M> | undefined;
  readonly href?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  readonly download?: string | undefined;
  readonly title?: string | undefined;
  /** The element to render instead of an `<a>`. */
  readonly render?: any;
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
}

// Base UI's mergeProps puts the caller's className first, without
// tailwind-merge.
const mergeClassNames = (ours: string, theirs: string | undefined) =>
  theirs ? `${theirs} ${ours}` : ours;

const linkMarker = new WeakSet<object>();

/** True for a builder returned by `Link`. Banner uses it to inline compact link actions. */
export const isLink = (value: unknown): boolean =>
  (typeof value === "object" || typeof value === "function") &&
  value !== null &&
  linkMarker.has(value);

/**
 * Inline text link. Renders a plain `<a href>`; the docs app's router
 * intercepts same-origin clicks.
 */
const LinkBase = <M>(h: Html.H<M>, props: LinkProps<M>) => {
  const {
    className,
    variant = "inline",
    render,
    style,
    onClick,
    children,
  } = props;
  let el = (render ?? h.a)
    .attr("data-kumo-component", "Link")
    .class(
      mergeClassNames(
        cn(
          linkVariants({ variant }),
          "group/link inline-flex items-center gap-[0.1875em] has-[>[data-kumo-component=Badge]]:rounded-full",
        ),
        className,
      ),
    )
    // Only defined props, so a `render` element keeps its own attributes.
    .attrs(
      Object.fromEntries(
        Object.entries({
          href: props.href,
          target: props.target,
          rel: props.rel,
          download: props.download,
          title: props.title,
          ...passThrough(props),
        }).filter(([, value]) => value !== undefined),
      ),
    );
  if (style) el = el.style(style);
  if (onClick !== undefined) el = el.on("click", onClick);
  const built = el.children(children ?? null) as typeof h.a;
  linkMarker.add(built);
  return built;
};

export const Link = Object.assign(LinkBase, { ExternalIcon });
