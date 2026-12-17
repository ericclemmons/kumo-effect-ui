import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ArrowsClockwiseIcon } from "../../icons/phosphor/ArrowsClockwise.ts";
import { Icon, type IconProp, renderIconProp } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import { scopedKey } from "../../utils/scoped-key.ts";
import {
  type Children,
  type CommonProps,
  isEmptyChildren,
  passThrough,
} from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { Loader } from "../loader/loader.ts";
import { tooltipTrigger } from "../tooltip/tooltip.ts";

/** Button variant definitions mapping shape, size, and variant names to their Tailwind classes. */
export const KUMO_BUTTON_VARIANTS = {
  shape: {
    base: { classes: "", description: "Default rectangular button shape" },
    square: {
      classes: "items-center justify-center p-0",
      description: "Square button for icon-only actions",
    },
    circle: {
      classes: "items-center justify-center p-0 rounded-full",
      description: "Circular button for icon-only actions",
    },
  },
  size: {
    xs: {
      classes: "h-5 gap-1 rounded-sm px-1.5 text-xs",
      description: "Extra small button for compact UIs",
    },
    sm: {
      classes: "h-6.5 gap-1 rounded-md px-2 text-xs",
      description: "Small button for secondary actions",
    },
    base: {
      classes: "h-9 gap-1.5 rounded-lg px-3 text-base leading-5",
      description: "Default button size",
    },
    lg: {
      classes: "h-10 gap-2 rounded-lg px-4 text-base leading-5",
      description: "Large button for primary CTAs",
    },
  },
  compactSize: {
    xs: { classes: "size-3.5" },
    sm: { classes: "size-6.5" },
    base: { classes: "size-9" },
    lg: { classes: "size-10" },
  },
  variant: {
    primary: {
      classes:
        "relative overflow-hidden bg-(--kumo-button-emphasis-bg) !text-white ring ring-(--kumo-button-emphasis-ring) focus:ring-(--kumo-button-emphasis-ring) focus-visible:ring-(--kumo-button-emphasis-ring) active:ring-(--kumo-button-emphasis-ring) disabled:opacity-50",
      description: "High-emphasis button for primary actions",
    },
    secondary: {
      classes:
        "bg-kumo-base !text-kumo-default ring not-disabled:hover:bg-kumo-tint disabled:bg-kumo-base/50 disabled:!text-kumo-default/70 ring-kumo-line data-[state=open]:bg-kumo-base",
      description: "Default button style for most actions",
    },
    ghost: {
      classes: "text-kumo-default hover:bg-kumo-tint shadow-none",
      description: "Minimal button with no background",
    },
    destructive: {
      classes:
        "relative overflow-hidden bg-(--kumo-button-emphasis-bg) !text-white ring ring-(--kumo-button-emphasis-ring) focus:ring-(--kumo-button-emphasis-ring) focus-visible:ring-(--kumo-button-emphasis-ring) active:ring-(--kumo-button-emphasis-ring) disabled:opacity-50",
      description: "Danger button for destructive actions like delete",
    },
    "secondary-destructive": {
      classes:
        "bg-kumo-base !text-kumo-danger ring not-disabled:hover:!text-kumo-danger not-disabled:hover:ring-kumo-danger/30 disabled:bg-kumo-base/50 disabled:!text-kumo-danger/70 ring-kumo-line data-[state=open]:bg-kumo-base",
      description:
        "Secondary button with destructive text for less prominent dangerous actions",
    },
    outline: {
      classes:
        "bg-transparent text-kumo-default ring ring-kumo-line transition-colors not-disabled:hover:text-kumo-strong not-disabled:hover:ring-kumo-focus/25",
      description: "Bordered button with transparent background",
    },
  },
} as const;

export const KUMO_BUTTON_DEFAULT_VARIANTS = {
  shape: "base",
  size: "base",
  variant: "secondary",
} as const;

export type KumoButtonShape = keyof typeof KUMO_BUTTON_VARIANTS.shape;
export type KumoButtonSize = keyof typeof KUMO_BUTTON_VARIANTS.size;
export type KumoButtonVariant = keyof typeof KUMO_BUTTON_VARIANTS.variant;

export interface KumoButtonVariantsProps {
  /** @default "base" */
  readonly shape?: KumoButtonShape | undefined;
  /** @default "base" */
  readonly size?: KumoButtonSize | undefined;
  /** @default "secondary" */
  readonly variant?: KumoButtonVariant | undefined;
}

