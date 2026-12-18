/**
 * Dialog, on the kit's headless `Dialog`.
 *
 * React's compound parts become functions of the root's parts:
 *
 * ```ts
 * Dialog.Root(h, {
 *   children: (dialog) => [
 *     Dialog.Trigger(h, dialog, { render: Button(h, { children: "Open" }) }),
 *     Dialog.Content(h, dialog, { size: "lg", children: [Dialog.Title(h, dialog, { children: "Title" })] }),
 *   ],
 * })
 * ```
 *
 * `role: "alertdialog"` is the kit's AlertDialog setup: `role="alertdialog"`,
 * always modal, and a press outside asks nothing.
 *
 * DOM differences from Base UI: the trigger and portal share a
 * `data-kumo-fragment` span, the portal is the kit's top-layer popover drawn
 * in place, the kit writes `data-dialog-trigger` / `data-dialog-portal`, and
 * there are no focus-guard spans (the kit traps focus without them).
 */
import { Schema } from "effect";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Dialog as KitDialog } from "effect/ui/kit";
import { cn } from "../../utils/cn.ts";
import { restartScopedKeys, scopedKey } from "../../utils/scoped-key.ts";
import { PORTAL_TEXT } from "../tooltip/tooltip.ts";
import { fragment } from "../../utils/overlay.ts";
import type { Children } from "../../utils/props.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

export const KUMO_DIALOG_VARIANTS = {
  size: {
    base: { classes: "sm:w-96", description: "Default dialog width (384px)" },
    sm: {
      classes: "sm:w-72",
      description: "Small dialog for simple confirmations (288px)",
    },
    lg: {
      classes: "sm:w-[32rem]",
      description: "Large dialog for complex content (512px)",
    },
    xl: {
      classes: "sm:w-[48rem]",
      description: "Extra large dialog for detailed views (768px)",
    },
  },
  role: {
    dialog: {
      classes: "",
      description: "Standard dialog for general-purpose modals",
    },
    alertdialog: {
      classes: "",
      description:
        "Alert dialog for confirmation flows requiring explicit user acknowledgment",
    },
  },
} as const;

export const KUMO_DIALOG_DEFAULT_VARIANTS = {
  size: "base",
  role: "dialog",
} as const;

export type KumoDialogSize = keyof typeof KUMO_DIALOG_VARIANTS.size;
export type KumoDialogRole = keyof typeof KUMO_DIALOG_VARIANTS.role;

export interface KumoDialogVariantsProps {
  readonly size?: KumoDialogSize | undefined;
}

// Kumo's string, verbatim. Kept out of `cn(...)`, so the formatter's Tailwind
// sort leaves its order, and the class attribute, as React's.
const POPUP_BASE_CLASSES =
  "shadow-m ring ring-kumo-line fixed top-8 left-1/2 sm:top-16 w-full max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-6rem)] -translate-x-1/2 overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl bg-kumo-base text-kumo-default duration-150 data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0";

export function dialogVariants({
  size = KUMO_DIALOG_DEFAULT_VARIANTS.size,
}: KumoDialogVariantsProps = {}) {
  return cn(
    POPUP_BASE_CLASSES,
    resolveVariant(
      KUMO_DIALOG_VARIANTS.size,
      size,
      KUMO_DIALOG_DEFAULT_VARIANTS.size,
    ).classes,
  );
}

// LayerCard's surface, which Kumo's Dialog renders its popup through.
const LAYER_CARD_SURFACE_CLASSES =
  "overflow-hidden rounded-lg bg-kumo-base shadow-xs ring ring-kumo-line";

const DialogRootMessage = UiSchema.TaggedEnum({
  RequestedOpenDialog: { triggerId: Schema.NullOr(Schema.String) },
  RequestedCloseDialog: {},
});

export const DialogRootEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

/** Base UI's `Dialog.Root` / `AlertDialog.Root` over the kit dialog. */
export const DialogRoot = Html.component({
  name: "KumoDialog",
  props: Schema.Struct({
    open: Schema.optional(Schema.Boolean),
    defaultOpen: Schema.optional(Schema.Boolean),
    modal: Schema.optional(
      Schema.Union([Schema.Boolean, Schema.Literal("trap-focus")]),
    ),
    role: Schema.optional(Schema.Literals(["dialog", "alertdialog"])),
    disablePointerDismissal: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    triggerId: Schema.NullOr(Schema.String),
  }),
  message: DialogRootMessage,
  events: DialogRootEvents,
  restore: false,
}).make({
  init: ($) => ({
    open: $.props.open ?? $.props.defaultOpen ?? false,
    triggerId: null,
  }),
  update: {
    RequestedOpenDialog: ($, { triggerId }) =>
      $.evolve({ open: true, triggerId }).emit(
        DialogRootEvents.ChangedOpen({ open: true }),
      ),
    RequestedCloseDialog: ($) =>
      $.evolve({ open: false }).emit(
        DialogRootEvents.ChangedOpen({ open: false }),
      ),
  },
  parts: (p, model) => {
    const open = p.props.open ?? model.open;
    const alert = p.props.role === "alertdialog";
    const portalId = p.id("portal");
    return p.child(KitDialog, {
      props: {
        open,
        triggerId: model.triggerId,
        modal: alert ? true : (p.props.modal ?? true),
        ...(alert || p.props.disablePointerDismissal
          ? { disablePointerDismissal: true }
          : {}),
      },
      onEmit: {
        RequestedOpen: ({ triggerId }) =>
          DialogRootMessage.RequestedOpenDialog({ triggerId }),
        RequestedClose: () => DialogRootMessage.RequestedCloseDialog(),
        Settled: () => undefined,
      },
      parts: (dialog) => ({
        open,
        mounted: dialog.mounted,
        trigger: p.part(dialog.trigger, (b) =>
          b.attrs({ tabindex: "0", "data-base-ui-click-trigger": "" }),
        ),
        portal: p.part(dialog.portal, (b) =>
          b
            .attrs({ id: portalId, "data-base-ui-portal": "" })
            .style(PORTAL_TEXT as Html.Style),
        ),
        backdrop: p.part(dialog.backdrop, (b) =>
          b.attrs({ role: "presentation" }),
        ),
        popup: p.part(dialog.popup, (b) =>
          b.attrs({
            tabindex: "-1",
            "data-base-ui-focusable": "",
            ...(alert ? { role: "alertdialog" } : {}),
          }),
        ),
        title: dialog.title,
        description: dialog.description,
        close: dialog.close,
      }),
    });
  },
});

