/**
 * Port of @cloudflare/kumo's artifacts-actions.tsx: Fork, Delete and Clone,
 * the ⋮ repository menu and its phone action sheet.
 *
 * Which menu or dialog is open, the fork name and the delete confirmation
 * live in the root's `ui` state; `onForkRepo` and `onDeleteRepo` run through
 * `view.runAction`. The clone panel is a child component: it owns the
 * minted token, the copy feedback and the clipboard write. React reads the
 * compact layout from a CSS variable; here it's `toolbarMode === "mobile"`.
 */
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Banner } from "../../components/banner/banner.ts";
import { Button, type ButtonProps } from "../../components/button/button.ts";
import { ClipboardText } from "../../components/clipboard-text/clipboard-text.ts";
import { DropdownMenu } from "../../components/dropdown/dropdown.ts";
import { Input } from "../../components/input/input.ts";
import { LayerDialog } from "../../components/layer-dialog/layer-dialog.ts";
import { Loader } from "../../components/loader/loader.ts";
import { Popover } from "../../components/popover/popover.ts";
import { tooltipTrigger } from "../../components/tooltip/tooltip.ts";
import { Icon, type IconData } from "../../icons/icon.ts";
import { ArrowClockwiseIcon } from "../../icons/phosphor/ArrowClockwise.ts";
import { CheckIcon } from "../../icons/phosphor/Check.ts";
import { CodeIcon } from "../../icons/phosphor/Code.ts";
import { CopyIcon } from "../../icons/phosphor/Copy.ts";
import { DotsThreeVerticalIcon } from "../../icons/phosphor/DotsThreeVertical.ts";
import { DownloadSimpleIcon } from "../../icons/phosphor/DownloadSimple.ts";
import { EyeIcon } from "../../icons/phosphor/Eye.ts";
import { GitForkIcon } from "../../icons/phosphor/GitFork.ts";
import { LockSimpleIcon } from "../../icons/phosphor/LockSimple.ts";
import { TerminalIcon } from "../../icons/phosphor/Terminal.ts";
import { TrashIcon } from "../../icons/phosphor/Trash.ts";
import { WarningIcon } from "../../icons/phosphor/Warning.ts";
import { WarningCircleIcon } from "../../icons/phosphor/WarningCircle.ts";
import { cn } from "../../utils/cn.ts";
import { Wait } from "../../utils/copy.ts";
import { fragment } from "../../utils/overlay.ts";
import type { ActionState, ArtifactsView } from "./artifacts-context.ts";
import { toError } from "./artifacts-data.ts";
import { useDisplayedFilePath } from "./artifacts-files.ts";
import type { ArtifactsLabels } from "./artifacts-labels.ts";
import {
  findPreview,
  MAX_PREVIEW_BYTES,
  previewByteLimit,
} from "./artifacts-previews.ts";
import {
  ArtifactsEmpty,
  ArtifactsErrorState,
  ArtifactsFileLabel,
  SHEET_ROW_CLASSES,
  useCopyText,
} from "./artifacts-shared.ts";
import type {
  ArtifactsError,
  ArtifactsFile,
  ArtifactsLocation,
  ArtifactsNewToken,
  ArtifactsRepo,
  ArtifactsRepoTarget,
  ArtifactsTokenScope,
} from "./artifacts-types.ts";
import {
  baseName,
  countLines,
  defaultCloneCommands,
  downloadFile,
  formatBytes,
  httpsRemote,
  NAME_MAX_LENGTH,
  NAME_PATTERN,
  quotaErrorMessage,
} from "./artifacts-utils.ts";

/** Kumo Button props the action parts pass to their trigger. */
export type ArtifactsActionButtonProps = Pick<
  ButtonProps<never>,
  "variant" | "size" | "className"
> & {
  /** The trigger's text. */
  label?: string | undefined;
};

/** Fork, as a button that opens a dialog asking for the new name. Calls `onForkRepo`, then opens the fork. */
export function ArtifactsForkButton<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { variant, size = "sm", className, label }: ArtifactsActionButtonProps = {},
) {
  const { location, props, labels } = view;
  if (!props.onForkRepo || !location) return null;
  const open = view.ui("forkButton.open", false);
  return fragment(
    h,
    Button(h, {
      size,
      ...(variant && { variant }),
      className: cn(className),
      icon: Icon(h, GitForkIcon),
      onClick: view.setUi("forkButton.open", true),
      children: label ?? labels.fork,
    }),
    ForkDialog(h, view, {
      owner: "forkButton",
      open,
      close: { "forkButton.open": false },
    }),
  );
}

