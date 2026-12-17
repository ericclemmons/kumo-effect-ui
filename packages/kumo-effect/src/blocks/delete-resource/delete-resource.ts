/**
 * DeleteResource block: a Dialog that asks the user to type the resource's
 * name before deleting it.
 *
 * The parent owns `open` and `isDeleting`; the block owns the typed
 * confirmation and the copy feedback, and resets both when `open` turns
 * false, as React's effect does. `onOpenChange` and `onDelete` are messages.
 */
import { Schema } from "effect";
import { Command, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Banner } from "../../components/banner/banner.ts";
import { Button } from "../../components/button/button.ts";
import { Dialog } from "../../components/dialog/dialog.ts";
import { Input } from "../../components/input/input.ts";
import { Icon } from "../../icons/icon.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { CopyIcon } from "../../icons/phosphor/Copy.ts";
import { WarningCircleIcon } from "../../icons/phosphor/WarningCircle.ts";
import { XIcon } from "../../icons/phosphor/X.ts";
import { cn } from "../../utils/cn.ts";
import { CopyText, Wait } from "../../utils/copy.ts";

export const KUMO_DELETE_RESOURCE_VARIANTS = {
  size: {
    sm: {
      classes: "",
      description: "Small dialog for simple delete confirmations",
    },
    base: {
      classes: "",
      description: "Default delete confirmation dialog size",
    },
  },
} as const;

export const KUMO_DELETE_RESOURCE_DEFAULT_VARIANTS = {
  size: "base",
} as const;

export type KumoDeleteResourceSize =
  keyof typeof KUMO_DELETE_RESOURCE_VARIANTS.size;

export interface KumoDeleteResourceVariantsProps {
  readonly size?: KumoDeleteResourceSize | undefined;
}

const COPIED_FEEDBACK_MS = 1500;

// A Button without `title` is its element, so Dialog.Close can render it.
type UntitledButton = View.PartTarget<"button">;

const Message = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ChangedConfirmation: { value: Schema.String },
  ClickedCopy: {},
  ClickedDelete: {},
  Closed: {},
  CompletedCopy: { ok: Schema.Boolean, attempt: Schema.Number },
  ElapsedFeedback: { attempt: Schema.Number },
});

export const DeleteResourceEvents = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  RequestedDelete: {},
});

const Props = Schema.Struct({
  open: Schema.Boolean,
  resourceType: Schema.String,
  resourceName: Schema.String,
  isDeleting: Schema.Boolean,
  caseSensitive: Schema.Boolean,
  deleteButtonText: Schema.optional(Schema.String),
  size: Schema.Literals(["sm", "base"]),
  className: Schema.optional(Schema.String),
  errorMessage: Schema.optional(Schema.String),
});

const isConfirmed = (
  props: { readonly caseSensitive: boolean; readonly resourceName: string },
  input: string,
) => {
  const normalize = (str: string) =>
    props.caseSensitive ? str : str.toLowerCase();
  return normalize(input) === normalize(props.resourceName);
};

