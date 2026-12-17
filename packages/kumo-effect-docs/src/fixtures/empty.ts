import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const emptyFixtures: ReadonlyArray<Fixture> = [
  { id: "empty/minimal", component: "Empty", props: { title: "Nothing here" } },
  {
    id: "empty/basic",
    component: "Empty",
    props: {
      title: "No results found",
      description: "Try adjusting your search.",
    },
  },
  ...["sm", "base", "lg"].map((size) => ({
    id: `empty/size/${size}`,
    component: "Empty",
    props: {
      size,
      icon: {
        icon: "Database",
        props: { size: 48, className: "text-kumo-inactive" },
      },
      title: "No data available",
      description: "There is no data to display.",
    },
  })),
  {
    id: "empty/command",
    component: "Empty",
    props: {
      icon: { icon: "FolderOpen", props: { size: 48 } },
      title: "No projects found",
      description: "Create your first project.",
      commandLine: "npm create kumo-project",
    },
  },
  {
    id: "empty/full",
    component: "Empty",
    props: {
      icon: { icon: "Package", props: { size: 48 } },
      title: "No packages found",
      description: "Get started by installing your first package.",
      commandLine: "npm install @cloudflare/kumo",
      className: "w-[640px]",
      contents: {
        component: "ButtonGroup",
        children: [
          {
            component: "Button",
            props: { icon: { icon: "Code", props: {} } },
            children: "See examples",
          },
          {
            component: "Button",
            props: { variant: "primary" },
            children: "View documentation",
          },
        ],
      },
    },
  },
];