/** Delete, as a button that opens a dialog asking to confirm. Calls `onDeleteRepo`, then goes back to the list. */
export function ArtifactsDeleteButton<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    variant = "secondary-destructive",
    size = "sm",
    className,
    label,
  }: ArtifactsActionButtonProps = {},
) {
  const { location, props, labels } = view;
  if (!props.onDeleteRepo || !location) return null;
  const open = view.ui("deleteButton.open", false);
  return fragment(
    h,
    Button(h, {
      size,
      ...(variant && { variant }),
      className: cn(className),
      icon: Icon(h, TrashIcon),
      ...(label
        ? { children: label }
        : {
            shape: "square" as const,
            "aria-label": labels.deleteLabel(location.repo),
          }),
      onClick: view.setUi("deleteButton.open", true),
    }),
    DeleteDialog(h, view, {
      owner: "deleteButton",
      open,
      close: { "deleteButton.open": false },
    }),
  );
}

// Let the same container query size the controls and choose their interaction.
const ACTION_LAYOUT =
  "@max-[640px]/artifacts:[--artifacts-compact:1] @min-[640px]/artifacts:[--artifacts-compact:0]";

type RepoDialog = "actions" | "clone" | "fork" | "delete";

/**
 * The ⋮ menu: Fork and Delete (with `onForkRepo`, `onDeleteRepo`), each
 * opening a dialog. Below 640px the same button opens an action sheet instead:
 * Clone (with `onCreateToken`), Fork and Tokens, then the open file’s
 * alternate view, Copy path and Download, then Delete.
 */
export function ArtifactsRepoMenu<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: { className?: string | undefined } = {},
) {
  const { location, props, labels, queries, toolbarMode, repoState, canClone } =
    view;
  const path = useDisplayedFilePath(view);
  const mobile = toolbarMode === "mobile";
  // Portaled actions can outlive a hidden trigger when a panel is resized.
  const menuOpen = view.ui("repoMenu.open", false) && !mobile;
  const chosen = view.ui<RepoDialog | null>("repoMenu.dialog", null);
  const dialog = chosen === "actions" && !mobile ? null : chosen;
  if (!location) return null;
  const hasClone = !repoState.isEmptyRepo && canClone;
  const hasDesktopActions = Boolean(
    props.onForkRepo ||
    props.onDeleteRepo ||
    (repoState.isEmptyRepo && props.tokens),
  );
  const hasOpenFile = Boolean(path && queries.file?.data);
  const hasPhoneActions =
    hasDesktopActions || hasClone || Boolean(props.tokens) || hasOpenFile;
  if (!hasPhoneActions) return null;
  const choose = (next: RepoDialog | null) =>
    view.setUi("repoMenu.dialog", next);
  const onOpenChange = (open: boolean) => (!open ? choose(null) : undefined);
  return fragment(
    h,
    DropdownMenu.Root(h, {
      key: "repo-menu",
      open: menuOpen,
      onOpenChange: (open) =>
        open && mobile ? choose("actions") : view.setUi("repoMenu.open", open),
      children: (menu) => [
        // Kumo's Button draws a titled button inside a tooltip; a menu
        // trigger takes the plain button, with the tooltip around it.
        tooltipTrigger(
          h,
          DropdownMenu.Trigger(h, menu, {
            render: Button(h, {
              size: "sm",
              shape: "square",
              variant: "ghost",
              // A thumb-sized target on phones; Button has no per-breakpoint size.
              className: cn(
                ACTION_LAYOUT,
                !hasDesktopActions && "@min-[640px]/artifacts:hidden",
                "@max-[640px]/artifacts:size-10",
                className,
              ),
              // The same 20px as the back arrow beside it on phones.
              icon: Icon(h, DotsThreeVerticalIcon, {
                weight: "bold",
                className: "@max-[640px]/artifacts:size-5",
              }),
              "aria-label": labels.repositoryActions,
            }) as never,
          }) as never,
          labels.repositoryActions,
        ),
        DropdownMenu.Content(h, menu, {
          children: [
            repoState.isEmptyRepo && props.tokens
              ? DropdownMenu.Item(h, menu, {
                  icon: LockSimpleIcon,
                  onClick: view.navigate({ ...location, tab: "tokens" }),
                  children: labels.tokens,
                })
              : null,
            props.onForkRepo
              ? DropdownMenu.Item(h, menu, {
                  icon: GitForkIcon,
                  onClick: choose("fork"),
                  children: labels.fork,
                })
              : null,
            props.onDeleteRepo
              ? DropdownMenu.Item(h, menu, {
                  icon: TrashIcon,
                  variant: "danger",
                  onClick: choose("delete"),
                  children: labels.delete,
                })
              : null,
          ],
        }),
      ],
    }),
    LayerDialog.Root(h, {
      key: "repo-actions",
      open: dialog === "actions",
      onOpenChange,
      children: (sheet) => [
        LayerDialog.Content(h, sheet, {
          children: [
            LayerDialog.Title(h, sheet, { children: labels.repositoryActions }),
            LayerDialog.Body(h, sheet, {
              children: RepoActionRows(h, view, path),
            }),
          ],
        }),
      ],
    }),
    hasClone
      ? CloneSheet(h, view, {
          key: "repo-clone",
          open: dialog === "clone",
          onOpenChange,
        })
      : null,
    props.onForkRepo
      ? ForkDialog(h, view, {
          owner: "repoMenu",
          open: dialog === "fork",
          close: { "repoMenu.dialog": null },
        })
      : null,
    props.onDeleteRepo
      ? DeleteDialog(h, view, {
          owner: "repoMenu",
          open: dialog === "delete",
          close: { "repoMenu.dialog": null },
        })
      : null,
  );
}

