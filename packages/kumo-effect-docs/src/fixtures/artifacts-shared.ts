import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

// Callbacks can't be JSON: a string stands in for a message on the Effect
// side, and React gets it as a (never called) handler.
const retry = "retry";

const longName = "artifacts-repository-browser.visual.browser.test.tsx";

const skeletonText = (width: number, delay = 0): FixtureNode => ({
  component: "ArtifactsSkeletonText",
  props: { width, delay, className: "w-64" },
});

export const artifactsSharedFixtures: ReadonlyArray<Fixture> = [
  // Error state
  {
    id: "artifacts-shared/error-state/unavailable",
    component: "ArtifactsErrorState",
    props: { title: "Couldn’t load files", error: { message: "Boom" } },
  },
  {
    id: "artifacts-shared/error-state/retry",
    component: "ArtifactsErrorState",
    props: {
      title: "Couldn’t load files",
      error: { message: "Boom", code: 500 },
      onRetry: retry,
    },
  },
  {
    id: "artifacts-shared/error-state/retrying",
    component: "ArtifactsErrorState",
    props: {
      error: { message: "Boom" },
      onRetry: retry,
      retrying: true,
    },
  },
  {
    id: "artifacts-shared/error-state/denied",
    component: "ArtifactsErrorState",
    props: {
      title: "Couldn’t load files",
      error: { message: "Forbidden", code: "FORBIDDEN" },
      onRetry: retry,
    },
  },
  {
    id: "artifacts-shared/error-state/quota",
    component: "ArtifactsErrorState",
    props: {
      error: {
        message: "This account has reached its repository limit.",
        code: 10307,
        status: 429,
      },
      onRetry: retry,
    },
  },
  {
    id: "artifacts-shared/error-state/not-found",
    component: "ArtifactsErrorState",
    props: {
      title: "Couldn’t open this file",
      error: { message: "Not found", code: "NOT_FOUND" },
    },
  },
  {
    id: "artifacts-shared/error-state/search-limit",
    component: "ArtifactsErrorState",
    props: {
      error: { message: "Too large", code: "SEARCH_LIMIT" },
      onRetry: retry,
    },
  },
  {
    id: "artifacts-shared/error-state/actions",
    component: "ArtifactsErrorState",
    props: {
      error: { message: "Boom" },
      onRetry: retry,
      actions: {
        node: { component: "Button", props: { size: "sm" }, children: "Back" },
      },
    },
  },
  // Error banner
  {
    id: "artifacts-shared/error-banner/refresh",
    component: "ArtifactsErrorBanner",
    props: { title: "Couldn’t load commits", error: { message: "Boom" } },
  },
  {
    id: "artifacts-shared/error-banner/retry",
    component: "ArtifactsErrorBanner",
    props: {
      title: "Couldn’t load commits",
      error: { message: "Boom" },
      onRetry: retry,
    },
  },
  {
    id: "artifacts-shared/error-banner/quota",
    component: "ArtifactsErrorBanner",
    props: {
      error: {
        message: "This account has reached its storage limit.",
        code: 10308,
      },
      onRetry: retry,
      retrying: true,
    },
  },
  // Empty
  {
    id: "artifacts-shared/empty/title",
    component: "ArtifactsEmpty",
    props: { title: "No repositories yet" },
  },
  {
    id: "artifacts-shared/empty/complete",
    component: "ArtifactsEmpty",
    props: {
      icon: { node: { icon: "Folder", props: { size: 32 } } },
      title: "This folder is empty",
      description: "Push a commit to add files to this folder.",
      contents: {
        node: {
          component: "Button",
          props: { size: "sm", variant: "secondary" },
          children: "Copy clone command",
        },
      },
    },
  },
  // Loading and skeletons
  {
    id: "artifacts-shared/loading",
    component: "ArtifactsLoading",
  },
  {
    id: "artifacts-shared/loading/label",
    component: "ArtifactsLoading",
    props: { label: "Loading commits…", className: "py-4" },
  },
  {
    id: "artifacts-shared/skeleton",
    component: "ArtifactsSkeleton",
    props: { className: "flex flex-col gap-2 p-4" },
    children: [skeletonText(62), skeletonText(45, 0.1), skeletonText(74, 0.2)],
  },
  {
    id: "artifacts-shared/skeleton/shapes",
    component: "div",
    props: { className: "flex items-center gap-3 p-4" },
    children: [
      {
        component: "ArtifactsSkeletonShape",
        props: { className: "size-4 rounded-full" },
      },
      {
        component: "ArtifactsSkeletonText",
        props: { size: "base", width: 52, className: "w-48" },
      },
      {
        component: "ArtifactsSkeletonText",
        props: { size: "xs", width: 38.4, delay: 0.3, className: "w-24" },
      },
    ],
  },
  // List footer
  {
    id: "artifacts-shared/list-footer/more",
    component: "ArtifactsListFooter",
    props: {
      title: "Couldn’t load more commits",
      list: { data: { items: [], hasMore: true }, loadMore: "more", retry },
    },
  },
  {
    id: "artifacts-shared/list-footer/fetching",
    component: "ArtifactsListFooter",
    props: {
      title: "Couldn’t load more commits",
      list: {
        data: { items: [], hasMore: true },
        isFetching: true,
        loadMore: "more",
        retry,
      },
    },
  },
  {
    id: "artifacts-shared/list-footer/failed",
    component: "ArtifactsListFooter",
    props: {
      title: "Couldn’t load more commits",
      retryIcon: { icon: "ArrowClockwise" },
      list: {
        data: { items: [], hasMore: true },
        error: { message: "Boom" },
        failed: "more",
        loadMore: "more",
        retry,
      },
    },
  },
  {
    id: "artifacts-shared/list-footer/failed-label",
    component: "ArtifactsListFooter",
    props: {
      title: "Couldn’t load more commits",
      retryLabel: "Failed...try again?",
      disabled: true,
      list: {
        data: { items: [], hasMore: true },
        error: { message: "Boom" },
        failed: "more",
        loadMore: "more",
        retry,
      },
    },
  },
  // File list retry
  {
    id: "artifacts-shared/file-list-retry",
    component: "ArtifactsFileListRetry",
    props: { onRetry: retry },
  },
  {
    id: "artifacts-shared/file-list-retry/retrying",
    component: "ArtifactsFileListRetry",
    props: { onRetry: retry, retrying: true },
  },
  {
    id: "artifacts-shared/file-list-retry/no-retry",
    component: "ArtifactsFileListRetry",
  },
  // File label
  {
    id: "artifacts-shared/file-label",
    component: "div",
    props: { className: "flex w-80 p-4 text-sm" },
    children: {
      component: "ArtifactsFileLabel",
      props: { name: "README.md" },
    },
  },
  {
    id: "artifacts-shared/file-label/matched",
    component: "div",
    props: { className: "flex w-80 p-4 text-sm" },
    children: {
      component: "ArtifactsFileLabel",
      props: { name: "artifacts-shared.tsx", query: "shared" },
    },
  },
  {
    id: "artifacts-shared/file-label/fuzzy",
    component: "div",
    props: { className: "flex w-80 p-4 text-sm" },
    children: {
      component: "ArtifactsFileLabel",
      props: { name: "file-tree-model.ts", query: "ftm" },
    },
  },
  {
    id: "artifacts-shared/file-label/short",
    component: "div",
    props: { className: "flex w-48 p-4 text-sm" },
    children: {
      component: "ArtifactsFileLabel",
      props: { name: longName, className: "flex-1" },
    },
  },
  {
    id: "artifacts-shared/file-label/short-matched",
    component: "div",
    props: { className: "flex w-48 p-4 text-sm" },
    children: {
      component: "ArtifactsFileLabel",
      props: { name: longName, query: "browser" },
    },
  },
  // Search morph
  {
    id: "artifacts-shared/search-morph/closed",
    component: "div",
    props: { className: "flex p-4" },
    children: {
      component: "ArtifactsSearchMorph",
      props: {
        open: false,
        value: "",
        label: "Search files",
        placeholder: "Go to file",
        cancelLabel: "Close search",
        openClassName: "w-56",
      },
    },
  },
  {
    id: "artifacts-shared/search-morph/open",
    component: "div",
    props: { className: "flex p-4" },
    children: {
      component: "ArtifactsSearchMorph",
      props: {
        open: true,
        value: "shared",
        label: "Search files",
        placeholder: "Go to file",
        cancelLabel: "Close search",
        openClassName: "w-56",
        triggerProps: { "aria-keyshortcuts": "t", "data-shortcut": "t" },
        inputProps: { "data-file-search": "" },
      },
    },
  },
  {
    id: "artifacts-shared/search-morph/busy",
    component: "div",
    props: { className: "flex p-4" },
    children: {
      component: "ArtifactsSearchMorph",
      props: {
        busy: true,
        open: true,
        value: "",
        label: "Search files",
        placeholder: "Go to file",
        cancelLabel: "Close search",
        openClassName: "w-56",
      },
    },
  },
  {
    id: "artifacts-shared/search-morph/disabled",
    component: "div",
    props: { className: "flex p-4" },
    children: {
      component: "ArtifactsSearchMorph",
      props: {
        open: false,
        disabled: true,
        value: "",
        label: "Search files",
        cancelLabel: "Close search",
        openClassName: "w-56",
      },
    },
  },
  // Phone sheet pieces
  {
    id: "artifacts-shared/sheet-search",
    component: "div",
    props: { className: "px-4" },
    children: {
      component: "ArtifactsSheetSearch",
      props: {
        value: "",
        label: "Search files",
        placeholder: "Go to file",
      },
    },
  },
  {
    id: "artifacts-shared/sheet-group",
    component: "div",
    props: { className: "px-4" },
    children: {
      component: "ArtifactsSheetGroup",
      props: { title: "Recent files" },
      children: [
        { component: "li", children: "README.md" },
        { component: "li", children: "src/index.ts" },
      ],
    },
  },
  // Matches with nothing found
  {
    id: "artifacts-shared/matches/none",
    component: "ArtifactsMatches",
    props: { paths: ["README.md", "src/app.ts"], recent: [], query: "zzz" },
  },
  {
    id: "artifacts-shared/matches/incomplete",
    component: "ArtifactsMatches",
    props: {
      paths: [],
      recent: [],
      query: "zzz",
      complete: false,
      foldersRead: 1200,
      onKeepSearching: "keep",
    },
  },
  {
    id: "artifacts-shared/matches/walking",
    component: "ArtifactsMatches",
    props: {
      paths: [],
      recent: [],
      query: "zzz",
      complete: false,
      foldersRead: 1,
      walking: true,
      onKeepSearching: "keep",
    },
  },
  // File icons
  {
    id: "artifacts-shared/file-icon",
    component: "div",
    props: { className: "flex items-center gap-3 p-4" },
    children: [
      { component: "ArtifactsFileIcon", props: { path: "src/app.ts" } },
      { component: "ArtifactsFileIcon", props: { path: "README.md" } },
      { component: "ArtifactsFileIcon", props: { path: "package.json" } },
      { component: "ArtifactsFileIcon", props: { path: "src/app.test.tsx" } },
      { component: "ArtifactsFileIcon", props: { path: "next.config.js" } },
      { component: "ArtifactsFileIcon", props: { path: "Dockerfile" } },
      { component: "ArtifactsFileIcon", props: { path: "notes.unknown" } },
      {
        component: "ArtifactsFileIcon",
        props: { path: "styles.css", className: "size-8" },
      },
    ],
  },
  {
    id: "artifacts-shared/file-icon/large",
    component: "ArtifactsFileIcon",
    props: { path: "vite.config.ts", className: "size-8" },
  },
];
