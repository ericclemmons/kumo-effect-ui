import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const inlineCopyTextFixtures: ReadonlyArray<Fixture> = [
  {
    id: "inline-copy-text/default",
    component: "InlineCopyText",
    children: "0c239dd2",
  },
  {
    id: "inline-copy-text/mono",
    component: "InlineCopyText",
    props: { variant: "mono" },
    children: "0c239dd2",
  },
  {
    id: "inline-copy-text/mono-lg",
    component: "InlineCopyText",
    props: { variant: "mono", size: "lg" },
    children: "0c239dd2",
  },
  {
    id: "inline-copy-text/body",
    component: "InlineCopyText",
    props: { variant: "body", size: "sm", bold: true },
    children: "my-worker",
  },
  {
    id: "inline-copy-text/secondary",
    component: "InlineCopyText",
    props: { variant: "secondary", truncate: false, as: "code" },
    children: "abc",
  },
  {
    id: "inline-copy-text/labels",
    component: "InlineCopyText",
    props: {
      value: "db-123",
      labels: { copyAction: "Copy database ID", copied: "Copied!" },
      className: "max-w-40",
    },
    children: "Database db-123",
  },
  {
    id: "inline-copy-text/hover",
    component: "InlineCopyText",
    children: "0c239dd2",
    steps: [{ hover: "[data-kumo-component=InlineCopyText]" }],
  },
  {
    id: "inline-copy-text/copied",
    component: "InlineCopyText",
    children: "0c239dd2",
    steps: [{ click: "[data-kumo-component=InlineCopyText]" }],
  },
];
