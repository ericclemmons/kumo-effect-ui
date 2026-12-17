import { Html } from "effect/ui/html";
import { Toolbar as KitToolbar } from "effect/ui/kit";
import { cn } from "../../utils/cn.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";
import {
  Button,
  type ButtonProps,
  LinkButton,
  type LinkButtonProps,
} from "../button/button.ts";

/** @deprecated Toolbar size customization is deprecated. Omit `size` to use the default base size. */
export const KUMO_TOOLBAR_VARIANTS = {
  size: {
    xs: {
      classes: "text-xs",
      description: "Extra small toolbar for compact UIs",
    },
    sm: {
      classes: "text-xs",
      description: "Small toolbar for secondary controls",
    },
    base: { classes: "text-base", description: "Default toolbar size" },
    lg: {
      classes: "text-base",
      description: "Large toolbar for prominent controls",
    },
  },
} as const;

/** @deprecated Toolbar size customization is deprecated. Omit `size` to use the default base size. */
export const KUMO_TOOLBAR_DEFAULT_VARIANTS = { size: "base" } as const;

/** @deprecated Toolbar size customization is deprecated. Omit `size` to use the default base size. */
export type ToolbarSize = keyof typeof KUMO_TOOLBAR_VARIANTS.size;

const TOOLBAR_CONTROL_STYLES = cn(
  "relative min-w-0 rounded-none border-0 bg-transparent shadow-none ring-0",
  "focus-within:z-2 focus:z-2 focus-visible:z-2 has-[:focus-visible]:z-2",
);

export type ToolbarButtonProps<M> = Omit<ButtonProps<M>, "size" | "variant"> & {
  /** @default true */
  readonly focusableWhenDisabled?: boolean | undefined;
};

export type ToolbarLinkProps<M> = Omit<LinkButtonProps<M>, "size" | "variant">;

// Toolbar.Button and Toolbar.Link return items that the Toolbar draws with
// the kit's roving-focus parts (React reads the toolbar from context).
type ToolbarChildren<M> =
  | Children<M>
  | ToolbarItem<M>
  | ReadonlyArray<ToolbarChildren<M>>;

class ToolbarItem<M> {
  constructor(
    readonly kind: "button" | "link",
    readonly props: ToolbarButtonProps<M> | ToolbarLinkProps<M>,
  ) {}
}

const ToolbarButton = <M>(_h: Html.H<M>, props: ToolbarButtonProps<M>) =>
  new ToolbarItem<M>("button", props);
const ToolbarLink = <M>(_h: Html.H<M>, props: ToolbarLinkProps<M>) =>
  new ToolbarItem<M>("link", props);

export interface ToolbarProps<M> extends CommonProps {
  /** Toolbar controls (`Toolbar.Button`, `Toolbar.Link`) rendered as one grouped card. */
  readonly children: ToolbarChildren<M>;
  /** @deprecated Omit to use the default base size. */
  readonly size?: ToolbarSize | undefined;
  readonly orientation?: "horizontal" | "vertical" | undefined;
  /** @default true */
  readonly loopFocus?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  /** Tells apart two toolbars rendered in one component. */
  readonly key?: string | undefined;
}

/**
 * Groups toolbar controls into one compact card with one Tab stop and arrow
 * key navigation (the kit's `Toolbar`, as Base UI's).
 *
 * TODO(forms): `Toolbar.Input` and `Toolbar.InputGroup` come with the Input
 * and InputGroup ports.
 */
const Root = <M>(h: Html.H<M>, props: ToolbarProps<M>) => {
  const { className, size = KUMO_TOOLBAR_DEFAULT_VARIANTS.size, style } = props;
  const children = ([] as Array<unknown>)
    .concat(props.children ?? [])
    .flat(Infinity as 1);
  const items = children.flatMap((child, i) =>
    child instanceof ToolbarItem
      ? [
          {
            value: String(i),
            ...(child.kind === "button"
              ? {
                  disabled: Boolean(
                    (child.props as ToolbarButtonProps<M>).disabled ||
                    (child.props as ToolbarButtonProps<M>).loading,
                  ),
                  ...((child.props as ToolbarButtonProps<M>)
                    .focusableWhenDisabled === false
                    ? { focusableWhenDisabled: false }
                    : {}),
                }
              : {}),
          },
        ]
      : [],
  );

  return KitToolbar(h, {
    ...(props.key !== undefined ? { key: props.key } : {}),
    props: {
      items,
      ...(props.orientation ? { orientation: props.orientation } : {}),
      ...(props.loopFocus !== undefined ? { loopFocus: props.loopFocus } : {}),
      ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
    },
    view: (toolbar) => {
      const renderItem = (child: unknown, i: number): any => {
        if (!(child instanceof ToolbarItem)) return child;
        const value = String(i);
        if (child.kind === "link") {
          const { children, className, shape, icon, ...rest } =
            child.props as ToolbarLinkProps<M>;
          const resolvedShape =
            shape ?? (children == null && icon ? "square" : "base");
          return toolbar.link({
            element: LinkButton(h, {
              ...rest,
              icon,
              shape: resolvedShape,
              size,
              variant: "ghost",
              className: cn(className, TOOLBAR_CONTROL_STYLES),
              attrs: { ...rest.attrs, "data-kumo-component": "Toolbar.Link" },
              children,
            }) as any,
            value,
          });
        }
        const {
          children,
          className,
          disabled,
          loading,
          shape,
          icon,
          type,
          ...rest
        } = child.props as ToolbarButtonProps<M>;
        const resolvedShape =
          shape ?? (children == null && icon ? "square" : "base");
        const off = Boolean(loading || disabled) || props.disabled === true;
        const button = Button(h, {
          ...rest,
          disabled,
          loading,
          icon,
          shape: resolvedShape,
          size,
          type: type ?? "button",
          variant: "ghost",
          className: cn(className, TOOLBAR_CONTROL_STYLES),
          attrs: { ...rest.attrs, "data-kumo-component": "Toolbar.Button" },
          children,
        });
        // Base UI writes `aria-disabled` on every toolbar button and, once
        // mounted, drops the native `disabled` so disabled items stay
        // focusable. The first forward set writes its attributes last, so
        // this one wins over the kit part's.
        const element = (button as any).forward((node: any) =>
          node
            .attrs({ "aria-disabled": off ? "true" : "false" })
            .disabled(false),
        );
        return toolbar.button({ element, value });
      };

      let root = toolbar
        .root(h.div)
        .attrs({ ...passThrough(props), "data-kumo-component": "Toolbar" })
        .class(
          cn(
            "inline-flex w-fit items-stretch rounded-lg bg-kumo-control shadow-xs ring ring-kumo-line",
            "[&>*:first-child]:rounded-l-lg [&>*:not([aria-hidden='true']):not([type='hidden']):not(:has(~_:not([aria-hidden='true']):not([type='hidden'])))]:rounded-r-lg",
            "[&>*_[data-kumo-toolbar-input]:focus]:rounded-[inherit]",
            "[&>*:not([aria-hidden='true']):not(:first-child)]:border-l [&>*:not([aria-hidden='true']):not(:first-child)]:border-kumo-line",
            KUMO_TOOLBAR_VARIANTS.size[size].classes,
            className,
          ),
        );
      if (style) root = root.style(style);
      return root.children(...children.map(renderItem));
    },
  });
};

export const Toolbar = Object.assign(Root, {
  Button: ToolbarButton,
  Link: ToolbarLink,
});
