import type { Fixture } from "@kumo-effect/kumo/fixtures";

const variants = ["default", "alert", "error", "secondary"];
const icon = { icon: "Info", props: { weight: "fill" } };
const actions = [
  { component: "Banner.Action", children: "Retry" },
  {
    component: "Banner.Action",
    props: { variant: "ghost", icon: { icon: "X" }, "aria-label": "Dismiss" },
  },
];

export const bannerFixtures: ReadonlyArray<Fixture> = [
  ...variants.flatMap((variant) =>
    ["base", "sm"].flatMap((size) => [
      {
        id: `banner/${variant}/${size}`,
        component: "Banner",
        props: {
          variant,
          size,
          icon,
          title: "Update available",
          description: "A new version is ready to install.",
        },
      },
      {
        id: `banner/${variant}/${size}/actions`,
        component: "Banner",
        props: {
          variant,
          size,
          icon,
          title: "Save failed",
          description: "We couldn't save your changes.",
          action: actions,
        },
      },
      {
        id: `banner/${variant}/${size}/secondary-action`,
        component: "Banner",
        props: {
          variant,
          size,
          title: "Past due",
          description: "Pay now.",
          action: [
            { component: "Banner.Action", children: "Pay now" },
            {
              component: "Banner.Action",
              props: { variant: "secondary" },
              children: "Go to billing",
            },
            {
              component: "Banner.Action",
              props: { variant: "ghost", href: "#" },
              children: "Docs",
            },
          ],
        },
      },
    ]),
  ),
  {
    id: "banner/title-only",
    component: "Banner",
    props: { icon, title: "Your changes have been saved." },
  },
  {
    id: "banner/description-only",
    component: "Banner",
    props: { icon, description: "Only a description." },
  },
  {
    id: "banner/custom-description",
    component: "Banner",
    props: {
      icon,
      title: "Custom content supported",
      description: {
        component: "Text",
        props: { DANGEROUS_className: "text-inherit" },
        children: "This banner supports custom content.",
      },
    },
  },
  {
    id: "banner/sm/link-action",
    component: "Banner",
    props: {
      size: "sm",
      icon,
      title: "Heads up",
      description: "Limits changed.",
      action: {
        component: "Link",
        props: { href: "#" },
        children: "Learn more",
      },
    },
  },
  {
    id: "banner/sm/link-action-title-only",
    component: "Banner",
    props: {
      size: "sm",
      variant: "alert",
      title: "Heads up",
      action: {
        component: "Link",
        props: { href: "#" },
        children: "Learn more",
      },
    },
  },
  {
    id: "banner/legacy-children",
    component: "Banner",
    props: { variant: "alert", icon: { icon: "Warning", props: {} } },
    children: "Review your billing information.",
  },
  {
    id: "banner/legacy-text",
    component: "Banner",
    props: { variant: "error", text: "Legacy text prop" },
  },
];