export function buttonVariants({
  variant = KUMO_BUTTON_DEFAULT_VARIANTS.variant,
  size = KUMO_BUTTON_DEFAULT_VARIANTS.size,
  shape = KUMO_BUTTON_DEFAULT_VARIANTS.shape,
}: KumoButtonVariantsProps = {}) {
  const isCompactShape = shape === "square" || shape === "circle";
  return cn(
    "group flex w-max shrink-0 items-center font-medium select-none",
    "border-0 shadow-xs",
    "focus:ring-kumo-focus/50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand",
    "cursor-pointer",
    "disabled:cursor-not-allowed disabled:text-kumo-subtle",
    resolveVariant(
      KUMO_BUTTON_VARIANTS.size,
      size,
      KUMO_BUTTON_DEFAULT_VARIANTS.size,
    ).classes,
    resolveVariant(
      KUMO_BUTTON_VARIANTS.shape,
      shape,
      KUMO_BUTTON_DEFAULT_VARIANTS.shape,
    ).classes,
    isCompactShape &&
      resolveVariant(
        KUMO_BUTTON_VARIANTS.compactSize,
        size,
        KUMO_BUTTON_DEFAULT_VARIANTS.size,
      ).classes,
    resolveVariant(
      KUMO_BUTTON_VARIANTS.variant,
      variant,
      KUMO_BUTTON_DEFAULT_VARIANTS.variant,
    ).classes,
  );
}

// Icons carry built-in whitespace inside their viewBox, so trim the leading
// padding of icon + text buttons to optically match the trailing padding.
const ICON_LEADING_PADDING: Record<KumoButtonSize, string> = {
  xs: "pl-1",
  sm: "pl-1.5",
  base: "pl-2.5",
  lg: "pl-3.5",
};

const hasText = (children: unknown): boolean => {
  if (Array.isArray(children)) return children.some(hasText);
  return (
    children != null &&
    children !== false &&
    children !== true &&
    children !== ""
  );
};

const getIconPaddingClasses = (
  shape: KumoButtonShape,
  size: KumoButtonSize,
  iconNode: unknown,
  children: unknown,
) => {
  if (shape !== "base" || !hasText(children) || iconNode == null)
    return undefined;
  return ICON_LEADING_PADDING[size];
};

const getEmphasisToken = (variant: KumoButtonVariant) => {
  if (variant === "primary") return "var(--color-kumo-brand)";
  if (variant === "destructive") return "var(--color-kumo-danger)";
  return undefined;
};

const getEmphasisStyle = (
  variant: KumoButtonVariant,
): Html.Style | undefined => {
  const token = getEmphasisToken(variant);
  if (!token) return undefined;
  return {
    "--kumo-button-emphasis-ring": `color-mix(in oklch, ${token}, black 10%)`,
    "--kumo-button-emphasis-bg": `color-mix(in oklch, ${token}, white 30%)`,
    "--kumo-button-emphasis-gradient-start": `color-mix(in oklch, ${token}, white 15%)`,
    "--kumo-button-emphasis-gradient-end": token,
  } as Html.Style;
};

const mergeStyle = (a: Html.Style | undefined, b: Html.Style | undefined) =>
  a && b ? ({ ...(a as object), ...(b as object) } as Html.Style) : (a ?? b);

const renderButtonContent = <M>(
  h: Html.H<M>,
  variant: KumoButtonVariant,
  iconNode: unknown,
  children: unknown,
): ReadonlyArray<any> => {
  const childNode =
    children != null
      ? h.span.class("contents").children(children as any)
      : null;
  if (!getEmphasisToken(variant)) return [iconNode, childNode];
  return [
    h.span
      .attr("aria-hidden", "true")
      .class(
        "absolute inset-0 rounded-[inherit] bg-linear-to-b from-(--kumo-button-emphasis-gradient-start) to-(--kumo-button-emphasis-gradient-end) shadow-[inset_0_1px_0_0_var(--kumo-button-emphasis-bg)] group-hover:from-(--kumo-button-emphasis-bg)",
      ),
    h.span
      .class("relative flex items-center gap-1.5")
      .children(iconNode as any, childNode),
  ];
};

const hasTitle = (title: unknown) =>
  title != null && title !== false && title !== "";

// The variants' `disabled:` styles, for a titled button that isn't `:disabled`.
const UNAVAILABLE_VARIANT_CLASSES: Record<KumoButtonVariant, string> = {
  primary: "opacity-50",
  secondary:
    "bg-kumo-base/50 !text-kumo-default/70 not-disabled:hover:bg-kumo-base/50",
  ghost: "",
  destructive: "opacity-50",
  "secondary-destructive":
    "bg-kumo-base/50 !text-kumo-danger/70 not-disabled:hover:!text-kumo-danger/70 not-disabled:hover:ring-kumo-line",
  outline:
    "not-disabled:hover:text-kumo-subtle not-disabled:hover:ring-kumo-line",
};

