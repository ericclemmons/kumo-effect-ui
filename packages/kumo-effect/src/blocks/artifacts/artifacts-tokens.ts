/**
 * Port of @cloudflare/kumo's artifacts-tokens.tsx. Which token's sheet is
 * open and which awaits confirmation live in the root's `ui` state. Each
 * revoke runs `onRevokeToken` through `view.runAction` under
 * `revoke:<id>`: its pending state is React's `tokens.revoking`, and its
 * error the failure banner. A successful revoke stays final while the list
 * reloads, as React's `tokens.revoke` does.
 */
import type { Html } from "effect/ui/html";
import { Badge } from "../../components/badge/badge.ts";
import { Button } from "../../components/button/button.ts";
import { LayerDialog } from "../../components/layer-dialog/layer-dialog.ts";
import { Icon } from "../../icons/icon.ts";
import { DotsThreeVerticalIcon } from "../../icons/phosphor/DotsThreeVertical.ts";
import { LockSimpleIcon } from "../../icons/phosphor/LockSimple.ts";
import { ProhibitIcon } from "../../icons/phosphor/Prohibit.ts";
import { cn } from "../../utils/cn.ts";
import { SheetAction } from "./artifacts-actions.ts";
import {
  arrivalAttrs,
  type ActionState,
  type ArtifactsView,
} from "./artifacts-context.ts";
import type { ArtifactsLabels } from "./artifacts-labels.ts";
import {
  ArtifactsEmpty,
  ArtifactsErrorBanner,
  ArtifactsSkeletonRows,
  ArtifactsSkeletonShape,
  ArtifactsSkeletonText,
  LIST_CLASSES,
  resourceState,
  ROW_CLASSES,
  SKELETON_WIDTHS,
  staleError,
  statusOf,
} from "./artifacts-shared.ts";
import type { ArtifactsError, ArtifactsToken } from "./artifacts-types.ts";

const TOKEN_ROW = cn(
  ROW_CLASSES,
  "@max-[360px]/artifacts:gap-1 @max-[360px]/artifacts:pr-2",
);

