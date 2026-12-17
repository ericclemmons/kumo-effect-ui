/**
 * Port of @cloudflare/kumo's artifacts-repo-list.tsx: the repository list,
 * its filter and the create/import dialog.
 *
 * The list and search requests live on the root (`view.repositories`); the
 * filter text, the create form's fields and its submission live in the
 * root's `ui` state.
 */
import type { Html } from "effect/ui/html";
import { Badge } from "../../components/badge/badge.ts";
import { Banner } from "../../components/banner/banner.ts";
import { Button } from "../../components/button/button.ts";
import { DropdownMenu } from "../../components/dropdown/dropdown.ts";
import { Input } from "../../components/input/input.ts";
import { LayerCard } from "../../components/layer-card/layer-card.ts";
import { LayerDialog } from "../../components/layer-dialog/layer-dialog.ts";
import { Icon } from "../../icons/icon.ts";
import { BookBookmarkIcon } from "../../icons/phosphor/BookBookmark.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { DownloadSimpleIcon } from "../../icons/phosphor/DownloadSimple.ts";
import { FilePlusIcon } from "../../icons/phosphor/FilePlus.ts";
import { MagnifyingGlassIcon } from "../../icons/phosphor/MagnifyingGlass.ts";
import { PlusIcon } from "../../icons/phosphor/Plus.ts";
import { WarningIcon } from "../../icons/phosphor/Warning.ts";
import { cn } from "../../utils/cn.ts";
import {
  ArtifactsLink,
  arrivalAttrs,
  type ActionState,
  type ArtifactsView,
} from "./artifacts-context.ts";
import {
  ArtifactsEmpty,
  ArtifactsErrorState,
  ArtifactsListFooter,
  ArtifactsRowKeys,
  ArtifactsSearchMorph,
  ArtifactsSkeleton,
  ArtifactsSkeletonRows,
  ArtifactsSkeletonShape,
  ArtifactsSkeletonText,
  HEADER_CLASSES,
  INTERACTIVE_ROW_CLASSES,
  LIST_CLASSES,
  ROW_CLASSES,
  SKELETON_WIDTHS,
  staleListError,
  statusOf,
  TITLE_CLASSES,
} from "./artifacts-shared.ts";
import type { ArtifactsError, ArtifactsRepo } from "./artifacts-types.ts";
import {
  DESCRIPTION_MAX_LENGTH,
  httpsRemote,
  NAME_MAX_LENGTH,
  NAME_PATTERN,
  quotaErrorMessage,
  toMillis,
} from "./artifacts-utils.ts";

// =============================================================================
// RepoList
// =============================================================================

