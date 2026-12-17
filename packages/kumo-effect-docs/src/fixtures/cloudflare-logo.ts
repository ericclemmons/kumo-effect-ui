import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const cloudflareLogoFixtures: ReadonlyArray<Fixture> = [
  ...["glyph", "full"].flatMap((variant) =>
    ["color", "black", "white"].map((color) => ({
      id: `cloudflare-logo/${variant}/${color}`,
      component: "CloudflareLogo",
      props: {
        variant,
        color,
        className: variant === "glyph" ? "w-12" : "w-40",
      },
    })),
  ),
  ...["color", "black", "white"].map((color) => ({
    id: `powered-by-cloudflare/${color}`,
    component: "PoweredByCloudflare",
    props: { color },
  })),
];