function tokenTime(value: string) {
  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const STATE_BADGE = {
  active: "success",
  expired: "warning",
  revoked: "error",
} as const;

/** The public ID leads on phones and sits beside the metadata on desktop. */
function TokenSummary<M>(
  h: Html.H<M>,
  labels: ArtifactsLabels,
  token: ArtifactsToken,
) {
  const scope = labels.tokenScope(token.scope);
  const created = labels.created(labels.timeAgo(Date.parse(token.created_at)));
  const expiry =
    token.state === "revoked"
      ? null
      : token.state === "expired"
        ? labels.expired(labels.timeAgo(Date.parse(token.expires_at)))
        : labels.expires(tokenTime(token.expires_at));

  return h.span
    .class(
      "grid min-w-0 flex-1 items-center gap-x-2 gap-y-0.5 @min-[640px]/artifacts:grid-cols-[minmax(0,1fr)_auto]",
    )
    .children(
      h.span
        .class(
          "flex min-w-0 items-center gap-2 @min-[640px]/artifacts:contents",
        )
        .children(
          h.span
            .class(
              "min-w-0 font-mono font-medium wrap-anywhere @min-[640px]/artifacts:col-start-2 @min-[640px]/artifacts:row-span-2 @min-[640px]/artifacts:row-start-1 @min-[640px]/artifacts:max-w-40 @min-[640px]/artifacts:text-xs @min-[640px]/artifacts:font-normal @min-[640px]/artifacts:text-kumo-subtle",
            )
            .attr("title", token.id)
            .children(token.id),
          h.span.class("flex shrink-0 items-center gap-2").children(
            h.span
              .class("hidden font-medium @min-[640px]/artifacts:inline")
              .children(scope),
            Badge(h, {
              variant: STATE_BADGE[token.state],
              children: labels.tokenState[token.state],
            }),
          ),
        ),
      h.span
        .class(
          "min-w-0 text-xs text-pretty text-kumo-subtle @min-[640px]/artifacts:truncate",
        )
        .children(
          h.span
            .class("@min-[640px]/artifacts:hidden")
            .children(scope, " · ", expiry ?? created),
          h.span
            .class("hidden @min-[640px]/artifacts:inline")
            .children(created, " · ", expiry ?? labels.tokenState.revoked),
        ),
    );
}

/** Match the two-line row and its action while the list loads. */
function TokenRowSkeleton<M>(h: Html.H<M>, index: number) {
  const delay = index * 0.08;
  return h.div.class(TOKEN_ROW).children(
    h.span.class("grid min-w-0 flex-1 gap-0.5").children(
      h.span.class("flex items-center gap-2").children(
        ArtifactsSkeletonText(h, {
          width: 100,
          delay,
          className: "w-24 @max-[640px]/artifacts:w-32",
        }),
        ArtifactsSkeletonShape(h, {
          className: "h-5 w-12 rounded-full",
          delay,
        }),
      ),
      ArtifactsSkeletonText(h, {
        size: "xs",
        width: SKELETON_WIDTHS[index]!,
        delay,
      }),
    ),
    ArtifactsSkeletonText(h, {
      size: "xs",
      width: 100,
      delay,
      className: "hidden w-28 shrink-0 @min-[640px]/artifacts:flex",
    }),
    ArtifactsSkeletonShape(h, {
      className: "ml-auto h-6.5 w-16 rounded-md @max-[640px]/artifacts:size-10",
      delay,
    }),
  );
}

export type ArtifactsTokensProps = { className?: string | undefined };

const revokeKey = (id: string) => `revoke:${id}`;

/**
 * All repository tokens, active first and newest first within each group.
 * Only active tokens offer Revoke when the root has `onRevokeToken`.
 * Reads `tokens`. The block never shows a token's secret here.
 */
export function ArtifactsTokens<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  { className }: ArtifactsTokensProps = {},
) {
  const { queries, props, labels, location, target } = view;
  const { onRevokeToken } = props;
  const tokens = queries.tokens;
  const confirming = view.ui<string | null>("tokens.confirming", null);
  const sheetId = view.ui<string | null>("tokens.sheet", null);
  const revoked = view.ui<readonly string[]>("tokens.revoked", []);
  // A successful revoke is final, even if a following read fails or lags.
  const data = tokens?.data?.map((token) =>
    token.state === "active" && revoked.includes(token.id)
      ? { ...token, state: "revoked" as const }
      : token,
  );
  const actions = (data ?? []).map((token) => ({
    id: token.id,
    action: view.ui<ActionState>(revokeKey(token.id), undefined),
  }));
  const revoking =
    actions.find(({ action }) => action && "pending" in action)?.id ?? null;
  const failed = actions.find(({ action }) => action && "error" in action);
  const failure =
    failed?.action && "error" in failed.action
      ? (failed.action.error as ArtifactsError)
      : null;
  // React's `setFailure(null)`.
  const clearFailure = failed ? { [revokeKey(failed.id)]: undefined } : {};
  const selected =
    onRevokeToken &&
    data?.find((token) => token.id === sheetId && token.state === "active");
  const pending = Boolean(revoking);
  const confirmation = revoking ?? confirming;
  const status = statusOf(tokens, (list) => list.length === 0);
  const ready = status !== "loading" || !props.tokens;

  const sortedTokens = [...(data ?? [])].sort((a, b) => {
    const aActive = a.state === "active";
    const bActive = b.state === "active";
    if (aActive !== bActive) return aActive ? -1 : 1;
    return Date.parse(b.created_at) - Date.parse(a.created_at);
  });

  const closeSheet = view.setUis({
    "tokens.sheet": null,
    "tokens.confirming": null,
    ...clearFailure,
  });

  const revoke = (id: string) =>
    pending || !tokens || !onRevokeToken || !target || revoked.includes(id)
      ? undefined
      : view.runAction(revokeKey(id), () => onRevokeToken(id, target), {
          set: {
            "tokens.revoked": [...revoked, id],
            "tokens.sheet": null,
            "tokens.confirming": null,
            ...clearFailure,
          },
          refresh: true,
        });

  let body: unknown = resourceState(h, tokens, {
    title: labels.loadTokensFailed,
    skeleton: ArtifactsSkeletonRows(h, {
      count: 3,
      row: (index) => TokenRowSkeleton(h, index),
    }),
    labels,
  });
  if (!body && tokens?.data) {
    body = [
      staleError(h, tokens, labels.loadTokensFailed, labels),
      failure && !selected
        ? ArtifactsErrorBanner(h, {
            title: labels.revokeFailed,
            error: failure,
            labels,
          })
        : null,
      sortedTokens.length === 0
        ? ArtifactsEmpty(h, {
            icon: Icon(h, LockSimpleIcon, { size: 32 }),
            title: labels.noTokens,
            description: labels.noTokensHint,
          })
        : h.ul.class(LIST_CLASSES).children(
            ...sortedTokens.map((token) =>
              h.li.key(token.id).children(
                h.div
                  .class(TOKEN_ROW)
                  .attr("data-state", token.state)
                  .children(
                    TokenSummary(h, labels, token),
                    token.state === "active" && onRevokeToken
                      ? [
                          Button(h, {
                            type: "button",
                            size: "lg",
                            shape: "square",
                            variant: "ghost",
                            className:
                              "size-10 shrink-0 @min-[640px]/artifacts:hidden",
                            icon: Icon(h, DotsThreeVerticalIcon, {
                              weight: "bold",
                              className: "size-5",
                            }),
                            "aria-label": labels.tokenActionsFor(token.id),
                            "aria-haspopup": "dialog",
                            disabled: pending,
                            onClick: view.setUis({
                              ...clearFailure,
                              "tokens.confirming": null,
                              "tokens.sheet": token.id,
                            }),
                          }),
                          h.span
                            .class(
                              "ml-auto hidden shrink-0 items-center gap-1.5 @min-[640px]/artifacts:flex",
                            )
                            .children(
                              Button(h, {
                                type: "button",
                                size: "sm",
                                "aria-label":
                                  confirmation === token.id
                                    ? labels.keep
                                    : labels.revokeTokenFor(token.id),
                                disabled: pending,
                                onClick: view.setUis({
                                  ...clearFailure,
                                  "tokens.confirming":
                                    confirmation === token.id ? null : token.id,
                                }),
                                children:
                                  confirmation === token.id
                                    ? labels.keep
                                    : labels.revoke,
                              }),
                              confirmation === token.id
                                ? Button(h, {
                                    type: "button",
                                    size: "sm",
                                    variant: "destructive",
                                    "aria-label": labels.revokeTokenFor(
                                      token.id,
                                    ),
                                    loading: pending,
                                    onClick: () => revoke(token.id),
                                    children: labels.revokeToken,
                                  })
                                : null,
                            ),
                        ]
                      : null,
                  ),
              ),
            ),
          ),
    ];
  }

  return h.div
    .attrs({
      ...arrivalAttrs(h.id("view")),
      "data-artifacts-part": "tokens",
      "data-status": status,
    })
    .class(cn("outline-none", className))
    .onMount(view.arrivalMount(ready))
    .children(
      body as any,
      LayerDialog.Root(h, {
        key: "token-sheet",
        open: Boolean(selected),
        dismissDisabled: pending,
        onOpenChange: (open) => (!open ? closeSheet : undefined),
        children: (dialog) => [
          LayerDialog.Content(h, dialog, {
            children: [
              LayerDialog.Title(h, dialog, {
                children: confirmation
                  ? labels.revokeTokenTitle
                  : labels.tokenActions,
              }),
              LayerDialog.Description(h, dialog, {
                children: h.span
                  .class("block text-pretty wrap-anywhere")
                  .children(location?.repo ?? null),
              }),
              LayerDialog.Body(h, dialog, {
                children: (selected
                  ? [
                      h.div
                        .class(
                          "grid gap-1 text-sm text-pretty text-kumo-subtle",
                        )
                        .children(
                          h.span
                            .class("font-mono wrap-anywhere text-kumo-default")
                            .children(selected.id),
                          h.span.children(
                            labels.tokenScope(selected.scope),
                            " ·",
                            " ",
                            labels.tokenState[selected.state],
                          ),
                          h.span.children(
                            labels.created(tokenTime(selected.created_at)),
                          ),
                          h.span.children(
                            labels.expires(tokenTime(selected.expires_at)),
                          ),
                        ),
                      confirmation
                        ? h.p
                            .attr("aria-live", "polite")
                            .class("mt-3 mb-0 text-sm text-pretty")
                            .children(labels.revokeTokenHint)
                        : [
                            LayerDialog.Separator(h),
                            h.ul.class("m-0 list-none p-0").children(
                              SheetAction(h, {
                                icon: ProhibitIcon,
                                label: labels.revokeToken,
                                danger: true,
                                onClick: view.setUi(
                                  "tokens.confirming",
                                  selected.id,
                                ),
                              }),
                            ),
                          ],
                      failure
                        ? ArtifactsErrorBanner(h, {
                            title: labels.revokeFailed,
                            error: failure,
                            labels,
                          })
                        : null,
                    ]
                  : null) as any,
              }),
              ...(selected && confirmation
                ? [
                    LayerDialog.Actions(h, dialog, {
                      dismissLabel: labels.keep,
                      children: LayerDialog.Action(h, dialog, {
                        variant: "destructive",
                        loading: pending,
                        "aria-label": labels.revokeTokenFor(selected.id),
                        onClick: () => revoke(selected.id),
                        children: labels.revokeToken,
                      } as never),
                    }),
                  ]
                : []),
            ],
          }),
        ],
      }),
    );
}
