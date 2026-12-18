// InputGroup's parts read the group through React context. Here each part
// returns a tagged builder (utils/compound.ts) and the group draws it again
// with its size, focus mode, disabled state and input id.
import type { Html } from "effect/ui/html";
import { Icon, type IconData, isIconData } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import {
  compoundOf,
  flattenChildren,
  tagCompound,
} from "../../utils/compound.ts";
import { autoId } from "../../utils/id.ts";
import { scopedHint } from "../../utils/scoped-key.ts";
import {
  type Children,
  type CommonProps,
  passThrough,
} from "../../utils/props.ts";
import { Button as KumoButton, type ButtonProps } from "../button/button.ts";
import { UNSIZED_LOADER } from "../loader/loader.ts";
import {
  Field,
  type FieldControlAria,
  type FieldError,
} from "../field/field.ts";
import {
  Input as KumoInput,
  type InputProps,
  inputVariants,
  type KumoInputSize,
} from "../input/input.ts";
import { Tooltip, type TooltipTriggerElement } from "../tooltip/tooltip.ts";

export interface InputGroupSizeTokens {
  readonly inputOuter: string;
  readonly addonOuterStart: string;
  readonly addonOuterEnd: string;
  readonly addonButtonOuterStart: string;
  readonly addonButtonOuterEnd: string;
  readonly suffixPad: string;
  readonly fontSize: string;
  readonly iconSize: number;
}

export const INPUT_GROUP_SIZE: Record<KumoInputSize, InputGroupSizeTokens> = {
  xs: {
    inputOuter: "px-1.5",
    addonOuterStart: "pl-1.5",
    addonOuterEnd: "pr-1.5",
    addonButtonOuterStart: "pl-1",
    addonButtonOuterEnd: "pr-1",
    suffixPad: "pr-1.5",
    fontSize: "text-xs",
    iconSize: 10,
  },
  sm: {
    inputOuter: "px-2",
    addonOuterStart: "pl-1.5",
    addonOuterEnd: "pr-1.5",
    addonButtonOuterStart: "pl-1",
    addonButtonOuterEnd: "pr-1",
    suffixPad: "pr-2",
    fontSize: "text-xs",
    iconSize: 13,
  },
  base: {
    inputOuter: "px-3",
    addonOuterStart: "pl-2",
    addonOuterEnd: "pr-2",
    addonButtonOuterStart: "pl-1",
    addonButtonOuterEnd: "pr-1",
    suffixPad: "pr-3",
    fontSize: "text-base",
    iconSize: 18,
  },
  lg: {
    inputOuter: "px-4",
    addonOuterStart: "pl-2.5",
    addonOuterEnd: "pr-2.5",
    addonButtonOuterStart: "pl-1.5",
    addonButtonOuterEnd: "pr-0.5",
    suffixPad: "pr-4",
    fontSize: "text-base",
    iconSize: 20,
  },
};

export const INPUT_GROUP_HAS_CLASSES: Record<KumoInputSize, string> = {
  xs: [
    "has-[[data-slot=input-group-addon-start]]:[&_input]:pl-1",
    "has-[[data-slot=input-group-addon-end]]:[&_input]:pr-1",
  ].join(" "),
  sm: [
    "has-[[data-slot=input-group-addon-start]]:[&_input]:pl-1.5",
    "has-[[data-slot=input-group-addon-end]]:[&_input]:pr-1.5",
  ].join(" "),
  base: [
    "has-[[data-slot=input-group-addon-start]]:[&_input]:pl-2",
    "has-[[data-slot=input-group-addon-end]]:[&_input]:pr-2",
  ].join(" "),
  lg: [
    "has-[[data-slot=input-group-addon-start]]:[&_input]:pl-2.5",
    "has-[[data-slot=input-group-addon-end]]:[&_input]:pr-2.5",
  ].join(" "),
};

export const KUMO_INPUT_GROUP_VARIANTS = {
  size: {
    xs: { classes: "h-6 text-xs", description: "Extra small size." },
    sm: { classes: "h-7 text-xs", description: "Small size." },
    base: { classes: "h-9 text-base", description: "Default size." },
    lg: { classes: "h-11 text-base", description: "Large size." },
  },
} as const;