/**
 * The key for a titled button's description id and tooltip: the explicit
 * `id`, else the title and text children joined, made unique among the
 * render's buttons by `scopedKey`, so buttons with the same title and text
 * (several "Copy" icon buttons) never collide.
 */
const titleKey = <M>(
  h: Html.H<M>,
  id: string | undefined,
  title: string | undefined,
  children: unknown,
) =>
  id ??
  scopedKey(
    h,
    "button-title",
    [
      title,
      typeof children === "string" || typeof children === "number"
        ? children
        : undefined,
    ]
      .filter((part) => part !== undefined && part !== "")
      .join("\u0000"),
  );

const getTitleLabel = (title: unknown) => {
  if (typeof title === "string") return title;
  if (typeof title === "number") return String(title);
  return undefined;
};

/** Button props. Mirrors `@cloudflare/kumo`'s `ButtonProps`. */
export interface ButtonProps<M> extends CommonProps, KumoButtonVariantsProps {
  /** Content rendered inside the button. */
  readonly children?: Children<M> | undefined;
  /** Icon data from `@kumo-effect/kumo/icons`, or a view function. Rendered before children. */
  readonly icon?: IconProp<M> | undefined;
  /** Shows a loading spinner and disables interaction. */
  readonly loading?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  /**
   * Shown in a tooltip on hover and keyboard focus, and exposed as the
   * button's description (or name, for an icon-only button without
   * `aria-label`). While `disabled` or `loading`, a titled button stays in
   * the tab order with `aria-disabled` and ignores clicks.
   */
  readonly title?: string | number | undefined;
  /** @default "button" */
  readonly type?: "button" | "submit" | "reset" | undefined;
  readonly name?: string | undefined;
  readonly value?: string | undefined;
  readonly form?: string | undefined;
  /** Message sent on click. */
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
}

/**
 * Primary action trigger. Supports multiple variants, sizes, shapes, icons,
 * and loading state.
 *
 * ```ts
 * Button(h, { variant: "primary", onClick: Msg.ClickedSave(), children: "Save" })
 * Button(h, { icon: PlusIcon, children: "Create Worker" })
 * ```
 */
const renderButton = <M>(h: Html.H<M>, props: ButtonProps<M>) => {
  const {
    children,
    className,
    disabled,
    loading,
    shape = "base",
    size = "base",
    variant = "secondary",
    icon,
    style,
    title,
    type,
    onClick,
  } = props;
  const attrs = passThrough(props);
  const emphasisStyle = getEmphasisStyle(variant);
  const titleLabel = getTitleLabel(title);
  const key = hasTitle(title)
    ? titleKey(h, attrs.id, titleLabel, children)
    : undefined;
  const titleDescriptionId = autoId(h, "button-title", key);
  const titleIsName = Boolean(
    isEmptyChildren(children) &&
    !attrs["aria-label"] &&
    !attrs["aria-labelledby"] &&
    titleLabel,
  );
  const titleRepeatsName =
    titleIsName ||
    (titleLabel !== undefined &&
      (titleLabel === attrs["aria-label"] || titleLabel === children));
  const isUnavailable = hasTitle(title) && Boolean(disabled || loading);
  const describesTitle = isUnavailable && !titleRepeatsName;
  const describedBy =
    [attrs["aria-describedby"], describesTitle && titleDescriptionId]
      .filter(Boolean)
      .join(" ") || undefined;

  const iconNode = loading
    ? Loader(h, { size: size === "lg" ? 16 : 14 })
    : renderIconProp(h, icon);

  let button = h.button
    .attr("data-kumo-component", "Button")
    .class(
      cn(
        buttonVariants({ variant, size, shape }),
        getIconPaddingClasses(shape, size, iconNode, children),
        disabled && "cursor-not-allowed opacity-50",
        isUnavailable && [
          "cursor-not-allowed text-kumo-subtle",
          UNAVAILABLE_VARIANT_CLASSES[variant],
        ],
        className,
      ),
    )
    .disabled(Boolean((loading || disabled) && !isUnavailable))
    .attrs({
      ...attrs,
      type: type ?? "button",
      name: props.name,
      value: props.value,
      form: props.form,
      "aria-label": titleIsName ? titleLabel : attrs["aria-label"],
      "aria-disabled": isUnavailable ? "true" : attrs["aria-disabled"],
      "aria-busy": loading ? "true" : attrs["aria-busy"],
      "aria-describedby": describedBy,
    } as Record<string, string | undefined>);

  const mergedStyle = mergeStyle(emphasisStyle, style);
  if (mergedStyle) button = button.style(mergedStyle);
  if (isUnavailable) {
    button = button.on("click", () => undefined, { preventDefault: "always" });
  } else if (onClick !== undefined) {
    button = button.on("click", onClick);
  }

  const built = button.children(
    ...renderButtonContent(h, variant, iconNode, children),
    describesTitle
      ? h.span.id(titleDescriptionId).attr("hidden", "").children(String(title))
      : null,
  );
  return hasTitle(title)
    ? tooltipTrigger(h, built, title!, autoId(h, "button-tooltip", key))
    : built;
};

