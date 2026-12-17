import type { Fixture } from "@kumo-effect/kumo/fixtures";

const variants = [
  "primary",
  "secondary",
  "error",
  "warning",
  "success",
  "destructive",
  "info",
  "beta",
  "outline",
  "red",
  "green",
  "neutral",
  "orange",
  "purple",
  "teal",
  "teal-subtle",
  "blue",
];

export const badgeFixtures: ReadonlyArray<Fixture> = [
  ...variants.map((variant) => ({
    id: `badge/${variant}`,
    component: "Badge",
    props: { variant },
    children: "Badge",
  })),
  ...["success", "warning", "error", "neutral", "info"].map((variant) => ({
    id: `badge/dot/${variant}`,
    component: "Badge",
    props: { variant, appearance: "dot" },
    children: "Status",
  })),
  {
    id: "badge/icon",
    component: "Badge",
    props: { variant: "success", icon: { icon: "CheckCircle" } },
    children: "Verified",
  },
  {
    id: "badge/icon-element",
    component: "Badge",
    props: {
      variant: "info",
      icon: { icon: "Info", props: { weight: "fill" } },
    },
    children: "Info",
  },
  {
    id: "badge/in-link",
    component: "Link",
    props: { href: "/changelog", variant: "plain" },
    children: {
      component: "Badge",
      props: { variant: "outline" },
      children: "View changelog",
    },
  },
];