export const KUMO_INPUT_GROUP_DEFAULT_VARIANTS = {
  size: "base",
} as const;

type FocusMode = "container" | "individual" | "hybrid";

interface GroupContext {
  readonly size: KumoInputSize;
  readonly focusMode: FocusMode;
  readonly disabled: boolean;
  readonly error: unknown;
  readonly inputId: string;
  readonly inAddon: boolean;
  readonly aria?: FieldControlAria | undefined;
  readonly wrapInput?: ((input: any, props: any) => any) | undefined;
}

const COMPACT_BUTTON_SIZE: Record<KumoInputSize, KumoInputSize> = {
  xs: "xs",
  sm: "xs",
  base: "sm",
  lg: "base",
};

// --- InputGroup.Input -------------------------------------------------------

export type InputGroupInputProps<M> = Omit<
  InputProps<M>,
  "label" | "labelTooltip" | "description" | "error" | "size" | "disabled"
>;

const drawInput = <M>(
  h: Html.H<M>,
  props: InputGroupInputProps<M>,
  context: GroupContext | undefined,
) => {
  const size = context?.size ?? "base";
  const tokens = INPUT_GROUP_SIZE[size];
  const isIndividual = context?.focusMode === "individual";
  const hasError = Boolean(context?.error);
  const extra = props as InputProps<M>;
  const input = KumoInput(h, {
    ...props,
    size: context?.size,
    disabled: context?.disabled || extra.disabled,
    "aria-invalid": hasError ? true : props["aria-invalid"],
    id: props.id ?? context?.inputId,
    ...context?.aria,
    className: cn(
      "flex h-full min-w-0 grow items-center rounded-none border-0 bg-transparent font-sans",
      tokens.inputOuter,
      "text-ellipsis",
      isIndividual
        ? [
            "relative ring-0 focus:ring-0 border border-kumo-line",
            "first:rounded-l-[inherit] last:rounded-r-[inherit]",
            "not-first:-ml-px",
            "hover:z-1 hover:border-kumo-line",
            "focus:z-2 focus:border-kumo-focus/50",
          ].join(" ")
        : "relative z-1 shadow-none ring-0! outline-none focus:ring-0! focus:outline-none",
      props.className,
    ),
  });
  return context?.wrapInput ? context.wrapInput(input, props) : input;
};

const Input = <M>(h: Html.H<M>, props: InputGroupInputProps<M>) =>
  tagCompound(drawInput(h, props, undefined), "InputGroup.Input", props);

// --- InputGroup.Button ------------------------------------------------------

export type InputGroupButtonProps<M> = ButtonProps<M> & {
  readonly tooltip?: string | undefined;
  readonly tooltipSide?: "top" | "bottom" | "left" | "right" | undefined;
};

const drawButton = <M>(
  h: Html.H<M>,
  props: InputGroupButtonProps<M>,
  context: GroupContext | undefined,
) => {
  const {
    className,
    variant,
    size,
    disabled,
    tooltip,
    tooltipSide = "bottom",
    icon,
    ...rest
  } = props;
  const isDisabled = disabled ?? context?.disabled;
  const isIndividual =
    context?.focusMode === "individual" || context?.focusMode === "hybrid";
  const tooltipAriaLabel =
    typeof tooltip === "string" && !props["aria-label"] ? tooltip : undefined;
  const iconSize = context
    ? INPUT_GROUP_SIZE[context.size].iconSize
    : undefined;
  const sizedIcon =
    iconSize && isIconData(icon)
      ? (hh: Html.H<M>) => iconWithSize(hh, icon, iconSize)
      : icon;
  const button = KumoButton(h, {
    type: "button",
    disabled: isDisabled,
    ...(tooltipAriaLabel !== undefined
      ? { "aria-label": tooltipAriaLabel }
      : {}),
    ...rest,
    icon: sizedIcon,
    variant: variant ?? "ghost",
    size:
      size ??
      (isIndividual
        ? (context?.size ?? "sm")
        : (COMPACT_BUTTON_SIZE[context?.size ?? "base"] ?? "sm")),
    className: cn(
      "pointer-events-auto",
      "shadow-none",
      "focus:ring-0",
      !isIndividual &&
        "focus-visible:ring-[1.5px] focus-visible:ring-kumo-focus/50",
      isIndividual && [
        "relative h-full! rounded-none border border-kumo-line ring-0 focus-visible:ring-0",
        "first:rounded-l-[inherit] last:rounded-r-[inherit]",
        "not-first:-ml-px",
        "hover:z-1",
        "focus:z-2",
        "focus-visible:border-kumo-focus/50",
        "disabled:bg-kumo-overlay disabled:text-kumo-inactive!",
      ],
      className,
    ),
  });
  // `Button` without a `title` is always the builder.
  return (
    tooltip
      ? // Kumo renders `<Tooltip render={<Button />}>`, so the trigger's
        // `cursor-default` merges through Button's `cn`.
        Tooltip(h, {
          key: `title:${tooltip}`,
          content: tooltip,
          side: tooltipSide,
          render: button as TooltipTriggerElement,
        })
      : button
  ) as typeof button;
};

