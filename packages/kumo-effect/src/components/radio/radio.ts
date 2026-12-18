// Radio reproduces Base UI's RadioGroup DOM: a `<fieldset role="radiogroup">`
// whose items are `<span role="radio">` followed by a visually hidden native
// radio. The group is a headless `KumoRadioGroup` instance (it owns the
// uncontrolled value and moves focus on arrow keys), so two groups side by
// side need distinct keys (`key`, else `name`, else `legend`).
//
// The active item (checked, else the first enabled one) has `tabindex="0"`,
// as after Base UI's composite hydrates; Base UI's server markup has `-1`
// on every item. Values are strings.
import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import {
  compoundOf,
  flattenChildren,
  tagCompound,
} from "../../utils/compound.ts";
import { autoId } from "../../utils/id.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";
import { hintKey, restartScopedKeys, scopedHint } from "../../utils/scoped-key.ts";
import {
  visuallyHidden,
  visuallyHiddenInput,
} from "../../utils/visually-hidden.ts";

export const KUMO_RADIO_VARIANTS = {
  variant: {
    default: {
      classes: "ring-kumo-hairline",
      description: "Default radio appearance",
    },
    error: {
      classes: "ring-kumo-danger",
      description: "Error state for validation failures",
    },
  },
  appearance: {
    default: {
      classes: "",
      description: "Standard inline radio item",
    },
    card: {
      classes:
        "rounded-lg border border-kumo-hairline bg-kumo-base p-3 hover:not-has-data-checked:bg-kumo-elevated has-data-checked:border-kumo-interact has-data-checked:bg-kumo-tint",
      description:
        "Choice card appearance with border, padding, and highlighted selection state",
    },
    segmented: {
      classes:
        "group relative z-0 my-0 mr-0 -ml-px first:ml-0 inline-flex h-8.5 shrink-0 cursor-pointer items-center border-r last:border-r-0 border-kumo-line/60 bg-transparent px-3 first:pl-2.75 last:pr-2.75 first:rounded-l-lg last:rounded-r-lg text-sm font-medium whitespace-nowrap text-kumo-default select-none has-data-checked:text-kumo-inverse has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-kumo-brand before:absolute before:-z-10 before:left-0 first:before:-left-px before:-right-px before:-inset-y-px first:before:rounded-l-[9px] last:before:rounded-r-[9px] hover:not-has-data-disabled:not-has-data-checked:before:bg-kumo-contrast/7 has-data-checked:before:bg-kumo-contrast",
      description:
        "Compact grouped-button appearance for short, mutually exclusive options",
    },
  },
} as const;

export const KUMO_RADIO_DEFAULT_VARIANTS = {
  variant: "default",
  appearance: "default",
} as const;

export type KumoRadioVariant = keyof typeof KUMO_RADIO_VARIANTS.variant;
export type KumoRadioAppearance = keyof typeof KUMO_RADIO_VARIANTS.appearance;
export type KumoRadioItemAppearance = Exclude<KumoRadioAppearance, "segmented">;

export interface KumoRadioVariantsProps {
  readonly variant?: KumoRadioVariant | undefined;
  readonly appearance?: KumoRadioAppearance | undefined;
}

export function radioVariants({
  variant = KUMO_RADIO_DEFAULT_VARIANTS.variant,
  appearance = KUMO_RADIO_DEFAULT_VARIANTS.appearance,
}: KumoRadioVariantsProps = {}) {
  return cn(
    resolveVariant(
      KUMO_RADIO_VARIANTS.variant,
      variant,
      KUMO_RADIO_DEFAULT_VARIANTS.variant,
    ).classes,
    resolveVariant(
      KUMO_RADIO_VARIANTS.appearance,
      appearance,
      KUMO_RADIO_DEFAULT_VARIANTS.appearance,
    ).classes,
  );
}

export type RadioVariant = KumoRadioVariant;
export type RadioControlPosition = "start" | "end";

// --- KumoRadioGroup: value, roving focus ------------------------------------

const RadioMessage = UiSchema.TaggedEnum({
  Picked: { value: Schema.String },
  PressedArrow: { from: Schema.String, step: Schema.Number },
});
const RadioEvents = UiSchema.TaggedEnum({
  ValueChanged: { value: Schema.String },
});

const RadioRef = Html.ref("KumoRadioGroup.item", "span");
const silent = () => Component.noop;

