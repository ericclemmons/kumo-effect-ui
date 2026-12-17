import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const base = { page: 1, perPage: 10, totalCount: 100 };

const compound = (
  id: string,
  props: Record<string, unknown>,
  children: ReadonlyArray<FixtureNode>,
): Fixture => ({ id, component: "Pagination", props, children });

export const paginationFixtures: ReadonlyArray<Fixture> = [
  { id: "pagination/default", component: "Pagination", props: base },
  {
    id: "pagination/middle",
    component: "Pagination",
    props: { ...base, page: 5 },
  },
  {
    id: "pagination/last",
    component: "Pagination",
    props: { ...base, page: 10 },
  },
  {
    id: "pagination/simple",
    component: "Pagination",
    props: { ...base, page: 3, controls: "simple" },
  },
  {
    id: "pagination/empty",
    component: "Pagination",
    props: { page: 1, perPage: 10, totalCount: 0 },
  },
  { id: "pagination/no-total", component: "Pagination", props: { page: 1 } },
  {
    id: "pagination/unknown-total",
    component: "Pagination",
    props: { page: 2, perPage: 25, hasNextPage: true },
  },
  {
    id: "pagination/unknown-total/end",
    component: "Pagination",
    props: { page: 4, perPage: 25, hasNextPage: false },
  },
  {
    id: "pagination/labels",
    component: "Pagination",
    props: {
      ...base,
      page: 2,
      className: "max-w-xl",
      labels: {
        navigation: "Navigation des pages",
        firstPage: "Première page",
        previousPage: "Page précédente",
        nextPage: "Page suivante",
        lastPage: "Dernière page",
        pageNumber: "Numéro de page",
      },
    },
  },
  compound("pagination/compound/info-controls", { ...base, page: 2 }, [
    { component: "Pagination.Info" },
    { component: "Pagination.Controls" },
  ]),
  compound("pagination/compound/separator", base, [
    { component: "Pagination.Info" },
    { component: "Pagination.Separator" },
    { component: "Pagination.Controls", props: { controls: "simple" } },
  ]),
  compound(
    "pagination/compound/page-size",
    { page: 1, perPage: 25, totalCount: 500 },
    [
      { component: "Pagination.Info" },
      { component: "Pagination.Separator" },
      { component: "Pagination.PageSize", props: { value: 25 } },
      { component: "Pagination.Controls" },
    ],
  ),
  compound(
    "pagination/compound/page-size-options",
    { page: 1, perPage: 20, totalCount: 500 },
    [
      {
        component: "Pagination.PageSize",
        props: { value: 20, options: [10, 20, 30], label: "Rows:" },
      },
      { component: "Pagination.Controls", props: { className: "ml-auto" } },
    ],
  ),
  compound(
    "pagination/compound/dropdown",
    { page: 3, perPage: 10, totalCount: 50 },
    [
      { component: "Pagination.Info", props: { className: "font-medium" } },
      { component: "Pagination.Controls", props: { pageSelector: "dropdown" } },
    ],
  ),
  compound(
    "pagination/compound/empty-info",
    { page: 1, perPage: 10, totalCount: 0 },
    [{ component: "Pagination.Info" }, { component: "Pagination.Controls" }],
  ),
];