const Button = <M>(h: Html.H<M>, props: InputGroupButtonProps<M>) =>
  tagCompound(drawButton(h, props, undefined), "InputGroup.Button", props);

// --- InputGroup.Addon / Suffix ----------------------------------------------

const iconWithSize = <M>(h: Html.H<M>, icon: IconData, size: number) =>
  Icon(h, icon, { size });

// React clones each child element without a `size` prop with the group's icon
// size. A built icon is an `<svg>` whose size is still the default `1em`.
const sizeChild = (child: unknown, size: number): unknown => {
  const b = child as {
    tag?: string;
    elementAttrs?: Record<string, string>;
    attr?: Function;
  };
  if (
    b &&
    b.tag === "svg" &&
    (b.elementAttrs?.width === "1em" || UNSIZED_LOADER in b) &&
    typeof b.attr === "function"
  ) {
    return (b as any).attr("width", String(size)).attr("height", String(size));
  }
  return child;
};

export interface InputGroupAddonProps<M> {
  readonly align?: "start" | "end" | undefined;
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

const drawAddon = <M>(
  h: Html.H<M>,
  props: InputGroupAddonProps<M>,
  context: GroupContext | undefined,
) => {
  const { align = "start", className } = props;
  const size = context?.size ?? "base";
  const tokens = INPUT_GROUP_SIZE[size];
  const children = flattenChildren(props.children);
  const containsButton = children.some(
    (child) => compoundOf(child)?.kind === "InputGroup.Button",
  );
  const addonContext: GroupContext | undefined = context && {
    ...context,
    inAddon: true,
  };
  return h.div
    .attr(
      "data-slot",
      align === "start" ? "input-group-addon-start" : "input-group-addon-end",
    )
    .class(
      cn(
        "pointer-events-none relative z-[1] flex shrink-0 items-center gap-1.5",
        "text-kumo-subtle",
        tokens.fontSize,
        "*:pointer-events-auto",
        align === "start"
          ? cn(
              "-order-1",
              containsButton
                ? tokens.addonButtonOuterStart
                : tokens.addonOuterStart,
              "pr-0",
            )
          : cn(
              "order-1",
              "pl-0",
              containsButton
                ? tokens.addonButtonOuterEnd
                : tokens.addonOuterEnd,
            ),
        className,
      ),
    )
    .children(
      ...children.map((child) => {
        const compound = compoundOf(child);
        if (compound?.kind === "InputGroup.Button")
          return drawButton(h, compound.props, addonContext);
        return sizeChild(child, tokens.iconSize) as any;
      }),
    );
};

const Addon = <M>(h: Html.H<M>, props: InputGroupAddonProps<M>) =>
  tagCompound(drawAddon(h, props, undefined), "InputGroup.Addon", props);

export interface InputGroupSuffixProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

const drawSuffix = <M>(
  h: Html.H<M>,
  props: InputGroupSuffixProps<M>,
  context: GroupContext | undefined,
) => {
  const tokens = INPUT_GROUP_SIZE[context?.size ?? "base"];
  return h.div
    .attr("data-slot", "input-group-suffix")
    .class(
      cn(
        "pointer-events-none flex min-w-0 grow items-center text-kumo-subtle select-none",
        tokens.fontSize,
        tokens.suffixPad,
        props.className,
      ),
    )
    .children(h.span.class("truncate").children(props.children as any));
};

const Suffix = <M>(h: Html.H<M>, props: InputGroupSuffixProps<M>) =>
  tagCompound(drawSuffix(h, props, undefined), "InputGroup.Suffix", props);

const Label = <M>(
  h: Html.H<M>,
  props: Omit<InputGroupAddonProps<M>, "align">,
) =>
  tagCompound(
    drawAddon(h, { ...props, align: "start" }, undefined),
    "InputGroup.Addon",
    { ...props, align: "start" },
  );

const Description = <M>(h: Html.H<M>, props: InputGroupSuffixProps<M>) =>
  tagCompound(drawSuffix(h, props, undefined), "InputGroup.Suffix", props);

// --- InputGroup -------------------------------------------------------------

const detectFocusMode = (children: ReadonlyArray<unknown>): FocusMode => {
  let hasNonGhostDirectButton = false;
  let hasAddon = false;
  for (const child of children) {
    const compound = compoundOf(child);
    if (compound?.kind === "InputGroup.Addon") hasAddon = true;
    if (compound?.kind === "InputGroup.Button") {
      const variant = compound.props.variant;
      if (variant !== undefined && variant !== "ghost")
        hasNonGhostDirectButton = true;
    }
  }
  if (hasNonGhostDirectButton && hasAddon) return "hybrid";
  if (hasNonGhostDirectButton) return "individual";
  return "container";
};

const drawChild = <M>(
  h: Html.H<M>,
  child: unknown,
  context: GroupContext,
): any => {
  const compound = compoundOf(child);
  switch (compound?.kind) {
    case "InputGroup.Input":
      return drawInput(h, compound.props, context);
    case "InputGroup.Button":
      return drawButton(h, compound.props, context);
    case "InputGroup.Addon":
      return drawAddon(h, compound.props, context);
    case "InputGroup.Suffix":
      return drawSuffix(h, compound.props, context);
    default:
      return child;
  }
};

/** InputGroup props. Mirrors `@cloudflare/kumo`'s `InputGroupRootProps`. */
export interface InputGroupProps<M> extends CommonProps {
  /** @default "base" */
  readonly size?: KumoInputSize | undefined;
  readonly disabled?: boolean | undefined;
  readonly label?: Children<M> | undefined;
  readonly description?: Children<M> | undefined;
  readonly error?: FieldError<M> | undefined;
  readonly required?: boolean | undefined;
  readonly labelTooltip?: string | number | undefined;
  readonly children?: Children<M> | undefined;
  /**
   * @internal Wraps each `InputGroup.Input` once drawn, with its props.
   * `Toolbar.InputGroup` makes it a toolbar item, as React's clones it.
   */
  readonly wrapInput?: ((input: any, props: any) => any) | undefined;
}

const Root = <M>(h: Html.H<M>, props: InputGroupProps<M>) => {
  const {
    size = "base",
    className,
    disabled = false,
    label,
    description,
    error,
    required,
    labelTooltip,
  } = props;
  const children = flattenChildren(props.children);
  const focusMode = detectFocusMode(children);
  const hint = scopedHint(
    h,
    "input-group",
    typeof label === "string" ? label : undefined,
  );
  // Inside a Field, Base UI gives the input the field's control id after
  // mount, and the overlay label points at it.
  const controlId = label ? autoId(h, "field-control", hint) : undefined;
  const inputId = controlId ?? autoId(h, "input-group", hint);
  const filled = children.some((child) => {
    const compound = compoundOf(child);
    return (
      compound?.kind === "InputGroup.Input" &&
      String(compound.props.value ?? compound.props.defaultValue ?? "") !== ""
    );
  });
  const draw = (child: unknown, ctx: GroupContext) => drawChild(h, child, ctx);

  const containerClassName = cn(
    "relative w-full cursor-text",
    inputVariants({ size }),
    "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
    focusMode === "container"
      ? [
          "overflow-hidden",
          "focus-within:ring-[1.5px] focus-within:ring-kumo-focus/50 has-focus-visible:outline-hidden",
        ]
      : "isolate overflow-visible shadow-none ring-0",
    "has-[input[aria-invalid=true]]:ring-kumo-danger",
    "px-0",
    "flex items-center gap-0",
    "has-[[data-slot=input-group-suffix]]:[&_input]:[field-sizing:content]",
    "has-[[data-slot=input-group-suffix]]:[&_input]:max-w-full",
    "has-[[data-slot=input-group-suffix]]:[&_input]:grow-0",
    "has-[[data-slot=input-group-suffix]]:[&_input]:pr-0",
    INPUT_GROUP_HAS_CLASSES[size],
    "!mb-0",
    className,
  );
  const dataProps = {
    "data-slot": "input-group",
    "data-focus-mode": focusMode,
    "data-disabled": disabled ? "" : undefined,
    ...passThrough(props),
  };
  const build = (aria: FieldControlAria | undefined) => {
    const context: GroupContext = {
      size,
      focusMode,
      disabled,
      error,
      inputId,
      inAddon: false,
      aria,
      wrapInput: props.wrapInput,
    };
    return focusMode === "hybrid" ? drawHybrid(context) : drawFlat(context);
  };
  const withField = (container: (aria: FieldControlAria | undefined) => any) =>
    label
      ? Field(h, {
          label,
          description,
          error,
          required,
          labelTooltip,
          controlId,
          filled,
          children: container,
        })
      : container(undefined);

  const drawHybrid = (context: GroupContext) => {
    const zoneContext: GroupContext = { ...context, focusMode: "container" };
    const containerZone = children.filter(
      (child) => compoundOf(child)?.kind !== "InputGroup.Button",
    );
    const individualZone = children.filter(
      (child) => compoundOf(child)?.kind === "InputGroup.Button",
    );
    return h.div
      .attrs(dataProps)
      .class(containerClassName)
      .children(
        h.div
          .attr("data-slot", "input-group-container-zone")
          .class(
            cn(
              inputVariants({ size }),
              "overflow-hidden",
              "has-[input[aria-invalid=true]]:ring-kumo-danger",
              "px-0",
              "flex min-w-0 flex-1 items-center gap-0",
              "shadow-none ring-0",
              "border border-kumo-line",
              "focus-within:border-kumo-focus/50 has-focus-visible:outline-hidden",
              "focus-within:z-2",
              "not-first:-ml-px",
              "rounded-none first:rounded-l-[inherit] last:rounded-r-[inherit]",
              INPUT_GROUP_HAS_CLASSES[size],
              "has-data-[slot=input-group-suffix]:[&_input]:field-sizing-content",
              "has-data-[slot=input-group-suffix]:[&_input]:max-w-full",
              "has-data-[slot=input-group-suffix]:[&_input]:grow-0",
              "has-data-[slot=input-group-suffix]:[&_input]:pr-0",
            ),
          )
          .children(
            label
              ? h.label
                  .attrs({ for: inputId, "aria-hidden": "true" })
                  .class("absolute inset-0 z-0 mb-0! cursor-text")
              : null,
            ...containerZone.map((child) => draw(child, zoneContext)),
          ),
        ...individualZone.map((child) => draw(child, context)),
      );
  };

  const drawFlat = (context: GroupContext) => {
    const drawn = children.map((child) => draw(child, context));
    if (label) {
      return h.div
        .attrs(dataProps)
        .class(containerClassName)
        .children(
          h.label
            .attrs({ for: inputId, "aria-hidden": "true" })
            .class("absolute inset-0 z-0 mb-0!"),
          ...drawn,
        );
    }
    if (focusMode === "container") {
      return h.label
        .attrs(dataProps)
        .class(cn(containerClassName, "mb-0!"))
        .children(...drawn);
    }
    return h.div
      .attrs(dataProps)
      .class(containerClassName)
      .children(...drawn);
  };

  return withField(build);
};

/**
 * Input with addons, suffix and buttons in one field frame.
 *
 * ```ts
 * InputGroup(h, { children: [InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }), InputGroup.Input(h, { "aria-label": "Search" })] })
 * ```
 */
export const InputGroup = Object.assign(Root, {
  Input,
  Button,
  Addon,
  Suffix,
  Label,
  Description,
});