type TitledButton<M> = ReturnType<typeof renderButton<M>>;
type PlainButton<M> = Exclude<
  TitledButton<M>,
  ReturnType<typeof tooltipTrigger<M>>
>;

/**
 * A button. Without a `title` it's the button element itself, so it can be a
 * part's `render` target; a `title` wraps it in a Tooltip.
 */
export const Button: {
  <M>(
    h: Html.H<M>,
    props: ButtonProps<M> & { readonly title?: undefined },
  ): PlainButton<M>;
  <M>(h: Html.H<M>, props: ButtonProps<M>): TitledButton<M>;
} = renderButton as never;

export interface RefreshButtonProps<M> extends Omit<
  ButtonProps<M>,
  "children" | "icon" | "shape"
> {}

/** Square button with a rotating arrows icon, used to trigger data refresh actions. */
export const RefreshButton = <M>(
  h: Html.H<M>,
  props: RefreshButtonProps<M> = {},
) => {
  const { loading, ...rest } = props;
  return Button(h, {
    ...rest,
    shape: "square",
    "aria-label": props["aria-label"] ?? "Refresh",
    children: Icon(h, ArrowsClockwiseIcon, {
      className: cn({
        "animate-refresh": loading,
        "size-4.5": props.size === "base" || !props.size,
        "size-4": props.size === "sm",
        "size-5": props.size === "lg",
      }),
    }),
  });
};

/** LinkButton props. Mirrors `@cloudflare/kumo`'s `LinkButtonProps`. */
export interface LinkButtonProps<M>
  extends CommonProps, KumoButtonVariantsProps {
  readonly children?: Children<M> | undefined;
  readonly href?: string | undefined;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
  readonly download?: string | undefined;
  /** When `true`, renders a disabled `<button>` instead of a link. */
  readonly disabled?: boolean | undefined;
  readonly icon?: IconProp<M> | undefined;
  /** When `true`, opens in a new tab with `rel="noopener noreferrer"`. */
  readonly external?: boolean | undefined;
  readonly title?: string | number | undefined;
  readonly onClick?: View.Handler<M, Html.PointerPayload> | undefined;
}

/** Anchor element styled as a button. */
export const LinkButton = <M>(h: Html.H<M>, props: LinkButtonProps<M>) => {
  const {
    children,
    className,
    disabled = false,
    external,
    href,
    shape = "base",
    size = "base",
    variant = "ghost",
    icon,
    style,
    title,
    onClick,
  } = props;

  if (disabled) {
    const attrs = passThrough(props);
    return Button(h, {
      attrs: { ...attrs, "data-kumo-component": "LinkButton" },
      className: cn("select-text", className),
      disabled: true,
      icon,
      shape: shape as "base",
      size,
      style,
      title,
      variant,
      children,
    });
  }

  const emphasisStyle = getEmphasisStyle(variant);
  const iconNode = renderIconProp(h, icon);
  let link = h.a
    .attr("data-kumo-component", "LinkButton")
    .class(
      cn(
        buttonVariants({ variant, size, shape }),
        getIconPaddingClasses(shape, size, iconNode, children),
        "flex items-center no-underline! select-text",
        className,
      ),
    )
    .attrs({
      href,
      ...(external ? { target: "_blank", rel: "noopener noreferrer" } : {}),
      ...(props.target !== undefined ? { target: props.target } : {}),
      ...(props.rel !== undefined ? { rel: props.rel } : {}),
      download: props.download,
      ...passThrough(props),
    });
  const mergedStyle = mergeStyle(emphasisStyle, style);
  if (mergedStyle) link = link.style(mergedStyle);
  if (onClick !== undefined) link = link.on("click", onClick);
  const built = link.children(
    ...renderButtonContent(h, variant, iconNode, children),
  );
  return hasTitle(title)
    ? tooltipTrigger(
        h,
        built,
        title!,
        autoId(
          h,
          "button-tooltip",
          titleKey(h, passThrough(props).id, getTitleLabel(title), children),
        ),
      )
    : built;
};
