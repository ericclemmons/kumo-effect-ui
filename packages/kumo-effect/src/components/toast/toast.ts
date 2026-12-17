/**
 * Toast, on the kit's headless `ToastProvider`.
 *
 * `Toasty` draws the provider, its children and the toast viewport. Any
 * component below it posts toasts by sending to the kit's provider, with
 * the messages `kumoToast` builds:
 *
 * ```ts
 * import { ToastProvider } from "effect/ui/kit"
 *
 * update: {
 *   ClickedSave: ($) => $.send(ToastProvider, kumoToast.add({ title: "Saved", variant: "success" })),
 * }
 * ```
 *
 * Differences from Base UI:
 * - The kit's toast data holds strings only, so `content` and `actions`
 *   aren't supported, and an update doesn't play the bump animation.
 * - The variant travels as the kit's `type`, so variant toasts carry
 *   `data-type` on their parts. The kit also writes `data-toast-root` and
 *   a visually hidden assertive live region inside the viewport.
 * - The viewport is a top-layer popover drawn in place, inside a
 *   `data-base-ui-portal` div (see tooltip.ts).
 */
import { ToastProvider, type ToastItem } from "effect/ui/kit";
import type { Html } from "effect/ui/html";
import { CheckCircleIcon } from "../../icons/phosphor/CheckCircle.ts";
import { InfoIcon } from "../../icons/phosphor/Info.ts";
import { WarningIcon } from "../../icons/phosphor/Warning.ts";
import { WarningOctagonIcon } from "../../icons/phosphor/WarningOctagon.ts";
import { XIcon } from "../../icons/phosphor/X.ts";
import { Icon } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { scopedKey } from "../../utils/scoped-key.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children } from "../../utils/props.ts";
import { Button } from "../button/button.ts";
import { PORTAL_STYLE } from "../tooltip/tooltip.ts";

export const KUMO_TOAST_VARIANTS = {
  root: {
    classes:
      "rounded-lg border border-kumo-fill bg-kumo-control px-4 py-3 shadow-lg text-kumo-default",
    description: "Toast container with background, border, and shadow",
  },
  title: {
    classes: "text-kumo-default text-lg font-semibold",
    description:
      'Toast title matching `<Text variant="heading">`, tinted on status toasts',
  },
  description: {
    classes: "text-kumo-subtle text-base",
    description:
      'Toast description matching `<Text variant="secondary">`, tinted on status toasts',
  },
  close: {
    classes:
      "absolute top-2 end-2 size-5 rounded text-kumo-subtle hover:bg-current/15",
    description: "Button-based close control with variant-aware hover tint",
  },
  variant: {
    default: {
      classes: "border-kumo-fill bg-kumo-base",
      description: "Default toast style",
    },
    success: {
      classes:
        "ring-[0.3px] ring-kumo-success bg-kumo-base [&_[data-toast-icon]]:text-kumo-success [&_[data-toast-title]]:text-kumo-success [&_[data-toast-description]]:text-kumo-success",
      description: "Success toast for confirmations and positive outcomes",
      icon: CheckCircleIcon,
    },
    error: {
      classes:
        "ring-[0.3px] ring-kumo-danger bg-kumo-base [&_[data-toast-icon]]:text-kumo-danger [&_[data-toast-title]]:text-kumo-danger [&_[data-toast-description]]:text-kumo-danger",
      description: "Error toast for critical issues",
      icon: WarningOctagonIcon,
    },
    warning: {
      classes:
        "ring-[0.3px] ring-kumo-warning bg-kumo-base [&_[data-toast-icon]]:text-kumo-warning [&_[data-toast-title]]:text-kumo-warning [&_[data-toast-description]]:text-kumo-warning",
      description: "Warning toast for cautionary messages",
      icon: WarningIcon,
    },
    info: {
      classes:
        "ring-[0.3px] ring-kumo-info bg-kumo-control [&_[data-toast-icon]]:text-kumo-info [&_[data-toast-title]]:text-kumo-info [&_[data-toast-description]]:text-kumo-info",
      description: "Info toast for neutral informational messages",
      icon: InfoIcon,
    },
  },
} as const;

export const KUMO_TOAST_DEFAULT_VARIANTS = { variant: "default" } as const;

export type KumoToastVariant = keyof typeof KUMO_TOAST_VARIANTS.variant;

export interface KumoToastVariantsProps {
  readonly variant?: KumoToastVariant | undefined;
}