/** One row of the phone action sheet. */
export function SheetAction<M>(
  h: Html.H<M>,
  {
    icon,
    label,
    hint,
    danger,
    disabled,
    onClick,
  }: {
    icon: IconData;
    label: string;
    hint?: string | undefined;
    danger?: boolean | undefined;
    disabled?: boolean | undefined;
    onClick?: M | undefined;
  },
) {
  return h.li.children(
    h.button
      .attr("type", "button")
      .disabled(Boolean(disabled))
      .class(
        cn(
          SHEET_ROW_CLASSES,
          "disabled:cursor-default disabled:opacity-50",
          danger && "text-kumo-danger",
        ),
      )
      .on("click", () => onClick)
      .children(
        Icon(h, icon, {
          className: cn(
            "size-5 shrink-0",
            danger ? "text-kumo-danger" : "text-kumo-subtle",
          ),
        }).attr("aria-hidden", "true"),
        h.span.class("grid min-w-0 flex-1").children(
          h.span.class("truncate").children(label),
          hint
            ? ArtifactsFileLabel(h, {
                name: hint,
                className: "text-sm text-kumo-subtle",
              })
            : null,
        ),
      ),
  );
}

// React's `canDownload`, `FileDetails` and `useFileView` live in
// artifacts-files.tsx; the sheet needs only these parts of them.
const canDownload = (data: ArtifactsFile) =>
  Boolean(data.url) || !data.isBinary;

const fileDetails = (view: ArtifactsView<unknown>, file: ArtifactsFile) => {
  const count = file.isBinary
    ? undefined
    : (file.lineCount ?? countLines(file.file.contents));
  return `${count !== undefined ? `${view.labels.lines(count)} · ` : ""}${formatBytes(view.fileSize)}`;
};

/** The open file, and the switch between its preview and its code. */
function fileView<M>(view: ArtifactsView<M>, path: string | undefined) {
  const { queries, fileSize: size, location, labels } = view;
  const loaded = queries.file?.data;
  const data =
    !path || !loaded
      ? undefined
      : path === loaded.path
        ? loaded
        : { ...loaded, path };
  const kind = !data ? undefined : data.isBinary ? "binary" : "text";
  const largeText = kind === "text" && size > MAX_PREVIEW_BYTES;
  const match = data && findPreview(view.previews, data);
  const preview =
    largeText && size > previewByteLimit(match) ? undefined : match;
  const shown =
    preview && !(kind === "text" && location?.plain)
      ? "preview"
      : kind === "text"
        ? "code"
        : undefined;
  const showView = (next: string): ArtifactsLocation | null =>
    location && path
      ? {
          repo: location.repo,
          ref: location.ref,
          file: path,
          plain: next === "code" || undefined,
        }
      : null;
  const alternate =
    preview && kind === "text"
      ? shown === "preview"
        ? { icon: CodeIcon, label: labels.showCode, to: showView("code") }
        : {
            icon: EyeIcon,
            label: preview.label ?? labels.showPreview,
            to: showView("preview"),
          }
      : undefined;
  return { data, alternate };
}

/**
 * Closes the sheet and goes to `to`. One message can't do both, so it rides
 * on an action that resolves at once.
 */
const closeAndGo = <M>(view: ArtifactsView<M>, to: ArtifactsLocation) =>
  view.runAction("repoMenu.go", () => Promise.resolve(), {
    set: { "repoMenu.dialog": null },
    navigate: () => to,
  });

