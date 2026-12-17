import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const linkFixtures: ReadonlyArray<Fixture> = [
  ...["inline", "current", "plain"].map((variant) => ({
    id: `link/${variant}`,
    component: "Link",
    props: { href: "#", variant },
    children: "Learn more",
  })),
  {
    id: "link/external",
    component: "Link",
    props: {
      href: "https://cloudflare.com",
      target: "_blank",
      rel: "noopener noreferrer",
    },
    children: ["Visit Cloudflare", { component: "Link.ExternalIcon" }],
  },
  {
    id: "link/class-name",
    component: "Link",
    props: { href: "#", className: "font-semibold" },
    children: "Bold link",
  },
];
