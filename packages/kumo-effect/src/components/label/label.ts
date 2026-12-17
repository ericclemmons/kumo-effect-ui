import type { Html } from "effect/ui/html";
import { Icon } from "../../icons/icon.ts";
import { InfoIcon } from "../../icons/phosphor/Info.ts";
import { cn } from "../../utils/cn.ts";
import { autoId } from "../../utils/id.ts";
import type { Children } from "../../utils/props.ts";
import { scopedHint } from "../../utils/scoped-key.ts";
import { Button } from "../button/button.ts";

/** Label variant definitions (currently empty, reserved for future additions). */
export const KUMO_LABEL_VARIANTS = {} as const;

export const KUMO_LABEL_DEFAULT_VARIANTS = {} as const;

export interface KumoLabelVariantsProps {}

export function labelVariants(_props: KumoLabelVariantsProps = {}) {
  return cn("m-0 text-base font-medium text-kumo-default");
}

export function labelContentVariants() {
  return cn("inline-flex items-center gap-1");
}

/** Label props. Mirrors `@cloudflare/kumo`'s `LabelProps`. */
export interface LabelProps<M> extends KumoLabelVariantsProps {
  readonly children?: Children<M> | undefined;
  /** When `true`, shows gray "(optional)" text after the label. */
  readonly showOptional?: boolean | undefined;
  /** Content shown when `showOptional` is `true`. @default "(optional)" */
  readonly optionalLabel?: Children<M> | undefined;
  /** Tooltip content displayed next to the label via an info icon. */
  readonly tooltip?: string | number | undefined;
  /** Accessible label for the tooltip button. @default "More information" */
  readonly tooltipAriaLabel?: string | undefined;
  readonly className?: string | undefined;
  readonly htmlFor?: string | undefined;
  /** Renders only the inline content, without the outer `<label>`. */
  readonly asContent?: boolean | undefined;
}

const hasTooltip = (tooltip: unknown) =>
  tooltip !== undefined && tooltip !== "" && tooltip !== 0;

/**
 * The label content, shared by `Label` and `Field`. The caller derives
 * `tooltipId`, the info tooltip trigger's id, once per instance (see
 * `scopedHint`), so same-label siblings don't share it.
 */
export const labelContent = <M>(
  h: Html.H<M>,
  props: LabelProps<M>,
  tooltipId: string | undefined,
): ReadonlyArray<any> => {
  const {
    children,
    showOptional = false,
    optionalLabel,
    tooltip,
    tooltipAriaLabel,
  } = props;
  return [
    children as any,
    showOptional
      ? h.span
          .class("font-normal text-kumo-subtle")
          .children((optionalLabel ?? "(optional)") as any)
      : null,
    hasTooltip(tooltip)
      ? // Kumo's `<Tooltip render={<Button />}>` hands `cursor-default` to the
        // Button as a prop, so Button's cn merges it (dropping cursor-pointer).
        // TODO(overlays): switch to the real Tooltip once it takes a trigger.
        Button(h, {
          variant: "ghost",
          size: "xs",
          shape: "square",
          "aria-label": tooltipAriaLabel ?? "More information",
          className: "cursor-default",
          id: tooltipId,
          attrs: { "data-base-ui-tooltip-trigger": "" },
          children: Icon(h, InfoIcon, { className: "size-4" }),
        })
      : null,
  ];
};

/**
 * Label for form fields, with an optional "(optional)" indicator and an info
 * tooltip.
 *
 * ```ts
 * Label(h, { showOptional: true, children: "Middle name" })
 * ```
 */
export const Label = <M>(h: Html.H<M>, props: LabelProps<M>) => {
  const { className, htmlFor, asContent = false } = props;
  const tooltipId = hasTooltip(props.tooltip)
    ? autoId(
        h,
        "label-tooltip-trigger",
        scopedHint(h, "label", htmlFor, props.children),
      )
    : undefined;
  if (asContent) {
    return h.span
      .class(cn(labelContentVariants(), className))
      .children(...labelContent(h, props, tooltipId));
  }
  return h.label
    .class(cn(labelVariants(), labelContentVariants(), className))
    .attrs({ for: htmlFor })
    .children(...labelContent(h, props, tooltipId));
};
