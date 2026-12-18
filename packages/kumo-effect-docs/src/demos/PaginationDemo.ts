// Port of kumo-docs-astro/src/components/demos/PaginationDemo.tsx.
import { Pagination, textRuns } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const PageMessage = UiSchema.TaggedEnum({
  ChangedPage: { page: Schema.Number },
  // React's `onChange={(size) => { setPerPage(size); setPage(1); }}`.
  ChangedPerPage: { perPage: Schema.Number },
});
type PageMessage = typeof PageMessage.Type;

interface PageState {
  readonly page: number;
  readonly perPage: number;
}

/** A demo holding `page` (and `perPage`), as React's `useState`. */
const pageComponent = (
  name: string,
  initial: PageState,
  view: (h: Html.H<PageMessage>, state: PageState) => any,
) =>
  Html.component({
    name,
    model: Schema.Struct({ page: Schema.Number, perPage: Schema.Number }),
    message: PageMessage,
  }).make({
    init: () => initial,
    update: {
      ChangedPage: ($, { page }) => $.evolve({ page }),
      ChangedPerPage: ($, { perPage }) => $.evolve({ perPage, page: 1 }),
    },
    view: (h, model) => view(h, model),
  });

const setPage = (page: number) => PageMessage.ChangedPage({ page });
const setPerPage = (perPage: number) => PageMessage.ChangedPerPage({ perPage });

const PaginationBasic = pageComponent(
  "PaginationBasicDemo",
  { page: 1, perPage: 10 },
  (h, { page }) =>
    Pagination(h, { page, setPage, perPage: 10, totalCount: 100 }),
);

export const PaginationBasicDemo = <M>(h: Html.H<M>) => PaginationBasic(h, {});

const PaginationSimple = pageComponent(
  "PaginationSimpleDemo",
  { page: 1, perPage: 10 },
  (h, { page }) =>
    Pagination(h, {
      page,
      setPage,
      perPage: 10,
      totalCount: 100,
      controls: "simple",
    }),
);

export const PaginationSimpleDemo = <M>(h: Html.H<M>) =>
  PaginationSimple(h, {});

const PaginationUnknownTotal = pageComponent(
  "PaginationUnknownTotalDemo",
  { page: 1, perPage: 10 },
  (h, { page }) =>
    Pagination(h, {
      text: () => `Page ${page}`,
      page,
      setPage,
      hasNextPage: page < 3,
    }),
);

/** Pagination for an API that reports whether another page exists, but not a total. */
export const PaginationUnknownTotalDemo = <M>(h: Html.H<M>) =>
  PaginationUnknownTotal(h, {});

const PaginationFull = pageComponent(
  "PaginationFullDemo",
  { page: 1, perPage: 10 },
  (h, { page }) =>
    Pagination(h, {
      page,
      setPage,
      perPage: 10,
      totalCount: 100,
      controls: "full",
    }),
);

export const PaginationFullDemo = <M>(h: Html.H<M>) => PaginationFull(h, {});

const PaginationMidPage = pageComponent(
  "PaginationMidPageDemo",
  { page: 5, perPage: 10 },
  (h, { page }) =>
    Pagination(h, { page, setPage, perPage: 10, totalCount: 100 }),
);

export const PaginationMidPageDemo = <M>(h: Html.H<M>) =>
  PaginationMidPage(h, {});

const PaginationEmpty = pageComponent(
  "PaginationEmptyDemo",
  { page: 1, perPage: 10 },
  (h, { page }) => Pagination(h, { page, setPage, perPage: 10, totalCount: 0 }),
);

/** An empty result set renders a single empty page with navigation disabled. */
export const PaginationEmptyDemo = <M>(h: Html.H<M>) => PaginationEmpty(h, {});

const PaginationLargeDataset = pageComponent(
  "PaginationLargeDatasetDemo",
  { page: 1, perPage: 25 },
  (h, { page }) =>
    Pagination(h, { page, setPage, perPage: 25, totalCount: 1250 }),
);

export const PaginationLargeDatasetDemo = <M>(h: Html.H<M>) =>
  PaginationLargeDataset(h, {});

const PaginationCustomText = pageComponent(
  "PaginationCustomTextDemo",
  { page: 1, perPage: 25 },
  (h, { page }) =>
    Pagination(h, {
      text: ({ perPage }) => `Page ${page} - showing ${perPage} per page`,
      page,
      setPage,
      perPage: 25,
      totalCount: 100,
    }),
);

export const PaginationCustomTextDemo = <M>(h: Html.H<M>) =>
  PaginationCustomText(h, {});