/** The action sheet's rows, grouped: the repository, the open file, then Delete on its own. */
function RepoActionRows<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  path: string | undefined,
) {
  const {
    queries,
    location,
    props,
    labels,
    repoState: { isEmptyRepo: emptyRepo },
    canClone: cloneAllowed,
  } = view;
  const { data: file, alternate } = fileView(view, path);
  if (!location) return null;
  const choose = (next: RepoDialog | null) =>
    view.setUi("repoMenu.dialog", next);
  const groups: Array<{ key: string; group: unknown }> = [];
  const canClone = !emptyRepo && cloneAllowed;
  if (canClone || props.onForkRepo || Boolean(props.tokens)) {
    groups.push({
      key: "repo",
      group: h.ul.class("m-0 list-none p-0").children(
        canClone
          ? SheetAction(h, {
              icon: TerminalIcon,
              label: labels.clone,
              disabled: !queries.repo?.data,
              onClick: choose("clone"),
            })
          : null,
        props.onForkRepo
          ? SheetAction(h, {
              icon: GitForkIcon,
              label: labels.fork,
              onClick: choose("fork"),
            })
          : null,
        props.tokens
          ? SheetAction(h, {
              icon: LockSimpleIcon,
              label: labels.tokens,
              onClick: closeAndGo(view, {
                repo: location.repo,
                ref: location.ref,
                tab: "tokens",
              }),
            })
          : null,
      ),
    });
  }
  if (file) {
    groups.push({
      key: "file",
      group: h.ul
        .class("m-0 min-w-0 list-none p-0 [contain:inline-size]")
        .children(
          h.li
            .class("grid min-w-0 gap-0.5 py-1 text-xs text-kumo-subtle")
            .children(
              ArtifactsFileLabel(h, {
                name: baseName(file.path),
                className: "font-medium",
              }),
              h.span.children(
                fileDetails(view as ArtifactsView<unknown>, file),
              ),
            ),
          alternate
            ? SheetAction(h, {
                icon: alternate.icon,
                label: alternate.label,
                onClick: alternate.to
                  ? closeAndGo(view, alternate.to)
                  : choose(null),
              })
            : null,
          useCopyText(h, {
            key: "copy-path",
            text: path ?? "",
            labels,
            render: (h, { copied, copy }) =>
              SheetAction(h, {
                icon: copied ? CheckIcon : CopyIcon,
                label: copied ? labels.copied : labels.copyPath,
                hint: file.path,
                onClick: copy,
              }),
          }),
          canDownload(file)
            ? SheetAction(h, {
                icon: DownloadSimpleIcon,
                label: labels.download,
                onClick: view.runAction("repoMenu.download", async () =>
                  downloadFile(file),
                ),
              })
            : null,
        ),
    });
  }
  if (props.onDeleteRepo) {
    groups.push({
      key: "delete",
      group: h.ul.class("m-0 list-none p-0").children(
        SheetAction(h, {
          icon: TrashIcon,
          label: labels.deleteRepository,
          danger: true,
          onClick: choose("delete"),
        }),
      ),
    });
  }
  return groups.map(({ key, group }, index) =>
    h.div
      .key(key)
      .children(index > 0 ? LayerDialog.Separator(h) : null, group as any),
  );
}

function cloneScope(allowWriteTokens?: boolean): ArtifactsTokenScope {
  return allowWriteTokens ? "write" : "read";
}

/** Clone in a LayerDialog: a bottom sheet on phones. */
function CloneSheet<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    key,
    open,
    onOpenChange,
  }: {
    key: string;
    open: boolean;
    onOpenChange: (open: boolean) => M | undefined;
  },
) {
  const { location, labels, props } = view;
  return LayerDialog.Root(h, {
    key,
    open,
    onOpenChange,
    children: (sheet) => [
      LayerDialog.Content(h, sheet, {
        children: [
          LayerDialog.Title(h, sheet, {
            children: labels.cloneTitle(location?.repo ?? ""),
          }),
          LayerDialog.Description(h, sheet, {
            children: h.span
              .class("block text-pretty")
              .children(
                labels.cloneDescription(cloneScope(props.allowWriteTokens)),
              ),
          }),
          LayerDialog.Body(h, sheet, {
            children: h.div
              .class("grid gap-3.5 text-pretty")
              .children(open ? CloneBody(h, view, { size: "lg" }) : null),
          }),
        ],
      }),
    ],
  });
}

interface ActionDialogProps {
  /** Tells the button's dialog from the menu's apart in `ui`. */
  owner: string;
  open: boolean;
  /** The `ui` writes that close it: React's `onOpenChange(false)`. */
  close: Readonly<Record<string, unknown>>;
}

const actionError = (labels: ArtifactsLabels, action: ActionState) =>
  action && "error" in action
    ? (quotaErrorMessage(action.error) ?? labels.somethingWentWrong)
    : undefined;

