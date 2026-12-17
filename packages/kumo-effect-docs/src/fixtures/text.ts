import type { Fixture } from "@kumo-effect/kumo/fixtures";

const copy = ["body", "secondary", "success", "error"];
const sizes = ["xs", "sm", "base", "lg"];

export const textFixtures: ReadonlyArray<Fixture> = [
  ...copy.flatMap((variant) =>
    sizes.flatMap((size) => [
      {
        id: `text/${variant}/${size}`,
        component: "Text",
        props: { variant, size },
        children: "The quick brown fox",
      },
      {
        id: `text/${variant}/${size}/bold`,
        component: "Text",
        props: { variant, size, bold: true },
        children: "The quick brown fox",
      },
    ]),
  ),
  ...["mono", "mono-secondary"].flatMap((variant) => [
    {
      id: `text/${variant}/default`,
      component: "Text",
      props: { variant },
      children: "console.log()",
    },
    {
      id: `text/${variant}/lg`,
      component: "Text",
      props: { variant, size: "lg" },
      children: "console.log()",
    },
  ]),
  {
    id: "text/heading/default",
    component: "Text",
    props: { variant: "heading" },
    children: "Heading",
  },
  {
    id: "text/heading/lg",
    component: "Text",
    props: { variant: "heading", size: "lg", as: "h1" },
    children: "Heading",
  },
  ...["heading1", "heading2", "heading3"].map((variant) => ({
    id: `text/${variant}`,
    component: "Text",
    props: { variant, as: "h2" },
    children: "Heading",
  })),
  {
    id: "text/truncate",
    component: "Text",
    props: {
      truncate: true,
      DANGEROUS_className: "w-40",
      DANGEROUS_style: { maxWidth: "160px" },
    },
    children: "A long line of text that should be truncated with an ellipsis",
  },
  {
    id: "text/as-label",
    component: "Text",
    props: { as: "label", variant: "secondary", size: "sm", id: "lbl" },
    children: "Label",
  },
];