const PaginationPageSizeSelector = pageComponent(
  "PaginationPageSizeSelectorDemo",
  { page: 1, perPage: 25 },
  (h, { page, perPage }) =>
    Pagination(h, {
      page,
      setPage,
      perPage,
      totalCount: 500,
      children: [
        Pagination.Info(h),
        Pagination.Separator(h),
        Pagination.PageSize(h, { value: perPage, onChange: setPerPage }),
        Pagination.Controls(h),
      ],
    }),
);

/** Pagination with a page size selector using compound components. */
export const PaginationPageSizeSelectorDemo = <M>(h: Html.H<M>) =>
  PaginationPageSizeSelector(h, {});

const PaginationCustomPageSizeOptions = pageComponent(
  "PaginationCustomPageSizeOptionsDemo",
  { page: 1, perPage: 10 },
  (h, { page, perPage }) =>
    Pagination(h, {
      page,
      setPage,
      perPage,
      totalCount: 200,
      children: [
        Pagination.Info(h),
        Pagination.Separator(h),
        Pagination.PageSize(h, {
          value: perPage,
          onChange: setPerPage,
          options: [10, 20, 50],
        }),
        Pagination.Controls(h),
      ],
    }),
);

/** Pagination with custom page size options using compound components. */
export const PaginationCustomPageSizeOptionsDemo = <M>(h: Html.H<M>) =>
  PaginationCustomPageSizeOptions(h, {});

const PaginationCompoundCustomInfo = pageComponent(
  "PaginationCompoundCustomInfoDemo",
  { page: 1, perPage: 25 },
  (h, { page }) =>
    Pagination(h, {
      page,
      setPage,
      perPage: 25,
      totalCount: 100,
      children: [
        Pagination.Info(h, {
          children: ({ page, totalCount }) =>
            `Page ${page} of ${Math.ceil((totalCount ?? 1) / 25)}`,
        }),
        Pagination.Controls(h),
      ],
    }),
);

/** Pagination with custom info text using compound components. */
export const PaginationCompoundCustomInfoDemo = <M>(h: Html.H<M>) =>
  PaginationCompoundCustomInfo(h, {});

const PaginationDropdownSelector = pageComponent(
  "PaginationDropdownSelectorDemo",
  { page: 1, perPage: 25 },
  (h, { page, perPage }) =>
    Pagination(h, {
      page,
      setPage,
      perPage,
      totalCount: 500,
      children: [
        Pagination.Info(h),
        Pagination.Separator(h),
        Pagination.PageSize(h, { value: perPage, onChange: setPerPage }),
        Pagination.Controls(h, { pageSelector: "dropdown" }),
      ],
    }),
);

/** Pagination with a dropdown page selector instead of a text input. */
export const PaginationDropdownSelectorDemo = <M>(h: Html.H<M>) =>
  PaginationDropdownSelector(h, {});

const PaginationPageSizeRight = pageComponent(
  "PaginationPageSizeRightDemo",
  { page: 1, perPage: 25 },
  (h, { page, perPage }) =>
    Pagination(h, {
      page,
      setPage,
      perPage,
      totalCount: 500,
      children: [
        Pagination.Info(h),
        h.div
          .class("flex items-center gap-2")
          .children(
            Pagination.Controls(h),
            Pagination.Separator(h),
            Pagination.PageSize(h, { value: perPage, onChange: setPerPage }),
          ),
      ],
    }),
);

/** Pagination with page size selector on the right side. */
export const PaginationPageSizeRightDemo = <M>(h: Html.H<M>) =>
  PaginationPageSizeRight(h, {});

const PaginationI18n = pageComponent(
  "PaginationI18nDemo",
  { page: 1, perPage: 10 },
  (h, { page }) =>
    Pagination(h, {
      page,
      setPage,
      perPage: 10,
      totalCount: 100,
      labels: {
        firstPage: "Première page",
        previousPage: "Page précédente",
        nextPage: "Page suivante",
        lastPage: "Dernière page",
        pageNumber: "Numéro de page",
        pageSize: "Taille de page",
      },
      children: [
        Pagination.Info(h, {
          children: ({ pageShowingRange, totalCount }) => [
            // JSX's text nodes: `Affichage de{" "}` and ` sur{" "}` are two each.
            ...textRuns(h, "pagination-i18n-before", "Affichage de", " "),
            h.span.class("tabular-nums").children(pageShowingRange),
            ...textRuns(h, "pagination-i18n-between", " sur", " "),
            h.span.class("tabular-nums").children(String(totalCount)),
          ],
        }),
        Pagination.Controls(h),
      ],
    }),
);

/** Pagination with French labels for internationalization. */
export const PaginationI18nDemo = <M>(h: Html.H<M>) => PaginationI18n(h, {});