/** Ask for the new name and restore the suggestion when the dialog closes. */
function ForkDialog<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { owner, open, close }: ActionDialogProps,
) {
  const { location, props, labels, target } = view;
  const formId = h.id(`${owner}-fork`);
  const source = location?.repo ?? "";
  const suggestion = `${source.slice(0, NAME_MAX_LENGTH - "-fork".length)}-fork`;
  const nameKey = `${owner}.forkName`;
  const actionKey = `${owner}:fork`;
  const name = view.ui(nameKey, suggestion);
  const action = view.ui<ActionState>(actionKey, undefined);
  const pending = Boolean(action && "pending" in action);
  const error = actionError(labels, action);
  const valid = NAME_PATTERN.test(name.trim());
  const nameError = name.trim() && !valid ? labels.nameRule : undefined;
  const reset = { ...close, [nameKey]: suggestion, [actionKey]: undefined };

  const submit =
    valid && !pending && props.onForkRepo && target
      ? view.runAction(
          actionKey,
          () => props.onForkRepo!(name.trim(), target),
          {
            set: { ...close, [nameKey]: suggestion },
            navigate: (fork) => ({ repo: (fork as ArtifactsRepo).name }),
          },
        )
      : undefined;

  return LayerDialog.Root(h, {
    key: `${owner}-fork`,
    open,
    dismissDisabled: pending,
    onOpenChange: (next) => (!next ? view.setUis(reset) : undefined),
    children: (dialog) => [
      LayerDialog.Content(h, dialog, {
        size: "sm",
        children: [
          LayerDialog.Title(h, dialog, {
            children: h.span
              .class("line-clamp-2 wrap-anywhere")
              .children(labels.forkTitle(source)),
          }),
          LayerDialog.Body(h, dialog, {
            children: h.form
              .attr("id", formId)
              .class("grid gap-4 text-pretty")
              .on("submit", () => submit, { preventDefault: "always" })
              .children(
                Input(h, {
                  label: labels.forkName,
                  maxLength: NAME_MAX_LENGTH,
                  required: true,
                  spellCheck: false,
                  disabled: pending,
                  value: name,
                  ...(nameError && { error: nameError }),
                  onValueChange: (value) => view.setUi(nameKey, value),
                }),
                error
                  ? Banner(h, {
                      variant: "error",
                      title: labels.forkFailed,
                      description: error,
                    })
                  : null,
              ),
          }),
          LayerDialog.Actions(h, dialog, {
            dismissLabel: labels.cancel,
            children: LayerDialog.Action(h, dialog, {
              type: "submit",
              form: formId,
              loading: pending,
              disabled: !valid || pending,
              children: labels.forkRepository,
            }),
          }),
        ],
      }),
    ],
  });
}

/** Confirm the name while retaining the full target for deletion. Outside clicks cannot dismiss the alert. */
function DeleteDialog<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { owner, open, close }: ActionDialogProps,
) {
  const { location, props, labels, target } = view;
  const formId = h.id(`${owner}-delete`);
  const confirmKey = `${owner}.deleteConfirm`;
  const actionKey = `${owner}:delete`;
  const confirmationInput = view.ui(confirmKey, "");
  const action = view.ui<ActionState>(actionKey, undefined);
  const pending = Boolean(action && "pending" in action);
  const error = actionError(labels, action);
  const name = location?.repo ?? "";
  const isConfirmed = confirmationInput === name && name.length > 0;
  const reset = { [confirmKey]: "", [actionKey]: undefined };

  const remove =
    isConfirmed && !pending && props.onDeleteRepo && target
      ? view.runAction(actionKey, () => props.onDeleteRepo!(name, target), {
          set: { ...close, [confirmKey]: "" },
          navigate: () => null,
        })
      : undefined;

  return LayerDialog.Alert(h, {
    key: `${owner}-delete`,
    open,
    dismissDisabled: pending,
    onOpenChange: (next) =>
      !next ? view.setUis({ ...reset, ...close }) : undefined,
    children: (dialog) => [
      LayerDialog.Content(h, dialog, {
        size: "sm",
        children: [
          LayerDialog.Title(h, dialog, { children: labels.deleteRepository }),
          LayerDialog.Description(h, dialog, {
            children: h.span
              .class("block text-pretty")
              .children(labels.deleteDescription),
          }),
          LayerDialog.Body(h, dialog, {
            children: h.form
              .attr("id", formId)
              .class("grid min-w-0 gap-3 text-pretty")
              .on("submit", () => remove, { preventDefault: "always" })
              .children(
                error
                  ? Banner(h, {
                      icon: Icon(h, WarningCircleIcon),
                      variant: "error",
                      title: labels.deleteFailed,
                      description: error,
                    })
                  : null,
                useCopyText(h, {
                  key: "copy-name",
                  text: name,
                  labels,
                  // React's `resetCopy` on close.
                  resetKey: open,
                  render: (h, { copied, copy }) =>
                    h.button
                      .attrs({
                        type: "button",
                        "aria-label": labels.copyToClipboard(name),
                      })
                      .class(
                        "flex w-full min-w-0 cursor-pointer items-start gap-2 rounded-md bg-kumo-tint p-2 text-left font-mono text-sm hover:bg-kumo-fill",
                      )
                      .disabled(pending)
                      .on("click", copy)
                      .children(
                        h.span.class("min-w-0 flex-1 break-all").children(name),
                        copied
                          ? Icon(h, CheckIcon, {
                              size: 16,
                              weight: "bold",
                              className: "mt-0.5 shrink-0",
                            })
                          : Icon(h, CopyIcon, {
                              size: 16,
                              className:
                                "mt-0.5 shrink-0 text-kumo-subtle group-hover:text-kumo-default",
                            }),
                      ),
                }),
                Input(h, {
                  label: labels.deleteConfirmLabel,
                  value: confirmationInput,
                  onValueChange: (value) => view.setUi(confirmKey, value),
                  disabled: pending,
                  autoComplete: "off",
                  spellCheck: false,
                  className: "w-full",
                  attrs: { autocorrect: "off", autocapitalize: "off" },
                }),
              ),
          }),
          LayerDialog.Actions(h, dialog, {
            dismissLabel: labels.cancel,
            children: LayerDialog.Action(h, dialog, {
              type: "submit",
              form: formId,
              variant: "destructive",
              disabled: !isConfirmed || pending,
              loading: pending,
              children: labels.deleteRepository,
            }),
          }),
        ],
      }),
    ],
  });
}