const variantOf = (variant: string | undefined): KumoToastVariant =>
  variant !== undefined && variant in KUMO_TOAST_VARIANTS.variant
    ? (variant as KumoToastVariant)
    : KUMO_TOAST_DEFAULT_VARIANTS.variant;

// Kumo's class strings, verbatim. Kept out of `cn(...)` calls, so the
// formatter's Tailwind sort leaves their order, and the class attribute, as
// React's.
const ROOT_BASE_CLASSES =
  "absolute end-0 bottom-0 start-auto z-[calc(1000-var(--toast-index))] me-0 h-[var(--height)] w-full origin-bottom rounded-xl select-none motion-reduce:[transition-property:opacity]";
const ROOT_AFTER_CLASSES =
  "after:absolute after:top-full after:start-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']";
const SURFACE_CLASSES =
  "rounded-xl ring ring-kumo-line bg-clip-padding px-4 py-3 shadow-lg";
const CLOSE_CLASSES =
  "absolute top-2 end-2 size-5 rounded text-kumo-subtle hover:bg-current/15";

export function toastVariants({
  variant = KUMO_TOAST_DEFAULT_VARIANTS.variant,
}: KumoToastVariantsProps = {}) {
  return cn(
    SURFACE_CLASSES,
    KUMO_TOAST_VARIANTS.variant[variantOf(variant)].classes,
  );
}

export interface KumoToastOptions extends KumoToastVariantsProps {
  /** Picked for you when left out; pass one to update or close the toast later. */
  readonly id?: string | undefined;
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  /** Milliseconds before the toast closes, 5000 by default. `0` keeps it. */
  readonly timeout?: number | undefined;
  readonly priority?: "low" | "high" | undefined;
}

let nextToastId = 0;

const toastData = (options: KumoToastOptions) => {
  const { variant, id, ...rest } = options;
  const data: Record<string, unknown> = { ...rest };
  for (const key of Object.keys(data))
    if (data[key] === undefined) delete data[key];
  if (variant !== undefined && variant !== "default") data.type = variant;
  return { id: id ?? `kumo-toast-${++nextToastId}`, ...data };
};

/** Messages for `$.send(ToastProvider, …)`, the counterpart of React's toast manager. */
export const kumoToast = {
  add: (options: KumoToastOptions) => ({
    _tag: "RequestedAdd" as const,
    toast: toastData(options),
  }),
  update: (id: string, options: Omit<KumoToastOptions, "id">) => ({
    _tag: "RequestedUpdate" as const,
    ...toastData({ ...options, id }),
  }),
  close: (id: string) => ({ _tag: "RequestedClose" as const, id }),
};

const ROOT_CLASSES = cn(
  ROOT_BASE_CLASSES,
  "[--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]",
  "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_0.5s_cubic-bezier(0.22,1,0.36,1),opacity_0.5s,height_0.15s]",
  ROOT_AFTER_CLASSES,
  "data-[ending-style]:opacity-0 data-[expanded]:h-[var(--toast-height)] data-[expanded]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--offset-y)))] data-[limited]:opacity-0 data-[starting-style]:[transform:translateY(150%)]",
  "data-[ending-style]:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))] data-[expanded]:data-[ending-style]:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
  "data-[ending-style]:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))] data-[expanded]:data-[ending-style]:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
  "data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))] data-[expanded]:data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
  "data-[ending-style]:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))] data-[expanded]:data-[ending-style]:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
  "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]",
);

// cn("text-kumo-default", textVariants({ variant: "heading" | "secondary" }))
const TOAST_TITLE_CLASSES = "text-kumo-default text-lg font-semibold";
const TOAST_DESCRIPTION_CLASSES = "text-kumo-subtle text-base";

const TOAST_CLOSE_CLASSES: Record<string, string> = {
  success: "text-kumo-success",
  error: "text-kumo-danger",
  warning: "text-kumo-warning",
  info: "text-kumo-info",
};

const TOAST_BACKGROUND_CLASSES: Record<string, string> = {
  success: "bg-kumo-success-tint/20",
  error: "bg-kumo-danger-tint/50",
  warning: "bg-kumo-warning-tint/50",
  info: "bg-kumo-info-tint/50",
};

export interface ToastyProps<M> {
  readonly children?: Children<M> | undefined;
  /** Swipe directions; React reads them from the text direction. @default "ltr" */
  readonly dir?: "ltr" | "rtl" | undefined;
}

type ToastParts = Parameters<
  Parameters<typeof ToastProvider>[1]["view"] & {}
>[0];

