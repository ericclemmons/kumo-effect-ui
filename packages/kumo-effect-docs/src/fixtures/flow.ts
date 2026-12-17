import type { Fixture } from "@kumo-effect/kumo/fixtures";

const node = (children: string, props?: Fixture["props"]) => ({
  component: "Flow.Node",
  children,
  ...(props ? { props } : {}),
});

export const flowFixtures: ReadonlyArray<Fixture> = [
  {
    id: "flow/horizontal/basic",
    component: "Flow",
    children: [
      node("Start", { id: "start" }),
      node("Process", { id: "process" }),
      node("End", { id: "end" }),
    ],
  },
  {
    id: "flow/horizontal/parallel",
    component: "Flow",
    children: [
      node("Trigger", { id: "trigger" }),
      {
        component: "Flow.Parallel",
        children: [
          node("Branch A", { id: "a" }),
          {
            component: "Flow.List",
            children: [
              node("Branch B1", { id: "b1" }),
              node("Branch B2", { id: "b2" }),
            ],
          },
        ],
      },
      node("Done", { id: "done", disabled: true }),
    ],
  },
  {
    id: "flow/horizontal/parallel-end",
    component: "Flow",
    props: { align: "center", padding: { x: 8 } },
    children: [
      node("In", { id: "in" }),
      {
        component: "Flow.Parallel",
        props: { align: "end" },
        children: [
          node("Short", { id: "s" }),
          node("Much longer node", { id: "l" }),
        ],
      },
      node("Out", { id: "out" }),
    ],
  },
  {
    id: "flow/vertical/center",
    component: "Flow",
    props: { orientation: "vertical", align: "center", className: "h-96" },
    children: [
      node("Top", { id: "top" }),
      node("Middle node", { id: "mid" }),
      node("Bottom", { id: "bot" }),
    ],
  },
  {
    id: "flow/no-canvas",
    component: "Flow",
    props: { canvas: false },
    children: [node("One", { id: "one" }), node("Two", { id: "two" })],
  },
  {
    id: "flow/anchor",
    component: "Flow",
    children: [
      {
        component: "Flow.Node",
        props: { id: "card" },
        children: [
          { component: "Text", props: { bold: true }, children: "Worker" },
          {
            component: "Flow.Anchor",
            props: { type: "start" },
            children: { component: "Text", children: "fetch()" },
          },
        ],
      },
      node("Origin", { id: "origin" }),
    ],
  },
];