// =============================================================================
// CloneButton: Primary CTA ("Copy clone command") + Kumo ClipboardText Git URL
// =============================================================================

const COPIED_RESET_MS = 2500;

type CreateToken = NonNullable<
  ArtifactsView<unknown>["props"]["onCreateToken"]
>;

interface CopyResult {
  /** The token the command used, when one was minted or reused. */
  readonly token: ArtifactsNewToken | null;
  readonly minted: boolean;
  readonly copiedText: string | null;
  readonly error: string | null;
}

/**
 * Mints a token if the last one won't do, then writes the clone command.
 * It starts inside the click, so Safari accepts the async mint through a
 * `ClipboardItem` promise.
 */
const CopyCloneCommand = Command.make(
  "kumo/ArtifactsCopyCloneCommand",
  {
    args: {
      onCreateToken: Schema.Any,
      scope: Schema.Literals(["read", "write"]),
      target: Schema.Any,
      token: Schema.Any,
      repo: Schema.Any,
      remote: Schema.String,
      namespace: Schema.NullOr(Schema.String),
      labels: Schema.Any,
    },
  },
  (args) =>
    Effect.promise(async (): Promise<CopyResult> => {
      const labels = args.labels as ArtifactsLabels;
      const onCreateToken = args.onCreateToken as CreateToken;
      const target = args.target as ArtifactsRepoTarget;
      let minted = (args.token as ArtifactsNewToken | null) ?? undefined;
      let created = false;
      const getCommand = async () => {
        if (!minted) {
          const next = await onCreateToken(args.scope, target);
          if (
            next.scope !== args.scope ||
            !(Date.parse(next.expires_at) > Date.now())
          ) {
            throw new Error(labels.tokenFailed);
          }
          minted = next;
          created = true;
        }
        return defaultCloneCommands({
          repo: args.repo as ArtifactsRepo,
          remote: args.remote,
          namespace: args.namespace ?? undefined,
          token: minted,
        }).git;
      };
      const result = (copiedText: string | null, error: string | null) => ({
        token: minted ?? null,
        minted: created,
        copiedText,
        error,
      });
      try {
        const clipboard = navigator.clipboard;
        if (
          !clipboard ||
          (typeof clipboard.writeText !== "function" &&
            (typeof ClipboardItem !== "function" ||
              typeof clipboard.write !== "function"))
        ) {
          return result(null, labels.cloneCopyFailed);
        }
        if (
          !minted &&
          typeof ClipboardItem === "function" &&
          typeof clipboard?.write === "function"
        ) {
          // Start the clipboard write inside the click gesture so Safari accepts an async mint.
          const commandPromise = getCommand();
          const item = new ClipboardItem({
            "text/plain": commandPromise.then(
              (text) => new Blob([text], { type: "text/plain" }),
            ),
          });
          try {
            await clipboard.write([item]);
            await commandPromise;
          } catch (cause) {
            const command = await commandPromise;
            await clipboard.writeText(command).catch(() => {
              throw cause;
            });
          }
        } else {
          const command = await getCommand();
          await clipboard.writeText(command);
        }
        const used = minted as ArtifactsNewToken | undefined;
        if (!used) return result(null, null);
        const time = new Date(used.expires_at).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        });
        return result(labels.copiedUntil(time), null);
      } catch (cause) {
        return result(
          null,
          minted
            ? labels.cloneCopyFailed
            : (quotaErrorMessage(toError(cause) as ArtifactsError) ??
                labels.tokenFailed),
        );
      }
    }),
);

const ClonePanelMessage = UiSchema.TaggedEnum({
  ClickedCopy: {},
  Copied: {
    token: Schema.Any,
    minted: Schema.Boolean,
    copiedText: Schema.NullOr(Schema.String),
    error: Schema.NullOr(Schema.String),
    attempt: Schema.Number,
  },
  ElapsedCopied: { attempt: Schema.Number },
});

