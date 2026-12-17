import type { Fixture } from "@kumo-effect/kumo/fixtures";

const variants = [
  "primary",
  "secondary",
  "ghost",
  "destructive",
  "secondary-destructive",
  "outline",
];
const sizes = ["xs", "sm", "base", "lg"];

export const buttonFixtures: ReadonlyArray<Fixture> = [
  ...variants.flatMap((variant) =>
    sizes.flatMap((size) => [
      {
        id: `button/${variant}/${size}/default`,
        component: "Button",
        props: { variant, size },
        children: "Button",
      },
      {
        id: `button/${variant}/${size}/disabled`,
        component: "Button",
        props: { variant, size, disabled: true },
        children: "Button",
      },
      {
        id: `button/${variant}/${size}/loading`,
        component: "Button",
        props: { variant, size, loading: true },
        children: "Button",
      },
      {
        id: `button/${variant}/${size}/icon`,
        component: "Button",
        props: { variant, size, icon: { icon: "Plus" } },
        children: "Button",
      },
    ]),
  ),
  ...["square", "circle"].map((shape) => ({
    id: `button/shape/${shape}`,
    component: "Button",
    props: { shape, icon: { icon: "Plus" }, "aria-label": "Add" },
  })),
  {
    id: "button/title/default",
    component: "Button",
    props: { title: "Save changes" },
    children: "Save",
  },
  {
    id: "button/title/disabled",
    component: "Button",
    props: { title: "You need edit access", disabled: true },
    children: "Save",
  },
  {
    id: "button/title/loading",
    component: "Button",
    props: { title: "Saving", loading: true, variant: "primary" },
    children: "Save",
  },
  {
    id: "button/title/icon-only",
    component: "Button",
    props: { title: "Add", shape: "square", icon: { icon: "Plus" } },
  },
  {
    id: "link-button/title",
    component: "LinkButton",
    props: { href: "#", title: "Read the docs" },
    children: "Docs",
  },
  { id: "refresh-button/default", component: "RefreshButton" },
  {
    id: "refresh-button/loading",
    component: "RefreshButton",
    props: { loading: true },
  },
  {
    id: "link-button/default",
    component: "LinkButton",
    props: { href: "#" },
    children: "Docs",
  },
  {
    id: "link-button/external",
    component: "LinkButton",
    props: { href: "#", external: true, variant: "primary" },
    children: "Docs",
  },
  {
    id: "link-button/disabled",
    component: "LinkButton",
    props: { href: "#", disabled: true },
    children: "Docs",
  },
];
