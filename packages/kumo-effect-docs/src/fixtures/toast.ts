import type { Fixture } from "@kumo-effect/kumo/fixtures";

const show = [{ click: "button", wait: 900 }];

const demo = (
  id: string,
  toasts: ReadonlyArray<Record<string, unknown>>,
  extra: Partial<Fixture> = {},
): Fixture => ({
  id: `toast/${id}`,
  component: "ToastDemo",
  props: { toasts },
  steps: show,
  viewport: { width: 480, height: 360 },
  ...extra,
});

export const toastFixtures: ReadonlyArray<Fixture> = [
  demo("default", [{ title: "Saved", description: "Your changes are live." }]),
  demo("title-only", [{ title: "Copied to clipboard" }]),
  demo("success", [
    {
      title: "Deployed",
      description: "my-worker is live.",
      variant: "success",
    },
  ]),
  demo("error", [
    {
      title: "Deploy failed",
      description: "Check the build log.",
      variant: "error",
    },
  ]),
  demo("warning", [
    {
      title: "Quota at 90%",
      description: "Upgrade to avoid limits.",
      variant: "warning",
    },
  ]),
  demo("info", [
    {
      title: "Maintenance",
      description: "Scheduled for Sunday.",
      variant: "info",
    },
  ]),
  demo("stacked", [
    { title: "First", description: "Oldest toast." },
    { title: "Second", description: "Middle toast." },
    { title: "Third", description: "Newest toast." },
  ]),
  demo(
    "expanded",
    [
      { title: "First", description: "Oldest toast." },
      { title: "Second", description: "Middle toast." },
      { title: "Third", description: "Newest toast." },
    ],
    { steps: [...show, { mouse: [400, 320], wait: 900 }] },
  ),
  demo("close", [{ title: "Saved", description: "Your changes are live." }], {
    steps: [
      ...show,
      { press: "F6" },
      { press: "Tab" },
      { press: "Enter", wait: 900 },
    ],
  }),
];
