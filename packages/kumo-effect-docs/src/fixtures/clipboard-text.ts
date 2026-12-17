import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const clipboardTextFixtures: ReadonlyArray<Fixture> = [
  ...["sm", "base", "lg"].map((size) => ({
    id: `clipboard-text/${size}`,
    component: "ClipboardText",
    props: { size, text: "0c239dd2" },
  })),
  {
    id: "clipboard-text/masked",
    component: "ClipboardText",
    props: { text: "sk_live_abc123", masked: true },
  },
  {
    id: "clipboard-text/labels",
    component: "ClipboardText",
    props: {
      text: "sk_live_abc123",
      masked: true,
      size: "sm",
      labels: {
        copyAction: "Copy key",
        revealAction: "Show",
        hideAction: "Hide",
      },
    },
  },
  {
    id: "clipboard-text/class-name",
    component: "ClipboardText",
    props: { text: "npm install @cloudflare/kumo", className: "w-80" },
  },
  {
    id: "clipboard-text/copied",
    component: "ClipboardText",
    props: { text: "0c239dd2" },
    steps: [{ click: "button[aria-label='Copy to clipboard']" }],
  },
  {
    id: "clipboard-text/revealed",
    component: "ClipboardText",
    props: { text: "sk_live_abc123", masked: true },
    steps: [{ click: "button[aria-label='Reveal value']" }],
  },
];
