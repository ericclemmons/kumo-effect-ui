import type { Fixture } from "@kumo-effect/kumo/fixtures";

const paths = [
  "README.md",
  "package.json",
  "src/index.ts",
  "src/app.tsx",
  "src/components/button.tsx",
  "src/components/input.tsx",
  "src/utils/cn.ts",
  "docs/guides/getting-started/intro.md",
  "tests/",
];

const className = "h-80 w-64 border border-kumo-line";

export const artifactsFileTreeFixtures: ReadonlyArray<Fixture> = [
  {
    id: "artifacts-file-tree/collapsed",
    component: "FileTree",
    props: { paths, className },
  },
  {
    id: "artifacts-file-tree/expanded",
    component: "FileTree",
    props: { paths, defaultExpandAll: true, className },
  },
  {
    id: "artifacts-file-tree/selected",
    component: "FileTree",
    props: { paths, selectedPath: "src/components/input.tsx", className },
  },
  {
    id: "artifacts-file-tree/directory",
    component: "FileTree",
    props: { paths, selectedPath: null, directoryPath: "src/utils", className },
  },
  {
    id: "artifacts-file-tree/compact",
    component: "FileTree",
    props: {
      paths,
      density: "compact",
      defaultExpandAll: true,
      selectedPath: "src/app.tsx",
      className,
    },
  },
  {
    id: "artifacts-file-tree/relaxed",
    component: "FileTree",
    props: {
      paths,
      density: "relaxed",
      selectedPath: "README.md",
      className,
    },
  },
  {
    id: "artifacts-file-tree/compact-folders",
    component: "FileTree",
    props: {
      paths,
      compactFolders: true,
      defaultExpandAll: true,
      "aria-label": "Repository files",
      className,
    },
  },
  {
    id: "artifacts-file-tree/sticky",
    component: "FileTree",
    props: {
      paths,
      stickyFolders: true,
      defaultExpandAll: true,
      selectedPath: "src/utils/cn.ts",
      className: "h-48 w-64 border border-kumo-line",
    },
  },
];
