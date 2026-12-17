import type { Fixture } from "@kumo-effect/kumo/fixtures";

const zone = { open: true, resourceType: "Zone", resourceName: "example.com" };
const viewport = { width: 800, height: 600 };
// The dialog opens with focus on Close; two Tabs reach the input past the
// copy button.
const typeName = (text: string) => [
  { press: "Tab" },
  { press: "Tab" },
  { type: text },
];

export const deleteResourceFixtures: ReadonlyArray<Fixture> = [
  {
    id: "delete-resource/closed",
    component: "DeleteResource",
    props: { ...zone, open: false },
  },
  {
    id: "delete-resource/open",
    component: "DeleteResource",
    props: zone,
    viewport,
  },
  {
    id: "delete-resource/worker",
    component: "DeleteResource",
    props: {
      open: true,
      resourceType: "Worker",
      resourceName: "api-gateway-worker",
    },
    viewport,
  },
  {
    id: "delete-resource/size/sm",
    component: "DeleteResource",
    props: { ...zone, size: "sm" },
    viewport,
  },
  {
    id: "delete-resource/error",
    component: "DeleteResource",
    props: { ...zone, errorMessage: "Something went wrong" },
    viewport,
  },
  {
    id: "delete-resource/deleting",
    component: "DeleteResource",
    props: { ...zone, isDeleting: true },
    viewport,
  },
  {
    id: "delete-resource/delete-button-text",
    component: "DeleteResource",
    props: { ...zone, deleteButtonText: "Remove forever", className: "pb-2" },
    viewport,
  },
  {
    id: "delete-resource/confirmed",
    component: "DeleteResource",
    props: zone,
    steps: typeName("example.com"),
    viewport,
  },
  {
    id: "delete-resource/case-mismatch",
    component: "DeleteResource",
    props: zone,
    steps: typeName("EXAMPLE.COM"),
    viewport,
  },
  {
    id: "delete-resource/case-insensitive",
    component: "DeleteResource",
    props: { ...zone, caseSensitive: false },
    steps: typeName("EXAMPLE.COM"),
    viewport,
  },
];
