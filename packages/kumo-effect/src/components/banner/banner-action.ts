import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  Button,
  type ButtonProps,
  type KumoButtonSize,
  type KumoButtonVariant,
  LinkButton,
  type LinkButtonProps,
} from "../button/button.ts";

export type BannerActionVariant = Extract<
  KumoButtonVariant,
  "primary" | "secondary" | "ghost"
>;
export type BannerActionSize = Extract<KumoButtonSize, "xs" | "sm">;

/** What a `Banner` passes to its `Banner.Action`s (React's `BannerActionContext`). */
export interface BannerActionContextValue {
  readonly variant: "default" | "alert" | "error" | "secondary";
  readonly size: BannerActionSize;
}

const DEFAULT_CONTEXT: BannerActionContextValue = {
  variant: "default",
  size: "sm",
};

/** Per-banner-variant colors passed to the underlying `Button`. */
const BANNER_ACTION_ACCENTS: Record<
  BannerActionContextValue["variant"],
  { accent: string; secondary: string; ghost: string }
> = {
  default: {
    accent: "var(--color-kumo-info)",
    secondary:
      "text-inherit ring-kumo-info/50 fill-kumo-info hover:!text-inherit hover:!ring-kumo-info/50 hover:bg-kumo-info/10",
    ghost: "text-inherit fill-kumo-info hover:bg-kumo-info/10",
  },
  alert: {
    accent: "var(--color-kumo-warning)",
    secondary:
      "text-inherit ring-kumo-warning/50 fill-kumo-warning hover:!text-inherit hover:!ring-kumo-warning/50 hover:bg-kumo-warning/10",
    ghost: "text-inherit fill-kumo-warning hover:bg-kumo-warning/10",
  },
  error: {
    accent: "var(--color-kumo-danger)",
    secondary:
      "text-inherit ring-kumo-danger/50 fill-kumo-danger hover:!text-inherit hover:!ring-kumo-danger/50 hover:bg-kumo-danger/10",
    ghost: "text-inherit fill-kumo-danger hover:bg-kumo-danger/10",
  },
  secondary: {
    accent: "var(--color-neutral-700, oklch(37.1% 0 0))",
    secondary:
      "text-inherit ring-kumo-focus/20 fill-kumo-subtle hover:!text-inherit hover:!ring-kumo-focus/20 hover:bg-kumo-contrast/10",
    ghost: "text-inherit fill-kumo-subtle hover:bg-kumo-contrast/10",
  },
};

const bannerActionAccentVars = (accent: string) =>
  ({
    "--kumo-button-emphasis-ring": `color-mix(in oklch, ${accent}, black 10%)`,
    "--kumo-button-emphasis-bg": `color-mix(in oklch, ${accent}, white 30%)`,
    "--kumo-button-emphasis-gradient-start": `color-mix(in oklch, ${accent}, white 15%)`,
    "--kumo-button-emphasis-gradient-end": accent,
  }) as Html.Style;

type WithBannerActionVariant<P> = Omit<P, "size" | "variant"> & {
  /** @default "primary" */
  readonly variant?: BannerActionVariant | undefined;
};

/** Props for `Banner.Action`. Pass `href` to render a link. */
export type BannerActionProps<M> =
  | (WithBannerActionVariant<ButtonProps<M>> & { readonly href?: undefined })
  | (WithBannerActionVariant<LinkButtonProps<M>> & { readonly href: string });

const renderAction = <M>(
  h: Html.H<M>,
  props: BannerActionProps<M>,
  banner: BannerActionContextValue,
) => {
  const variant = props.variant ?? "primary";
  const styles = BANNER_ACTION_ACCENTS[banner.variant];
  const shared = {
    variant: variant === "secondary" ? ("outline" as const) : variant,
    size: banner.size,
    className: cn(variant !== "primary" && styles[variant], props.className),
    style:
      variant === "primary"
        ? ({
            ...(bannerActionAccentVars(styles.accent) as object),
            ...(props.style as object),
          } as Html.Style)
        : props.style,
  };
  if (props.href !== undefined)
    return LinkButton(h, { ...(props as LinkButtonProps<M>), ...shared });
  return Button(h, { ...(props as ButtonProps<M>), ...shared });
};

// Each rendered action remembers its props, so a `Banner` can render it again
// with its own variant and size (React reads them from context).
const actions = new WeakMap<
  object,
  { readonly props: BannerActionProps<any> }
>();

/** Renders a `Banner.Action` again for the banner it sits in. */
export const resolveBannerAction = <M>(
  h: Html.H<M>,
  node: unknown,
  banner: BannerActionContextValue,
): unknown => {
  if (Array.isArray(node))
    return node.map((child) => resolveBannerAction(h, child, banner));
  if (
    (typeof node === "object" || typeof node === "function") &&
    node !== null
  ) {
    const action = actions.get(node);
    if (action) return renderAction(h, action.props, banner);
  }
  return node;
};

/**
 * A banner CTA built on Kumo's `Button`, or `LinkButton` when `href` is set,
 * with the banner's accent color. Inside a `Banner`'s `action`, it takes the
 * banner's variant and size.
 */
export const BannerAction = <M>(h: Html.H<M>, props: BannerActionProps<M>) => {
  const built = renderAction(h, props, DEFAULT_CONTEXT);
  actions.set(built, { props });
  return built;
};
