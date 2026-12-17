import type { Fixture } from "@kumo-effect/kumo/fixtures";

// Pinned widths, durations and delays: Kumo draws them at random.
const pinned = {
  minWidth: 60,
  maxWidth: 60,
  minDuration: 1.5,
  maxDuration: 1.5,
  minDelay: 0,
  maxDelay: 0,
};

export const skeletonLineFixtures: ReadonlyArray<Fixture> = [
  {
    id: "skeleton-line/default",
    component: "SkeletonLine",
    props: pinned,
    viewport: { width: 320, height: 80 },
  },
  {
    id: "skeleton-line/sketch",
    component: "SkeletonLine",
    props: { ...pinned, variant: "sketch" },
  },
  {
    id: "skeleton-line/block-height",
    component: "SkeletonLine",
    props: { ...pinned, blockHeight: 24 },
  },
  {
    id: "skeleton-line/block-height-string",
    component: "SkeletonLine",
    props: { ...pinned, blockHeight: "2rem", variant: "sketch" },
  },
];