const toastView = <M>(
  h: Html.H<M>,
  toasts: ToastParts,
  toast: ToastItem,
  swipe: string,
) => {
  const variant = variantOf(toast.type);
  const config = KUMO_TOAST_VARIANTS.variant[variant];
  return toasts
    .root({
      element: h.div
        .attr("data-kumo-swipe-direction", swipe)
        .class(ROOT_CLASSES)
        // Base UI always sets these; the kit only while dragging, and the
        // root's transform is invalid without them.
        .attr(
          "style",
          "--toast-swipe-movement-x:0px;--toast-swipe-movement-y:0px",
        ) as any,
      toast,
    })
    .children(
      h.div
        .attr("data-kumo-part", "surface")
        .class(cn("relative h-full w-full", toastVariants({ variant })))
        .children(
          h.div.class(
            cn(
              "absolute inset-0 rounded-xl bg-kumo-base/90",
              TOAST_BACKGROUND_CLASSES[variant],
            ),
          ),
          toasts
            .content({
              element: h.div
                .attr("data-kumo-part", "content")
                .class(
                  "isolate flex flex-col gap-1 pe-6 transition-opacity [transition-duration:250ms] data-[behind]:pointer-events-none data-[behind]:opacity-0 data-[expanded]:pointer-events-auto data-[expanded]:opacity-100",
                ) as any,
              toast,
            })
            .children(
              h.div.class("flex items-start gap-2").children(
                "icon" in config
                  ? Icon(h, config.icon, {
                      weight: "fill",
                      className: "-ms-0.5 mt-1 h-4 w-4 shrink-0",
                    }).attr("data-toast-icon", "true")
                  : null,
                h.div.class("flex flex-col gap-1 overflow-hidden").children(
                  toast.title !== undefined
                    ? toasts
                        .title({
                          element: h.h2
                            .attr("data-toast-title", "true")
                            .class(TOAST_TITLE_CLASSES) as any,
                          toast,
                        })
                        // Base UI writes `data-type` on the root and close only.
                        .attr("data-type", undefined)
                        .children(toast.title)
                    : null,
                  toast.description !== undefined
                    ? toasts
                        .description({
                          element: h.p
                            .attr("data-toast-description", "true")
                            .class(TOAST_DESCRIPTION_CLASSES) as any,
                          toast,
                        })
                        // Base UI writes `data-type` on the root and close only.
                        .attr("data-type", undefined)
                        .children(toast.description)
                    : null,
                ),
              ),
              toasts.close({
                element: (
                  Button(h, {
                    variant: "ghost",
                    size: "sm",
                    shape: "square",
                    "aria-label": "Close",
                    className: cn(CLOSE_CLASSES, TOAST_CLOSE_CLASSES[variant]),
                    icon: (h: Html.H<M>) =>
                      Icon(h, XIcon, { className: "h-3 w-3" }),
                  }) as any
                ).attrs({
                  tabindex: "0",
                  // Base UI hides the close button until the stack expands.
                  "aria-hidden": toasts.expanded ? undefined : "true",
                  "data-kumo-part": "close",
                }),
                toast,
              }),
            ),
        ),
    );
};

/**
 * The toast stack and its provider. Mirrors `@cloudflare/kumo`'s `Toasty`
 * (also exported as `ToastProvider` there; here that name is the kit's).
 */
export const Toasty = <M>(h: Html.H<M>, props: ToastyProps<M> = {}) => {
  const swipeDirections =
    props.dir === "rtl"
      ? (["down", "left"] as const)
      : (["down", "right"] as const);
  const swipe = swipeDirections.join(" ");
  // Unique among this render's Toasty instances, like React's `useId`.
  const key = scopedKey(h, "toasty", "kumo-toasty");
  return ToastProvider(h, {
    key,
    props: { swipeDirections: [...swipeDirections] },
    view: (toasts) =>
      fragment(
        h,
        props.children as any,
        h.div
          .attrs({
            id: h.id(`${key}-portal`),
            "data-base-ui-portal": "",
            style: PORTAL_STYLE,
          })
          .children(
            toasts
              .viewport(
                h.div
                  .class(
                    "fixed top-auto end-4 bottom-4 z-1 mx-auto flex w-[calc(100%-2rem)] sm:end-8 sm:bottom-8 sm:w-[340px]",
                  )
                  // The browser's popover box: reset it, as the kit asks.
                  .attr(
                    "style",
                    "inset-inline-start:auto;padding:0;border:0;background:transparent;color:inherit;overflow:visible",
                  ) as any,
              )
              .children(
                ...toasts.toasts.map((toast) =>
                  toastView(h, toasts, toast, swipe),
                ),
              ),
          ),
      ),
  });
};