export const ClonePanelEvents = UiSchema.TaggedEnum({
  MintedToken: {},
});

/** The clone panel's token and feedback. Use `ClonePanel(h, view, props)`. */
export const ClonePanelComponent = Html.component({
  name: "ArtifactsClonePanel",
  props: Schema.Struct({
    repo: Schema.Any,
    size: Schema.Literals(["base", "lg"]),
    labels: Schema.Any,
    onCreateToken: Schema.Any,
    target: Schema.Any,
    namespace: Schema.NullOr(Schema.String),
    allowWriteTokens: Schema.Boolean,
  }),
  model: Schema.Struct({
    token: Schema.Any,
    minting: Schema.Boolean,
    tokenError: Schema.NullOr(Schema.String),
    copiedText: Schema.NullOr(Schema.String),
    attempt: Schema.Number,
  }),
  message: ClonePanelMessage,
  events: ClonePanelEvents,
  restore: false,
}).make({
  init: () => ({
    token: null,
    minting: false,
    tokenError: null,
    copiedText: null,
    attempt: 0,
  }),
  update: {
    ClickedCopy: ($) => {
      const p = $.props;
      const remote = httpsRemote((p.repo as ArtifactsRepo).remote);
      if ($.model.minting || !p.onCreateToken || !p.target || !remote) return $;
      const scope = cloneScope(p.allowWriteTokens);
      const token = $.model.token as ArtifactsNewToken | null;
      const reuse =
        token?.scope === scope && Date.parse(token.expires_at) > Date.now()
          ? token
          : null;
      const attempt = $.model.attempt + 1;
      return $.evolve({ tokenError: null, minting: !reuse, attempt }).run(
        Command.map(
          CopyCloneCommand.make({
            onCreateToken: p.onCreateToken,
            scope,
            target: p.target,
            token: reuse,
            repo: p.repo,
            remote,
            namespace: p.namespace,
            labels: p.labels,
          }),
          (result) => ClonePanelMessage.Copied({ ...result, attempt }),
        ),
      );
    },
    Copied: ($, { token, minted, copiedText, error, attempt }) => {
      const step = $.evolve({
        token: token ?? $.model.token,
        minting: false,
        tokenError: error,
        copiedText,
      });
      const withTimer = copiedText
        ? step.run(
            Command.map(Wait.make({ ms: COPIED_RESET_MS }), () =>
              ClonePanelMessage.ElapsedCopied({ attempt }),
            ),
          )
        : step;
      return minted
        ? withTimer.emit(ClonePanelEvents.MintedToken())
        : withTimer;
    },
    ElapsedCopied: ($, { attempt }) =>
      attempt === $.model.attempt ? $.evolve({ copiedText: null }) : $,
  },
  view: (h, model) => {
    const p = h.props;
    const labels = p.labels as ArtifactsLabels;
    const repo = p.repo as ArtifactsRepo;
    const remote = httpsRemote(repo.remote);
    if (!remote) {
      return ArtifactsEmpty(h, {
        className: "text-center",
        icon: Icon(h, WarningIcon, { size: 32 }).attr("aria-hidden", "true"),
        title: labels.noRemote,
        description: labels.noRemoteDescription,
      });
    }
    const { copiedText, tokenError } = model;
    return fragment(
      h,
      h.div.class("relative").children(
        Button(h, {
          variant: "primary",
          size: p.size,
          className: cn(
            "w-full justify-center transition-opacity duration-150 motion-reduce:transition-none",
            copiedText && "opacity-0",
          ),
          loading: model.minting,
          icon: tokenError ? Icon(h, ArrowClockwiseIcon) : Icon(h, CopyIcon),
          onClick: ClonePanelMessage.ClickedCopy(),
          children: tokenError ? labels.tryAgain : labels.copyCloneCommand,
        }),
        h.output
          .attr("aria-live", "polite")
          .class(
            copiedText
              ? "pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 rounded-lg border border-kumo-success/30 bg-kumo-success-tint px-3 text-sm font-medium text-kumo-success"
              : "sr-only",
          )
          .children(
            copiedText
              ? Icon(h, CheckIcon, { className: "size-4 shrink-0" }).attr(
                  "aria-hidden",
                  "true",
                )
              : null,
            copiedText ?? "",
          ),
      ),
      tokenError
        ? Banner(h, {
            attrs: { role: "alert" },
            variant: "error",
            size: "sm",
            icon: Icon(h, WarningCircleIcon, { size: 16 }),
            description: tokenError,
          })
        : null,
      h.div.class("grid gap-1.5").children(
        h.span
          .class("text-xs font-medium text-kumo-subtle")
          .children(labels.gitUrl),
        ClipboardText(h, {
          text: remote,
          size: p.size,
          className: "w-full",
          labels: { copyAction: labels.copyRow(labels.gitUrl) },
        }),
      ),
    );
  },
});