const KumoRadioGroup = Html.component({
  name: "KumoRadioGroup",
  props: Schema.Struct({
    controlled: Schema.Boolean,
    value: Schema.NullOr(Schema.String),
    initial: Schema.NullOr(Schema.String),
    values: Schema.Array(Schema.String),
    enabled: Schema.Array(Schema.String),
    locked: Schema.Boolean,
  }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: RadioMessage,
  events: RadioEvents,
}).make({
  init: ($) => ({ value: $.props.initial }),
  update: ($, message) => {
    const current = $.props.controlled ? $.props.value : $.model.value;
    const pick = (value: string) => {
      if (value === current) return $.set($.model);
      return ($.props.controlled ? $.set($.model) : $.evolve({ value })).emit(
        RadioEvents.ValueChanged({ value }),
      );
    };
    return RadioMessage.match(message, {
      Picked: ({ value }) =>
        $.props.locked || !$.props.enabled.includes(value)
          ? $.set($.model)
          : pick(value),
      PressedArrow: ({ from, step }) => {
        const { enabled } = $.props;
        if (enabled.length === 0) return $.set($.model);
        const index = enabled.indexOf(from);
        const next = enabled[(index + step + enabled.length) % enabled.length]!;
        return pick(next).run(HtmlCommand.focus(RadioRef.at(next), silent));
      },
    });
  },
  parts: (p, model) => {
    const value = p.props.controlled ? p.props.value : model.value;
    // Base UI keeps the checked radio tabbable even when it's disabled.
    const active =
      value !== null && p.props.values.includes(value)
        ? value
        : (p.props.enabled[0] ?? null);
    return {
      value,
      active,
      item: p.part((b, itemValue: string, disabled: boolean) =>
        (b as any)
          .ref(RadioRef.at(itemValue))
          .on(
            "click",
            disabled
              ? () => undefined
              : RadioMessage.Picked({ value: itemValue }),
            {
              preventDefault: "always",
            },
          )
          .on(
            "keydown",
            ({ key }: Html.KeyPayload) => {
              if (key === "ArrowDown" || key === "ArrowRight")
                return RadioMessage.PressedArrow({ from: itemValue, step: 1 });
              if (key === "ArrowUp" || key === "ArrowLeft")
                return RadioMessage.PressedArrow({ from: itemValue, step: -1 });
              if (key === " " && !disabled)
                return RadioMessage.Picked({ value: itemValue });
              return undefined;
            },
            { preventDefault: true },
          ),
      ),
      input: p.part((b, itemValue: string) =>
        (b as any).on("input", () => RadioMessage.Picked({ value: itemValue })),
      ),
    };
  },
});

// --- Radio.Item -------------------------------------------------------------

/** Radio.Item props. Mirrors `@cloudflare/kumo`'s `RadioItemProps`. */
export interface RadioItemProps<M> {
  readonly variant?: RadioVariant | undefined;
  readonly appearance?: KumoRadioItemAppearance | undefined;
  readonly label: Children<M>;
  readonly description?: Children<M> | undefined;
  readonly value: string;
  readonly className?: string | undefined;
  readonly disabled?: boolean | undefined;
}

/**
 * Item props with the item's id hint, taken once by `Radio.Item` (see
 * `scopedHint`) and reused when `Radio.Group` draws it again.
 */
interface DrawnItemProps<M> extends RadioItemProps<M> {
  readonly idHint: string | number | undefined;
}

interface GroupContext {
  readonly controlPosition: RadioControlPosition | undefined;
  readonly appearance: KumoRadioAppearance;
  readonly orientation: "vertical" | "horizontal" | null;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly required: boolean;
  readonly name: string | undefined;
  readonly form: string | undefined;
  readonly value: string | null;
  readonly active: string | null;
  readonly item: (b: any, value: string, disabled: boolean) => any;
  readonly input: (b: any, value: string) => any;
}

const flag = (on: boolean) => (on ? "" : undefined);

const drawItem = <M>(
  h: Html.H<M>,
  props: DrawnItemProps<M>,
  group: GroupContext | undefined,
) => {
  const {
    className,
    disabled,
    variant = "default",
    appearance: appearanceProp,
    label,
    description,
    value,
  } = props;
  const groupAppearance = group?.appearance ?? "default";
  const orientation = group?.orientation ?? null;
  const appearance =
    groupAppearance === "segmented"
      ? groupAppearance
      : (appearanceProp ?? groupAppearance);
  const isCard = appearance === "card";
  const isJoined = isCard && groupAppearance === "card" && orientation !== null;
  const controlPosition: RadioControlPosition =
    group?.controlPosition ?? (isCard ? "end" : "start");

  const checked = group?.value === value;
  const isDisabled = Boolean(disabled || group?.disabled);
  const readOnly = Boolean(group?.readOnly);
  const required = Boolean(group?.required);
  const state = {
    "data-checked": flag(checked),
    "data-unchecked": flag(!checked),
    "data-disabled": flag(isDisabled),
    "data-readonly": flag(readOnly),
    "data-required": flag(required),
  };
  const hint = props.idHint;
  // Base UI points the radio's aria-labelledby at its wrapping label after mount.
  const labelId = autoId(h, "item-label", hint);

  const root = (className: string, withIndicator: boolean) => {
    let span: any = h.span.class(className).attrs({
      id: autoId(h, "radio", hint),
      role: "radio",
      "aria-checked": String(checked),
      "aria-disabled": isDisabled ? "true" : undefined,
      "aria-readonly": readOnly ? "true" : undefined,
      tabindex: group?.active === value ? "0" : "-1",
      "data-composite-item-active": flag(checked),
      "data-kumo-component": "Radio",
      "data-kumo-part": "item",
      "aria-labelledby": labelId,
      ...state,
    } as Record<string, string | undefined>);
    if (group) span = group.item(span, value, isDisabled || readOnly);
    return withIndicator
      ? span.children(
          h.span
            .class("flex items-center justify-center")
            .attrs(state)
            .children(h.span.class("h-2 w-2 rounded-full bg-kumo-base")),
        )
      : span;
  };
  let input: any = h.input
    .attrs({
      type: "radio",
      "aria-hidden": "true",
      id: autoId(h, "radio-input", hint),
      name: group?.name,
      form: group?.form,
      required: flag(required),
      tabindex: "-1",
      style: group?.name ? visuallyHiddenInput : visuallyHidden,
      value,
    })
    .checked(checked)
    .disabled(isDisabled);
  if (group && !isDisabled && !readOnly) input = group.input(input, value);

  const labelAttrs = {
    id: labelId,
    "data-kumo-component": "Radio",
    "data-kumo-part": "item-label",
  };

  if (appearance === "segmented") {
    return h.label
      .attrs(labelAttrs)
      .class(
        cn(
          "group relative z-0 my-0 mr-0 -ml-px inline-flex h-8.5 shrink-0 cursor-pointer items-center border-r border-kumo-line/60 bg-transparent first:ml-0 last:border-r-0",
          "px-3 text-sm font-medium whitespace-nowrap text-kumo-default select-none first:rounded-l-lg first:pl-2.75 last:rounded-r-lg last:pr-2.75 has-data-checked:text-kumo-inverse has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50",
          "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-kumo-brand",
          "before:absolute before:-inset-y-px before:-right-px before:left-0 before:-z-10 first:before:-left-px first:before:rounded-l-[9px] last:before:rounded-r-[9px] hover:not-has-data-disabled:not-has-data-checked:before:bg-kumo-contrast/7 has-data-checked:before:bg-kumo-contrast",
          variant === "error" &&
            "ring ring-kumo-danger hover:not-has-data-disabled:ring-kumo-danger has-data-checked:ring-kumo-danger",
          className,
        ),
      )
      .children(root("sr-only", false), input, h.span.children(label as any));
  }

  if (isCard) {
    const controlAtStart = controlPosition === "start";
    return h.label
      .attrs(labelAttrs)
      .class(
        cn(
          "group relative m-0 flex items-start gap-3 bg-kumo-base p-3 has-data-checked:bg-kumo-tint",
          isJoined
            ? cn(
                "border-b border-kumo-line bg-clip-padding last:border-b-0",
                orientation === "horizontal" &&
                  "odd:border-r [&:last-child:nth-child(odd)]:border-r-0 [&:nth-last-child(2):nth-child(odd)]:border-b-0",
              )
            : "rounded-lg border border-kumo-hairline has-data-checked:border-kumo-interact",
          controlAtStart && "flex-row-reverse",
          variant === "error" &&
            cn(
              "has-data-checked:bg-kumo-base",
              !isJoined &&
                "border-kumo-danger has-data-checked:border-kumo-danger",
            ),
          disabled
            ? "cursor-not-allowed opacity-50"
            : cn(
                "cursor-pointer has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50",
                variant !== "error" &&
                  "hover:not-has-data-disabled:not-has-data-checked:bg-kumo-elevated",
              ),
          className,
        ),
      )
      .children(
        h.div
          .class("flex min-w-0 flex-1 flex-col gap-0.5")
          .children(
            h.span
              .class("text-base font-medium text-kumo-default")
              .children(label as any),
            description
              ? h.span
                  .class("text-sm leading-snug text-pretty text-kumo-subtle")
                  .children(description as any)
              : null,
          ),
        root(
          cn(
            "relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-0 bg-kumo-base ring focus:ring-kumo-focus focus:outline-hidden focus-visible:ring-2 focus-visible:ring-kumo-brand",
            variant === "error" ? "ring-kumo-danger" : "ring-kumo-line",
            !disabled &&
              variant !== "error" &&
              "group-hover:ring-kumo-hairline focus-visible:outline-offset-3",
            !disabled &&
              variant === "error" &&
              "focus-visible:outline-offset-3",
            "data-checked:bg-kumo-contrast",
          ),
          true,
        ),
        input,
      );
  }

  return h.label
    .attrs(labelAttrs)
    .class(
      cn(
        "group relative m-0 inline-flex items-start gap-2",
        controlPosition === "end" && "flex-row-reverse justify-end",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        className,
      ),
    )
    .children(
      root(
        cn(
          "relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-0 bg-kumo-base ring after:absolute after:-inset-x-3 after:-inset-y-2 focus:outline-hidden",
          variant === "error" ? "ring-kumo-danger" : "ring-kumo-line",
          !disabled &&
            variant !== "error" &&
            "group-hover:ring-kumo-hairline focus:ring-2 focus:ring-kumo-focus focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-offset-3",
          !disabled &&
            variant === "error" &&
            "focus:ring-2 focus:ring-kumo-focus focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-offset-3",
          "data-checked:bg-kumo-contrast",
        ),
        true,
      ),
      input,
      h.span.class("text-base text-kumo-default").children(label as any),
    );
};

const RadioItem = <M>(h: Html.H<M>, props: RadioItemProps<M>) => {
  const drawn: DrawnItemProps<M> = {
    ...props,
    idHint: scopedHint(h, "radio-item", props.value),
  };
  return tagCompound(drawItem(h, drawn, undefined), "Radio.Item", drawn);
};

// --- Radio.Legend / Radio.Group ---------------------------------------------

export interface RadioLegendProps<M> {
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
}

/** A legend's id hint, taken once per legend (see `scopedHint`). */
const legendHint = <M>(h: Html.H<M>, children: unknown) =>
  scopedHint(
    h,
    "radio-legend",
    typeof children === "string" ? children : undefined,
  );

const legendId = <M>(h: Html.H<M>, hint: string | number | undefined) =>
  autoId(h, "legend", hint);

const legend = <M>(
  h: Html.H<M>,
  className: string | undefined,
  children: unknown,
  disabled: boolean,
  hint: string | number | undefined,
) =>
  h.div
    .class(cn("text-base font-medium text-kumo-default", className))
    .attrs({
      id: legendId(h, hint),
      "data-disabled": flag(disabled),
    })
    .children(children as any);

const RadioLegend = <M>(h: Html.H<M>, props: RadioLegendProps<M>) => {
  const hint = legendHint(h, props.children);
  return tagCompound(
    legend(h, props.className, props.children, false, hint),
    "Radio.Legend",
    { ...props, hint },
  );
};

/** Radio.Group props. Mirrors `@cloudflare/kumo`'s `RadioGroupProps`. */
export interface RadioGroupProps<M> {
  /** Instance key, needed for groups drawn side by side. */
  readonly key?: string | undefined;
  readonly legend?: string | undefined;
  readonly children?: Children<M> | undefined;
  /** @default "vertical" */
  readonly orientation?: "vertical" | "horizontal" | undefined;
  /** @default "default" */
  readonly appearance?: KumoRadioAppearance | undefined;
  readonly error?: string | undefined;
  readonly description?: Children<M> | undefined;
  readonly defaultValue?: string | undefined;
  readonly value?: string | undefined;
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  readonly disabled?: boolean | undefined;
  readonly controlPosition?: RadioControlPosition | undefined;
  readonly name?: string | undefined;
  readonly required?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly form?: string | undefined;
  readonly className?: string | undefined;
}

const RadioGroup = <M>(h: Html.H<M>, props: RadioGroupProps<M>) => {
  const {
    legend: legendText,
    orientation = "vertical",
    appearance = "default",
    error,
    description,
    disabled = false,
    controlPosition,
    name,
    required = false,
    readOnly = false,
    className,
  } = props;
  const children = flattenChildren(props.children);
  const legends = children.filter(
    (child) => compoundOf(child)?.kind === "Radio.Legend",
  );
  // Base UI's Fieldset points aria-labelledby at its legend after mount.
  const [firstLegend] = legends;
  const textHint = legendText ? legendHint(h, legendText) : undefined;
  const labelledBy = legendText
    ? legendId(h, textHint)
    : firstLegend
      ? legendId(h, compoundOf(firstLegend)!.props.hint)
      : undefined;
  const items = children.filter(
    (child) => compoundOf(child)?.kind !== "Radio.Legend",
  );
  const itemProps = items
    .map((child) => compoundOf(child))
    .filter((c) => c?.kind === "Radio.Item")
    .map((c) => c!.props as RadioItemProps<M>);
  const groupHint = scopedHint(h, "radio-group", name, legendText);
  const key = props.key ?? hintKey(groupHint);

  return (KumoRadioGroup as any)(h, {
    key,
    props: {
      controlled: props.value !== undefined,
      value: props.value ?? null,
      initial: props.defaultValue ?? null,
      values: itemProps.map((p) => p.value),
      enabled: disabled
        ? []
        : itemProps.filter((p) => !p.disabled).map((p) => p.value),
      locked: readOnly || disabled,
    },
    onEmit: {
      ValueChanged: ({ value }: { value: string }) =>
        props.onValueChange?.(value),
    },
    view: restartScopedKeys(h, (radioGroup: {
      value: string | null;
      active: string | null;
      item: any;
      input: any;
    }) => {
      const group: GroupContext = {
        controlPosition,
        appearance,
        orientation,
        disabled,
        readOnly,
        required,
        name,
        form: props.form,
        value: radioGroup.value,
        active: radioGroup.active,
        item: radioGroup.item,
        input: radioGroup.input,
      };
      return h.fieldset
        .attrs({
          role: "radiogroup",
          "aria-labelledby": labelledBy,
          "aria-disabled": disabled ? "true" : undefined,
          "aria-required": required ? "true" : undefined,
          "aria-readonly": readOnly ? "true" : undefined,
          "data-disabled": flag(disabled),
          "data-required": flag(required),
          "data-readonly": flag(readOnly),
        } as Record<string, string | undefined>)
        .class(
          cn(
            "flex flex-col p-0",
            appearance === "card" || appearance === "segmented"
              ? "gap-2"
              : "gap-4",
            className,
          ),
        )
        .children(
          legendText
            ? legend(h, undefined, legendText, disabled, textHint)
            : null,
          ...legends.map((child) => {
            const { props: legendProps } = compoundOf(child)!;
            return legend(
              h,
              legendProps.className,
              legendProps.children,
              disabled,
              legendProps.hint,
            );
          }),
          h.div
            .attrs({
              "data-kumo-component": "Radio",
              "data-kumo-part": "items",
            })
            .class(
              cn(
                appearance === "segmented"
                  ? "inline-flex w-max flex-row flex-nowrap items-center self-start rounded-lg bg-kumo-control shadow-xs ring ring-kumo-line"
                  : orientation === "vertical"
                    ? appearance === "card"
                      ? "flex flex-col overflow-hidden rounded-lg ring ring-kumo-line"
                      : "flex flex-col gap-2"
                    : appearance === "card"
                      ? "grid grid-cols-2 overflow-hidden rounded-lg bg-kumo-base ring ring-kumo-line"
                      : "flex flex-row flex-wrap gap-2",
              ),
            )
            .children(
              ...items.map((child) => {
                const compound = compoundOf(child);
                return compound?.kind === "Radio.Item"
                  ? drawItem(h, compound.props, group)
                  : (child as any);
              }),
            ),
          error ? h.p.class("text-sm text-kumo-danger").children(error) : null,
          description
            ? h.p
                .class("text-sm leading-snug text-pretty text-kumo-subtle")
                .children(description as any)
            : null,
        );
    }),
  });
};

/**
 * Radio group: `Radio.Group` (also callable as `Radio`), `Radio.Item` and
 * `Radio.Legend`.
 *
 * ```ts
 * Radio.Group(h, {
 *   legend: "Plan",
 *   value: model.plan,
 *   onValueChange: (plan) => Msg.PickedPlan({ plan }),
 *   children: [Radio.Item(h, { label: "Free", value: "free" }), Radio.Item(h, { label: "Pro", value: "pro" })],
 * })
 * ```
 */
export const Radio = Object.assign(RadioGroup, {
  Item: RadioItem,
  Group: RadioGroup,
  Legend: RadioLegend,
});

export { RadioGroup };
