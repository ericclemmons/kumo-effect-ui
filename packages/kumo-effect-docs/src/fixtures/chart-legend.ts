import type { Fixture } from "@kumo-effect/kumo/fixtures";

const item = { name: "Requests", color: "#4290F0", value: "1,234" };

export const chartLegendFixtures: ReadonlyArray<Fixture> = [
  ...(["SmallItem", "LargeItem"] as const).flatMap((kind) => {
    const component = `ChartLegend.${kind}`;
    const id = `chart-legend/${kind === "SmallItem" ? "small" : "large"}`;
    return [
      { id: `${id}/default`, component, props: item },
      {
        id: `${id}/unit`,
        component,
        props: { ...item, value: "42", unit: "ms" },
      },
      {
        id: `${id}/inactive`,
        component,
        props: { ...item, unit: "ms", inactive: true },
      },
      {
        id: `${id}/class-name`,
        component,
        props: { ...item, className: "px-2" },
      },
      { id: `${id}/loading`, component, props: { loading: true } },
    ];
  }),
];