export function ArtifactsRepoList<M>(h: Html.H<M>, view: ArtifactsView<M>) {
  const { props, labels, creating, createLocation } = view;
  const start = creating
    ? (createLocation?.mode ?? (props.onCreateRepo ? "empty" : "import"))
    : null;
  const canCreate = Boolean(props.onCreateRepo || props.onImportRepo);
  const importOnly = !props.onCreateRepo && Boolean(props.onImportRepo);
  const filter = view.ui("repos.filter", "");
  const filtering = view.ui("repos.filtering", false);
  const filterOpen = filtering || filter !== "";
  const query = filter.trim();
  const { list, search, held: previous } = view.repositories("list");
  const response = query ? search : list;
  const pending =
    !!query && !search?.data && (!search?.error || search.isFetching);
  // Keep the most recent result visible during debounce and fetch. Its cursor
  // belongs to the previous query, so paging is disabled until the new one settles.
  const held = pending ? previous : null;
  const repos = held?.source ?? response;
  const shownQuery = held?.query ?? query;
  const items = repos?.data?.items;
  const hasMore = repos?.data?.hasMore ?? false;
  const visible = items ?? [];
  const total = repos?.data?.totalCount ?? (hasMore ? 0 : visible.length);
  const canPage =
    hasMore &&
    visible.length > 0 &&
    (repos?.data?.totalCount === undefined ||
      visible.length < repos.data.totalCount);
  const empty = !query && items?.length === 0 && !repos?.error && !filterOpen;
  const unavailable = !!repos?.error && !items?.length;
  const status = statusOf(repos, () => visible.length === 0);
  if (
    start &&
    !(start === "import" ? props.onImportRepo : props.onCreateRepo)
  ) {
    return LayerCard(h, {
      children: ArtifactsEmpty(h, {
        icon: Icon(h, WarningIcon, { size: 32 }).attr("aria-hidden", "true"),
        title: labels.actionUnavailable,
        contents: ArtifactsLink(h, view, {
          to: null,
          button: { size: "sm", variant: "secondary" },
          children: labels.backToRepositories,
        }),
      }),
    });
  }
  const body = unavailable
    ? ArtifactsErrorState(h, {
        title: query ? labels.searchFailed : labels.loadRepositoriesFailed,
        error: repos!.error,
        onRetry: repos!.retry,
        retrying: repos!.isFetching,
        labels,
      })
    : !items
      ? ArtifactsSkeleton(h, {
          labels,
          children: ArtifactsSkeletonRows(h, {
            count: 6,
            row: (index) => RepoRowSkeleton(h, index),
          }),
        })
      : items.length === 0 && !shownQuery
        ? ArtifactsEmpty(h, {
            className: "text-center",
            icon: Icon(h, BookBookmarkIcon, { size: 32 }),
            title: labels.noRepositories,
            description:
              props.onCreateRepo && props.onImportRepo
                ? labels.noRepositoriesCanCreate
                : !canCreate
                  ? labels.noRepositoriesHint
                  : undefined,
            contents: canCreate
              ? h.div
                  .class("flex flex-wrap items-center justify-center gap-2")
                  .children(
                    props.onImportRepo
                      ? ArtifactsLink(h, view, {
                          to: { view: "create", mode: "import" },
                          button: {
                            size: "sm",
                            variant: props.onCreateRepo
                              ? "secondary"
                              : "primary",
                          },
                          children: labels.importExisting,
                        })
                      : null,
                    props.onCreateRepo
                      ? ArtifactsLink(h, view, {
                          to: { view: "create", mode: "empty" },
                          button: {
                            size: "sm",
                            variant: "primary",
                            icon: Icon(h, PlusIcon).attr("aria-hidden", "true"),
                          },
                          children: labels.newRepository,
                        })
                      : null,
                  )
              : undefined,
          })
        : !items.length
          ? ArtifactsEmpty(h, {
              icon: Icon(h, MagnifyingGlassIcon, { size: 32 }),
              className: "text-center",
              title: labels.noRepositoryMatches(shownQuery),
            })
          : h.ul
              .class(LIST_CLASSES)
              .attr("data-artifacts-rows", "")
              .attr("aria-busy", pending ? "true" : "false")
              .onMount(ArtifactsRowKeys())
              .children(
                ...items.map((repo) =>
                  h.li
                    .key(JSON.stringify([repo.namespace, repo.name]))
                    .children(RepoRow(h, view, repo)),
                ),
              );

  const id = h.id("repo-list");
  return (
    LayerCard(h, {
      className: "text-pretty outline-none",
      attrs: {
        ...arrivalAttrs(id),
        "data-artifacts-part": "repo-list",
        "data-status": status,
      },
      children: [
        !empty && (!unavailable || !!query)
          ? h.div
              .class(
                cn(
                  HEADER_CLASSES,
                  "flex-nowrap @max-[360px]/artifacts:gap-1.5",
                ),
              )
              .children(
                h.h2
                  .class(
                    cn(
                      TITLE_CLASSES,
                      filterOpen && "@max-[640px]/artifacts:hidden",
                    ),
                  )
                  .children(
                    h.span.class("truncate").children(labels.repositories),
                    total > 0
                      ? Badge(h, {
                          variant: "secondary",
                          children: String(total),
                        })
                      : null,
                  ),
                h.span.class(
                  cn("flex-1", filterOpen && "@max-[640px]/artifacts:hidden"),
                ),
                // Shown (disabled) while loading, so it doesn't pop in.
                filterOpen || !items || items.length > 0
                  ? ArtifactsSearchMorph(h, {
                      openClassName:
                        "min-w-0 flex-1 @min-[640px]/artifacts:w-64 @min-[640px]/artifacts:flex-none",
                      disabled: !items && !filterOpen,
                      open: filterOpen,
                      busy: !!pending,
                      onOpenChange: (open) =>
                        open
                          ? view.setUi("repos.filtering", true)
                          : view.setUis({
                              "repos.filtering": false,
                              "repos.filter": "",
                            }),
                      value: filter,
                      onValueChange: (value) =>
                        view.setUi("repos.filter", value),
                      label: labels.searchRepositories,
                      placeholder: labels.searchRepositories,
                      cancelLabel: labels.cancelSearch,
                    })
                  : null,
                canCreate
                  ? props.onCreateRepo && props.onImportRepo
                    ? DropdownMenu.Root(h, {
                        key: "new-repository",
                        children: (menu) => [
                          DropdownMenu.Trigger(h, menu, {
                            render: Button(h, {
                              size: "sm",
                              variant: "primary",
                              icon: Icon(h, PlusIcon).attr(
                                "aria-hidden",
                                "true",
                              ),
                              children: labels.newRepository,
                            }) as never,
                          }),
                          DropdownMenu.Content(h, menu, {
                            side: "bottom",
                            align: "end",
                            sideOffset: 6,
                            className: "w-52",
                            children: [
                              DropdownMenu.Item(h, menu, {
                                icon: FilePlusIcon,
                                onClick: view.setCreating("empty"),
                                children: labels.createFromScratch,
                              }),
                              DropdownMenu.Item(h, menu, {
                                icon: DownloadSimpleIcon,
                                onClick: view.setCreating("import"),
                                children: labels.importFromExisting,
                              }),
                            ],
                          }),
                        ],
                      })
                    : ArtifactsLink(h, view, {
                        to: {
                          view: "create",
                          mode: importOnly ? "import" : "empty",
                        },
                        button: {
                          size: "sm",
                          variant: "primary",
                          icon: Icon(h, PlusIcon).attr("aria-hidden", "true"),
                        },
                        children: importOnly
                          ? labels.importRepository
                          : labels.newRepository,
                      })
                  : null,
              )
          : null,
        start ? ArtifactsCreateRepo(h, view, start) : null,
        !held
          ? staleListError(h, repos, labels.loadRepositoriesFailed, labels)
          : null,
        body,
        canPage
          ? ArtifactsListFooter(h, {
              list: repos,
              disabled: !!held,
              title: labels.loadMoreRepositoriesFailed,
              labels,
            })
          : null,
      ],
    }) as typeof h.div
  ).onMount(view.arrivalMount(status !== "loading"));
}

