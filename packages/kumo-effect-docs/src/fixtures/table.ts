import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const node = (
  component: string,
  props: Record<string, unknown> = {},
  children?: FixtureNode | ReadonlyArray<FixtureNode>,
): FixtureNode => ({
  component,
  props,
  ...(children !== undefined ? { children } : {}),
});

const rows = [
  ["Worker A", "Active", "12 ms"],
  ["Worker B", "Paused", "48 ms"],
  ["Worker C", "Active", "7 ms"],
  ["Worker D", "Error", "—"],
];

const header = (
  headerProps: Record<string, unknown> = {},
  headProps: (i: number) => Record<string, unknown> = () => ({}),
) =>
  node(
    "Table.Header",
    headerProps,
    node(
      "Table.Row",
      {},
      ["Name", "Status", "Latency"].map((label, i) =>
        node("Table.Head", headProps(i), label),
      ),
    ),
  );

const body = (
  rowProps: (i: number) => Record<string, unknown> = () => ({}),
  cellProps: (i: number) => Record<string, unknown> = () => ({}),
) =>
  node(
    "Table.Body",
    {},
    rows.map((cells, r) =>
      node(
        "Table.Row",
        rowProps(r),
        cells.map((cell, i) => node("Table.Cell", cellProps(i), cell)),
      ),
    ),
  );

const table = (
  props: Record<string, unknown>,
  children: ReadonlyArray<FixtureNode>,
) => ({
  component: "Table",
  props,
  children,
});

export const tableFixtures: ReadonlyArray<Fixture> = [
  { id: "table/default", ...table({}, [header(), body()]) },
  {
    id: "table/layout/fixed",
    ...table({ layout: "fixed" }, [header(), body()]),
  },
  {
    id: "table/header/compact",
    ...table({}, [header({ variant: "compact" }), body()]),
  },
  {
    id: "table/header/sticky",
    ...table({}, [header({ sticky: true }), body()]),
  },
  {
    id: "table/header/compact-sticky",
    ...table({}, [header({ variant: "compact", sticky: true }), body()]),
  },
  {
    id: "table/row/selected",
    ...table({}, [
      header(),
      body((r) => (r === 1 ? { variant: "selected" } : {})),
    ]),
  },
  {
    id: "table/sticky/left",
    ...table({}, [
      header({}, (i) => (i === 0 ? { sticky: "left" } : {})),
      body(
        () => ({}),
        (i) => (i === 0 ? { sticky: "left" } : {}),
      ),
    ]),
  },
  {
    id: "table/sticky/right",
    ...table({}, [
      header({ variant: "compact" }, (i) =>
        i === 2 ? { sticky: "right" } : {},
      ),
      body(
        (r) => (r === 2 ? { variant: "selected" } : {}),
        (i) => (i === 2 ? { sticky: "right" } : {}),
      ),
    ]),
  },
  {
    id: "table/footer",
    ...table({}, [
      header(),
      body(),
      node(
        "Table.Footer",
        {},
        node("Table.Row", {}, [
          node("Table.Cell", { colSpan: 2 }, "Total"),
          node("Table.Cell", {}, "67 ms"),
        ]),
      ),
    ]),
  },
  {
    id: "table/resize-handle",
    ...table({ layout: "fixed" }, [
      node(
        "Table.Header",
        {},
        node(
          "Table.Row",
          {},
          ["Name", "Status"].map((label) =>
            node("Table.Head", {}, [label, node("Table.ResizeHandle")]),
          ),
        ),
      ),
      body(),
    ]),
  },
  {
    id: "table/class-names",
    ...table({ className: "text-sm" }, [
      header({ className: "uppercase" }, () => ({ className: "w-40" })),
      body(
        () => ({ className: "h-12" }),
        () => ({ className: "font-mono" }),
      ),
    ]),
  },
  {
    id: "table/check",
    ...table({}, [
      node(
        "Table.Header",
        {},
        node("Table.Row", {}, [
          node("Table.CheckHead", { indeterminate: true, checked: false }),
          node("Table.Head", {}, "Name"),
        ]),
      ),
      node(
        "Table.Body",
        {},
        rows.map(([name], r) =>
          node("Table.Row", { variant: r === 1 ? "selected" : "default" }, [
            node("Table.CheckCell", {
              key: `row-${r}`,
              checked: r === 1,
              ...(r === 3 ? { disabled: true } : {}),
            }),
            node("Table.Cell", {}, name!),
          ]),
        ),
      ),
    ]),
  },
  {
    id: "table/check/labels",
    ...table({}, [
      node(
        "Table.Header",
        {},
        node("Table.Row", {}, [
          node("Table.CheckHead", {
            checked: true,
            label: "Select every worker",
            className: "w-12",
          }),
          node("Table.Head", {}, "Name"),
        ]),
      ),
      node(
        "Table.Body",
        {},
        node("Table.Row", {}, [
          node("Table.CheckCell", { checked: true, label: "Select Worker A" }),
          node("Table.Cell", {}, "Worker A"),
        ]),
      ),
    ]),
  },
];