/** The stateful DeleteResource. Use `DeleteResource(h, props)`. */
export const DeleteResourceComponent = Html.component({
  name: "DeleteResource",
  props: Props,
  model: Schema.Struct({
    confirmationInput: Schema.String,
    copied: Schema.Boolean,
    attempt: Schema.Number,
  }),
  message: Message,
  events: DeleteResourceEvents,
  restore: false,
}).make({
  init: () => ({ confirmationInput: "", copied: false, attempt: 0 }),
  onPropsChange: (props, previous) =>
    previous.open && !props.open ? Message.Closed() : undefined,
  update: {
    ChangedOpen: ($, { open }) =>
      $.emit(DeleteResourceEvents.ChangedOpen({ open })),
    ChangedConfirmation: ($, { value }) =>
      $.evolve({ confirmationInput: value }),
    ClickedCopy: ($) => {
      if (!$.props.open) return $;
      const attempt = $.model.attempt + 1;
      return $.evolve({ attempt }).run(
        Command.map(CopyText.make({ text: $.props.resourceName }), (ok) =>
          Message.CompletedCopy({ ok, attempt }),
        ),
      );
    },
    ClickedDelete: ($) =>
      !isConfirmed($.props, $.model.confirmationInput) || $.props.isDeleting
        ? $
        : $.emit(DeleteResourceEvents.RequestedDelete()),
    Closed: ($) =>
      $.evolve({
        confirmationInput: "",
        copied: false,
        attempt: $.model.attempt + 1,
      }),
    CompletedCopy: ($, { ok, attempt }) =>
      !ok || attempt !== $.model.attempt
        ? $
        : $.evolve({ copied: true }).run(
            Command.map(Wait.make({ ms: COPIED_FEEDBACK_MS }), () =>
              Message.ElapsedFeedback({ attempt }),
            ),
          ),
    ElapsedFeedback: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copied: false }) : $,
  },
  view: (h, { confirmationInput, copied }) => {
    const p = h.props;
    const { resourceName, isDeleting } = p;
    const confirmed = isConfirmed(p, confirmationInput);
    return Dialog.Root(h, {
      open: p.open,
      onOpenChange: (open) => Message.ChangedOpen({ open }),
      children: (dialog) => [
        Dialog.Content(h, dialog, {
          size: p.size,
          className: cn("p-0", p.className),
          children: [
            h.div
              .class(
                "flex items-center justify-between border-b border-kumo-line px-6 py-4",
              )
              .children(
                Dialog.Title(h, dialog, {
                  className: "text-lg font-semibold",
                  children: ["Delete ", resourceName],
                }),
                Dialog.Close(h, dialog, {
                  render: Button(h, {
                    variant: "ghost",
                    shape: "square",
                    size: "sm",
                    "aria-label": "Close",
                    disabled: isDeleting,
                    children: Icon(h, XIcon, { size: 18 }),
                  }) as UntitledButton,
                }),
              ),
            h.div.class("flex flex-col gap-4 p-6").children(
              h.div.class("flex flex-col gap-2").children(
                p.errorMessage
                  ? Banner(h, {
                      icon: Icon(h, WarningCircleIcon),
                      variant: "error",
                      children: p.errorMessage,
                    })
                  : null,
                h.p
                  .class("max-w-prose text-base text-pretty text-kumo-subtle")
                  .children(
                    "This action cannot be undone. This will permanently delete the",
                    " ",
                    h.span
                      .class("font-medium text-kumo-default")
                      .children(resourceName),
                    " ",
                    p.resourceType.toLowerCase(),
                    ".",
                  ),
              ),
              h.div.class("flex flex-col gap-2").children(
                h.div.class("flex items-center gap-1.5 text-base").children(
                  h.span.children(
                    "Type",
                    " ",
                    h.button
                      .class(
                        "group inline rounded-md bg-kumo-tint px-2 py-1 font-mono text-sm font-semibold hover:cursor-pointer hover:bg-kumo-fill",
                      )
                      .attr("aria-label", `Copy ${resourceName} to clipboard`)
                      .on("click", Message.ClickedCopy())
                      .children(
                        resourceName,
                        copied
                          ? Icon(h, CheckIcon, {
                              size: 12,
                              weight: "bold",
                              className: "ml-1.5 inline",
                            })
                          : Icon(h, CopyIcon, {
                              size: 12,
                              weight: "bold",
                              className:
                                "ml-1.5 inline text-kumo-subtle group-hover:text-kumo-default",
                            }),
                      ),
                    " ",
                    "to confirm:",
                  ),
                ),
                Input(h, {
                  placeholder: resourceName,
                  value: confirmationInput,
                  onValueChange: (value) =>
                    Message.ChangedConfirmation({ value }),
                  disabled: isDeleting,
                  autoComplete: "off",
                  spellCheck: false,
                  "aria-label": `Type ${resourceName} to confirm deletion`,
                  className: "w-full",
                  attrs: { autocorrect: "off", autocapitalize: "off" },
                }),
              ),
            ),
            h.div
              .class(
                "flex justify-end gap-3 border-t border-kumo-line px-6 py-4",
              )
              .children(
                Dialog.Close(h, dialog, {
                  render: Button(h, {
                    variant: "secondary",
                    disabled: isDeleting,
                    children: "Cancel",
                  }) as UntitledButton,
                }),
                Button(h, {
                  variant: "destructive",
                  onClick: Message.ClickedDelete(),
                  disabled: !confirmed || isDeleting,
                  loading: isDeleting,
                  children: p.deleteButtonText || `Delete ${p.resourceType}`,
                }),
              ),
          ],
        }),
      ],
    });
  },
});

/** DeleteResource props. Mirrors `@cloudflare/kumo`'s `DeleteResourceProps`. */
export interface DeleteResourceProps<
  M,
> extends KumoDeleteResourceVariantsProps {
  /** Whether the dialog is open */
  readonly open: boolean;
  /** Message sent when the open state changes */
  readonly onOpenChange?: ((open: boolean) => M | undefined) | undefined;
  /** The type of resource being deleted (e.g., "Zone", "Worker", "KV Namespace") */
  readonly resourceType: string;
  /** The name of the specific resource being deleted */
  readonly resourceName: string;
  /** Message sent when delete is confirmed */
  readonly onDelete?: M | undefined;
  /** Whether the delete action is in progress */
  readonly isDeleting?: boolean | undefined;
  /** Whether the confirmation input should be case-sensitive (default: true) */
  readonly caseSensitive?: boolean | undefined;
  /** Custom delete button text (defaults to "Delete {resourceType}") */
  readonly deleteButtonText?: string | undefined;
  /** Additional className for the dialog */
  readonly className?: string | undefined;
  /** Error message to display if the delete action fails */
  readonly errorMessage?: string | undefined;
  /** Tells several DeleteResources under one parent apart. Defaults to `resourceName`. */
  readonly key?: string | undefined;
}

const defined = <T extends object>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;

/** A confirmation dialog that asks for the resource's name before deleting it. */
export const DeleteResource = <M>(
  h: Html.H<M>,
  props: DeleteResourceProps<M>,
) =>
  DeleteResourceComponent(h, {
    key: props.key ?? props.resourceName,
    props: defined({
      open: props.open,
      resourceType: props.resourceType,
      resourceName: props.resourceName,
      isDeleting: props.isDeleting ?? false,
      caseSensitive: props.caseSensitive ?? true,
      deleteButtonText: props.deleteButtonText,
      size: props.size ?? KUMO_DELETE_RESOURCE_DEFAULT_VARIANTS.size,
      className: props.className,
      errorMessage: props.errorMessage,
    }) as never,
    onEmit: {
      ChangedOpen: ({ open }) => props.onOpenChange?.(open),
      RequestedDelete: () => props.onDelete,
    },
  });