/** RepoRow's loading look: the same row, with bars for the name, description and pushed time. */
function RepoRowSkeleton<M>(h: Html.H<M>, index: number) {
  const width = SKELETON_WIDTHS[index % SKELETON_WIDTHS.length]!;
  const delay = index * 0.08;
  return h.div.class(ROW_CLASSES).children(
    h.span
      .class("grid min-w-0 flex-1 gap-0.5 @min-[640px]/artifacts:mr-10")
      .children(
        ArtifactsSkeletonText(h, { width: width / 2, delay }),
        ArtifactsSkeletonText(h, { size: "xs", width, delay }),
      ),
    ArtifactsSkeletonText(h, {
      size: "xs",
      width: 100,
      delay,
      className: "w-20 shrink-0 @max-[640px]/artifacts:hidden",
    }),
    ArtifactsSkeletonShape(h, { className: "size-3.5 rounded-sm", delay }),
  );
}

function RepoRow<M>(h: Html.H<M>, view: ArtifactsView<M>, repo: ArtifactsRepo) {
  const { labels } = view;
  return ArtifactsLink(h, view, {
    to: { namespace: repo.namespace, repo: repo.name },
    attrs: { "data-artifacts-row": "" },
    className: cn(ROW_CLASSES, INTERACTIVE_ROW_CLASSES),
    children: [
      // Extra room before "Pushed …", so a long name or description never runs into it.
      h.span
        .class("mr-4 grid min-w-0 flex-1 gap-0.5 @min-[640px]/artifacts:mr-10")
        .children(
          h.span
            .class("max-w-xl min-w-0 truncate font-medium")
            .children(repo.name),
          repo.description
            ? h.span
                .class("max-w-xl truncate text-xs text-kumo-subtle")
                .children(repo.description)
            : null,
        ),
      h.span
        .class(
          "shrink-0 text-xs whitespace-nowrap text-kumo-subtle @max-[640px]/artifacts:hidden",
        )
        .children(
          repo.last_push_at
            ? labels.pushed(labels.timeAgo(toMillis(repo.last_push_at)))
            : labels.noPushes,
        ),
      Icon(h, CaretRightIcon, {
        className: "size-3.5 shrink-0 text-kumo-subtle",
      }),
    ],
  });
}

// =============================================================================
// CreateRepo
// =============================================================================

