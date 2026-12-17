import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const surface = (text: string, className = "p-6"): FixtureNode => ({
  component: "Surface",
  props: { className },
  children: { component: "Text", children: text },
});
const icon = {
  node: {
    icon: "Database",
    props: { size: 32, className: "text-kumo-subtle" },
  },
};
const basic = {
  title: "Databases",
  description: "Manage your database instances and configurations",
  icon,
};
const complete = {
  title: "KV Namespaces",
  description: "Store key-value data globally with low-latency access",
  icon,
  usage: { node: surface("Usage Example", "p-4") },
  additionalContent: { node: surface("Learn More", "p-4") },
};
const items = [surface("production-kv"), surface("staging-kv")];

export const resourceListFixtures: ReadonlyArray<Fixture> = [
  {
    id: "resource-list/basic",
    component: "ResourceListPage",
    props: basic,
    children: surface("Main content area"),
  },
  {
    id: "resource-list/basic/md",
    component: "ResourceListPage",
    props: basic,
    children: surface("Main content area"),
    viewport: { width: 1024, height: 600 },
  },
  {
    id: "resource-list/usage",
    component: "ResourceListPage",
    props: {
      title: "API Keys",
      description: "Create and manage API keys for your applications",
      usage: { node: surface("Quick Start", "p-4") },
    },
    children: surface("API keys list would appear here"),
    viewport: { width: 1440, height: 700 },
  },
  {
    id: "resource-list/additional-content",
    component: "ResourceListPage",
    props: { ...basic, additionalContent: { node: surface("Learn More") } },
    children: surface("Main content area"),
    viewport: { width: 1440, height: 700 },
  },
  {
    id: "resource-list/complete",
    component: "ResourceListPage",
    props: complete,
    children: items,
    viewport: { width: 1440, height: 700 },
  },
  {
    id: "resource-list/complete/md",
    component: "ResourceListPage",
    props: { ...complete, className: "min-h-0" },
    children: items,
    viewport: { width: 1024, height: 700 },
  },
];