export type DialogParts = Parameters<
  NonNullable<Parameters<typeof DialogRoot>[1]["view"]>
>[0];

const defined = <T extends Record<string, unknown>>(record: T) =>
  Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  ) as {
    [K in keyof T]: Exclude<T[K], undefined>;
  };

export interface DialogRootProps<M> {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  readonly modal?: boolean | "trap-focus" | undefined;
  /** @default "dialog" */
  readonly role?: KumoDialogRole | undefined;
  readonly disablePointerDismissal?: boolean | undefined;
  /** Tells several dialogs under one parent apart. */
  readonly key?: string | undefined;
  /** The trigger and the content, drawn with the dialog's parts. */
  readonly children: (dialog: DialogParts) => ReadonlyArray<View.Input<M, any>>;
}

const Root = <M>(h: Html.H<M>, props: DialogRootProps<M>) =>
  DialogRoot(h, {
    // Sibling instances would otherwise share a key, and only one would mount.
    key: props.key ?? scopedKey(h, "dialog", "dialog"),
    props: defined({
      open: props.open,
      defaultOpen: props.defaultOpen,
      modal: props.modal,
      role: props.role,
      disablePointerDismissal: props.disablePointerDismissal,
    }),
    onEmit: { ChangedOpen: ({ open }) => props.onOpenChange?.(open) },
    view: restartScopedKeys(h, (dialog) => fragment(h, ...props.children(dialog))),
  });

type RenderElement = View.PartTarget<"button">;

export interface DialogTriggerProps<M> {
  readonly children?: Children<M> | undefined;
  readonly className?: string | undefined;
  /** Element to render as the trigger, such as `Button(h, {...})`. */
  readonly render?: RenderElement | undefined;
}

// Base UI hands a part's props to the rendered component: its className is
// merged through the component's `cn`, and its data-* win.
const renderAs = (element: any, className: string | undefined) =>
  className
    ? element.attr("class", cn(element.elementAttrs?.class, className))
    : element;

const button = <M>(
  h: Html.H<M>,
  props: DialogTriggerProps<M>,
  part: string,
) => {
  const element = props.render
    ? renderAs(props.render, props.className)
    : h.button
        .attr("type", "button")
        .class(props.className ?? "")
        .children(props.children as any);
  return (element as any).attrs({
    "data-kumo-component": "Dialog",
    "data-kumo-part": part,
  });
};

const Trigger = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  props: DialogTriggerProps<M> = {},
) => dialog.trigger(button(h, props, "trigger"));

const Close = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  props: DialogTriggerProps<M> = {},
) => dialog.close(button(h, props, "close").attr("tabindex", "0"));

export interface DialogProps<M> extends KumoDialogVariantsProps {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  readonly style?: Html.Style | undefined;
}

const Content = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  props: DialogProps<M> = {},
) => {
  if (!dialog.mounted && !dialog.open) return null;
  const { size = KUMO_DIALOG_DEFAULT_VARIANTS.size } = props;
  const backdrop = dialog.backdrop(
    h.div.class(
      "fixed inset-0 bg-kumo-recessed opacity-80 transition-all duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0",
    ),
  );
  return dialog.portal(h.div)?.children(
    backdrop,
    dialog
      .popup(
        h.div
          .class(
            cn(
              LAYER_CARD_SURFACE_CLASSES,
              cn(dialogVariants({ size }), props.className),
            ),
          )
          .style({
            transitionProperty: "scale, opacity",
            transitionTimingFunction:
              "var(--default-transition-timing-function)",
            "--tw-shadow":
              "0 20px 25px -5px rgb(0 0 0 / 0.03), 0 8px 10px -6px rgb(0 0 0 / 0.03)",
            ...(props.style as object),
          } as Html.Style),
      )
      .children(props.children as any),
  );
};

export interface DialogTextProps<M> {
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
}

const Title = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  props: DialogTextProps<M> = {},
) =>
  dialog
    .title(h.h2.class(cn("text-pretty", props.className)))
    .children(props.children as any);

const Description = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  props: DialogTextProps<M> = {},
) =>
  dialog
    .description(h.p.class(props.className ?? ""))
    .children(props.children as any);

/** Dialog compound component. Mirrors `@cloudflare/kumo`'s `Dialog`; `Dialog.Content` is React's `<Dialog>`. */
export const Dialog = { Root, Trigger, Content, Title, Description, Close };