function ArtifactsCreateRepo<M>(
  h: Html.H<M>,
  view: ArtifactsView<M>,
  mode: "empty" | "import",
) {
  const { props, labels, createLocation, namespaces } = view;
  const namespace = createLocation?.namespace ?? namespaces[0] ?? "";
  const submitRepo =
    mode === "import" ? props.onImportRepo : props.onCreateRepo;
  const formId = h.id("create-repo");
  const field = (name: string) => view.ui(`create.${name}`, "");
  const name = field("name");
  const description = field("description");
  const url = field("url");
  const branch = field("branch");
  // A controlled Back or namespace change can replace the route during submit.
  // Keep the draft, but a result from the old route no longer owns this form.
  const actionKey = `create:${JSON.stringify([namespace, mode])}`;
  const action = view.ui<ActionState>(actionKey, undefined);
  const pending = Boolean(action && "pending" in action);
  const error =
    action && "error" in action
      ? (quotaErrorMessage(action.error as ArtifactsError) ??
        labels.somethingWentWrong)
      : undefined;

  const trimmedName = name.trim();
  const nameError =
    trimmedName && !NAME_PATTERN.test(trimmedName)
      ? labels.nameRule
      : undefined;
  const trimmedUrl = url.trim();
  const remote = httpsRemote(trimmedUrl);
  const urlError = trimmedUrl && !remote ? labels.sourceUrlRule : undefined;
  const canSubmit =
    Boolean(submitRepo) &&
    !pending &&
    NAME_PATTERN.test(trimmedName) &&
    (mode === "empty" || remote !== null);

  const submit = canSubmit
    ? view.runAction(
        actionKey,
        () =>
          submitRepo!({
            mode,
            namespace,
            name: trimmedName,
            description: description.trim() || undefined,
            ...(mode === "import"
              ? { url: trimmedUrl, branch: branch.trim() || undefined }
              : {}),
          }),
        {
          navigate: (created) => ({
            ...((namespaces.length > 1 ||
              createLocation?.namespace !== undefined) && { namespace }),
            repo: (created as { name: string }).name,
          }),
        },
      )
    : undefined;

  const set = (key: string) => (value: string) =>
    view.setUi(`create.${key}`, value);
  const title =
    mode === "import" ? labels.importRepository : labels.createRepository;
  return LayerDialog.Root(h, {
    key: `create-${mode}`,
    open: true,
    dismissDisabled: pending,
    onOpenChange: (next) =>
      !next && !pending ? view.setCreating(null) : undefined,
    children: (dialog) => [
      LayerDialog.Content(h, dialog, {
        size: "sm",
        children: [
          LayerDialog.Title(h, dialog, { children: title }),
          LayerDialog.Body(h, dialog, {
            children: h.form
              .attrs({
                id: formId,
                "data-artifacts-part": "create-repo",
                novalidate: "",
              })
              .class("grid gap-4 text-pretty")
              .on("submit", () => submit, { preventDefault: "always" })
              .children(
                mode === "import"
                  ? [
                      Input(h, {
                        disabled: pending,
                        label: labels.sourceUrl,
                        type: "url",
                        required: true,
                        placeholder: "https://github.com/owner/repo",
                        value: url,
                        ...(urlError && { error: urlError }),
                        onValueChange: set("url"),
                      }),
                      Input(h, {
                        disabled: pending,
                        label: labels.branch,
                        required: false,
                        placeholder: labels.branchPlaceholder,
                        value: branch,
                        onValueChange: set("branch"),
                      }),
                    ]
                  : null,
                Input(h, {
                  disabled: pending,
                  label: labels.name,
                  attrs: { "data-artifacts-focus": "" },
                  required: true,
                  autoComplete: "off",
                  spellCheck: false,
                  placeholder: "my-repo",
                  maxLength: NAME_MAX_LENGTH,
                  value: name,
                  ...(nameError && { error: nameError }),
                  onValueChange: set("name"),
                }),
                Input(h, {
                  disabled: pending,
                  label: labels.description,
                  required: false,
                  maxLength: DESCRIPTION_MAX_LENGTH,
                  value: description,
                  onValueChange: set("description"),
                }),
                error
                  ? Banner(h, {
                      variant: "error",
                      title:
                        mode === "import"
                          ? labels.importFailed
                          : labels.createFailed,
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
              disabled: !canSubmit,
              children: title,
            }),
          }),
        ],
      }),
    ],
  });
}

// =============================================================================
// Unavailable: React's ArtifactsProvider fallback
// =============================================================================

/** A namespace outside `namespace`, or a repository the viewer can't open. */
export function ArtifactsUnavailable<M>(h: Html.H<M>, view: ArtifactsView<M>) {
  const { unavailable, current, labels, queries } = view;
  return LayerCard(h, {
    className: "overflow-clip",
    children: ArtifactsErrorState(h, {
      error: unavailable
        ? { code: "FORBIDDEN", message: labels.permissionDenied }
        : queries.repo?.error,
      actions: current
        ? ArtifactsLink(h, view, {
            to: null,
            button: { variant: "secondary", size: "sm" },
            children: labels.backToRepositories,
          })
        : undefined,
      labels,
    }),
  });
}