function ClonePanel<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { repo, size = "base" }: { repo: ArtifactsRepo; size?: "base" | "lg" },
) {
  const { queries, props, labels, target, namespace } = view;
  return ClonePanelComponent(h, {
    // The root scopes us to a target. A new remote or permission also invalidates the command.
    key: JSON.stringify([repo.remote, !!props.allowWriteTokens]),
    props: {
      repo,
      size,
      labels,
      onCreateToken: props.onCreateToken,
      target,
      namespace,
      allowWriteTokens: Boolean(props.allowWriteTokens),
    },
    onEmit: { MintedToken: () => queries.tokens?.refetch },
  });
}

export interface ArtifactsCloneButtonProps extends ArtifactsActionButtonProps {
  /** Below 640px, render as an icon-only button with `aria-label`. Used in `RepoHeader`. */
  compactOnPhone?: boolean | undefined;
}

/**
 * Clone, in a popover without an arrow (a LayerDialog in compact layouts): primary
 * "Copy clone command" CTA that mints a short-lived token lazily on click,
 * followed by Kumo's `ClipboardText` for the Git URL. Hidden when
 * `onCreateToken` is not provided.
 */
export function ArtifactsCloneButton<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  {
    variant = "primary",
    size = "sm",
    className,
    label,
    compactOnPhone = false,
  }: ArtifactsCloneButtonProps = {},
) {
  const { queries, location, props, canClone, labels, repoState } = view;
  const popover = view.ui("cloneButton.popover", false);
  const sheet = view.ui("cloneButton.sheet", false);
  if (!location || !canClone) return null;
  const repo = queries.repo;
  const text = label ?? labels.clone;
  const setSheet = (open: boolean) => view.setUi("cloneButton.sheet", open);
  if (repoState.isEmptyRepo)
    return fragment(
      h,
      Button(h, {
        variant: "primary",
        size,
        icon: Icon(h, TerminalIcon).attr("aria-hidden", "true"),
        onClick: setSheet(true),
        children: text,
      }),
      CloneSheet(h, view, {
        key: "clone-sheet",
        open: sheet,
        onOpenChange: setSheet,
      }),
    );

  return fragment(
    h,
    Popover.Root(h, {
      key: "clone-popover",
      open: popover,
      side: "bottom",
      align: "end",
      sideOffset: 6,
      onOpenChange: (open) =>
        // Compact layouts use LayerDialog instead.
        open && view.toolbarMode === "mobile"
          ? setSheet(true)
          : view.setUi("cloneButton.popover", open),
      children: (pop) => [
        Popover.Trigger(h, pop, {
          render: Button(h, {
            variant,
            size,
            className: cn(
              ACTION_LAYOUT,
              // A thumb-sized icon-only target on phones; Button has no per-breakpoint size.
              compactOnPhone &&
                "@max-[640px]/artifacts:size-10 @max-[640px]/artifacts:px-0",
              className,
            ),
            icon: Icon(h, TerminalIcon, {
              className: compactOnPhone
                ? "@max-[640px]/artifacts:size-5"
                : undefined,
            }),
            "aria-label": compactOnPhone ? text : undefined,
            disabled: !repo?.data,
            children: h.span
              .class(compactOnPhone ? "@max-[640px]/artifacts:sr-only" : "")
              .children(text),
          }) as never,
        }),
        Popover.Portal(h, pop, {
          children: Popover.Positioner(h, pop, {
            children: Popover.Popup(h, pop, {
              className:
                "grid w-[min(22rem,calc(100vw-2rem))] gap-3 p-4 text-pretty",
              children: [
                h.div.class("grid gap-0.5").children(
                  Popover.Title(h, pop, {
                    className:
                      "m-0 text-sm leading-5 font-semibold text-kumo-default",
                    children: labels.cloneTitle(location.repo),
                  }),
                  Popover.Description(h, pop, {
                    className: "m-0 text-xs leading-4 text-kumo-subtle",
                    children: labels.cloneDescription(
                      cloneScope(props.allowWriteTokens),
                    ),
                  }),
                ),
                popover ? CloneBody(h, view) : null,
              ],
            }),
          }),
        }),
      ],
    }),
    CloneSheet(h, view, {
      key: "clone-sheet",
      open: sheet,
      onOpenChange: setSheet,
    }),
  );
}

/** The clone panel once the repository has loaded. */
function CloneBody<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { size = "base" }: { size?: "base" | "lg" } = {},
) {
  const { queries, labels } = view;
  const repo = queries.repo;
  return repo?.data
    ? ClonePanel(h, view, { repo: repo.data, size })
    : repo?.error
      ? ArtifactsErrorState(h, {
          title: labels.loadRepositoriesFailed,
          error: repo.error,
          onRetry: repo.refetch,
          labels,
        })
      : Loader(h);
}
