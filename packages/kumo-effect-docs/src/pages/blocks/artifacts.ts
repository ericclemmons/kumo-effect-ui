// Port of kumo-docs-astro/src/pages/blocks/artifacts.mdx. The prose
// reproduces the DOM the browser parses from the MDX's `<p>` blocks.
import { ComponentSection } from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  ArtifactsComposedDemo,
  ArtifactsHashDemo,
  ArtifactsHeroDemo,
  ArtifactsLoadStatesDemo,
  ArtifactsRenderersDemo,
  ArtifactsRepositoryDemo,
  ArtifactsRouterLinkDemo,
  ArtifactsStateDemo,
} from "../../demos/ArtifactsDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectOnly, highlight } from "../../lib/highlight.ts";
import { definePage, inline } from "../../lib/page.ts";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

// ComponentPreview.astro joins its classes with `class:list`, which keeps
// `rounded-t-lg` beside the page's `rounded-lg`; `cn` would merge it away.
const preview = <M>(
  h: Html.H<M>,
  props: { section: string; id?: string; children: View.Input<M, any> },
) =>
  h.div
    .class(
      "flex min-h-[120px] items-center justify-center rounded-t-lg border border-kumo-hairline bg-kumo-canvas p-6 not-prose overflow-hidden rounded-lg",
    )
    .attrs({
      ...(props.id && { id: props.id }),
      "data-vr-demo": "",
      "data-vr-section": props.section,
    })
    .children(props.children);

export default definePage({
  slug: "artifacts",
  title: "Artifacts",
  description:
    "A repository browser for Cloudflare Artifacts powered by @cloudflare/artifacts: list repositories, create one, browse files, inspect diffs and commits, and clone.",
  sourceFile: "blocks/artifacts",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        preview(h, {
          section: "artifacts-hero",
          id: "try-the-full-browser",
          children: ArtifactsHeroDemo(h),
        }),
        h.p,
        d.effectP(
          "This interactive demo uses the docs site\u2019s mock API. In your app, connect\nit with your own loaders as shown below. Browse files,\ncommits and branch comparisons, or open `locked-repo` and \n`empty-repo`. Two repositories show the extremes: one with the\nlongest name and description the API takes (256 and 1,024 characters), and \n`x` with the shortest name and none.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        h.p,
        d.effectP(
          "The Effect UI `Artifacts` block takes plain async loaders. The React bindings of ",
        ),
        h.a
          .attrs({ href: "https://github.com/cloudflare/artifacts-sdk" })
          .children(h.code.children("@cloudflare/artifacts")),
        " ",
        d.effectP(
          "(the Artifacts SDK) aren\u2019t ported, so you write the loaders, usually as\ncalls to your own API. With [Kumo Effect UI and Tailwind v4](/installation)\nset up, install the package from your project root.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "bash",
              `npm install @ericclemmons/kumo-effect-ui effect`,
            ),
          ),
        ),
        h.p,
        d.effectP(
          "The block ships in the package, so there is nothing to copy. Import it from\n`@ericclemmons/kumo-effect-ui/blocks/artifacts/artifacts` and its parts from\nthe sibling `artifacts-*` modules. Make sure Tailwind scans the package and\nadd `isolate` to your app wrapper\u2019s classes so popups stack above its content.",
        ),
        h.p,
        h.p,
        d.effectP("Writing the loaders for your own backend? See "),
        h.a
          .attrs({ href: "#manual-data-wiring-without-the-sdk" })
          .children(d.p("Manual data wiring (without the SDK)")),
        " ",
        d.p("at the end of this page."),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Quick start"),
        h.p,
        d.effectP(
          "Spread your loaders into `Artifacts`. `ArtifactsProvider` and\n`useArtifactsLoaders()` from `@cloudflare/artifacts/react` aren\u2019t ported:\neach loader is an async function that gets its arguments and an `AbortSignal`.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// src/app.ts
import { Artifacts } from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import type { Html } from "effect/ui/html";
// repos, repo, refs, tree, paths, file, commits, commit: see
// "Manual data wiring" at the end of this page.
import { loaders } from "./artifacts-loaders";

export const Repositories = <M>(h: Html.H<M>) =>
  Artifacts(h, { ...loaders, namespace: "acme" });`,
            ),
          ),
        ),
        h.p,
        d.p(
          "On your Worker, mount `handleArtifacts` from \n`@cloudflare/artifacts/server` behind your app\u2019s access check\nand map each namespace to its Artifacts binding.",
        ),
        h.p,
        d.code(
          highlight(
            "ts",
            `// worker.ts
import {
  handleArtifacts,
  type ArtifactsWorkerBinding,
} from "@cloudflare/artifacts/server";

export function readRepositories(
  request: Request,
  env: { ACME: ArtifactsWorkerBinding },
) {
  return handleArtifacts(request, {
    bindings: { acme: env.ACME },
    basePath: "/api/artifacts",
  });
}`,
          ),
        ),
        h.p,
        d.effectP(
          "If your server can mount `handleArtifacts`, point your loaders at it. Give the\nblock a `key`, and change it when the signed-in user changes, so the block\nstarts over without data from the last session. The loaders feed\nrepositories, refs, folders, files, README previews, file search, commit\nhistory, commit diffs and Compare.",
        ),
        h.p,
        h.p,
        d.effectP(
          "Repository actions (`onCreateRepo`, `onImportRepo`, \n`onForkRepo`, `onDeleteRepo`), Clone (\n`onCreateToken`) and token management (`tokens`, \n`onRevokeToken`) require separate server permissions. Pass only\nthe callbacks the viewer can use alongside `...loaders`. They return\npromises, not messages.",
        ),
        h.p,
        h.p,
        d.effectP(
          "For a custom repository view, pass `repository` and draw the block\u2019s\nexported parts. See the ",
        ),
        h.a
          .attrs({ href: "https://github.com/cloudflare/artifacts-sdk" })
          .children(d.p("Artifacts SDK repository")),
        " ",
        d.p("for full server and client options."),
        h.p,
        d.h3("One repository"),
        h.p,
        d.p(
          "Set `defaultLocation` to open a repository on first render while\nkeeping Back and repository search available.",
        ),
        h.p,
        preview(h, {
          section: "artifacts-repository",
          children: ArtifactsRepositoryDemo(h),
        }),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Artifacts } from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import type { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

export const DocsRepository = <M>(h: Html.H<M>) =>
  Artifacts(h, { ...loaders, defaultLocation: { repo: "docs" } });`,
            ),
          ),
        ),
        d.h3("Refreshing and retrying"),
        h.p,
        d.p(
          "Set `refreshInterval` in milliseconds to refresh visible data\nwhile the page is active. A refresh skips requests already in flight and\nkeeps loaded pages visible. Choose Failed below and try again.",
        ),
        h.p,
        preview(h, {
          section: "artifacts-load-states",
          children: ArtifactsLoadStatesDemo(h),
        }),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Artifacts } from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import type { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

export const AutoRefreshingRepositories = <M>(h: Html.H<M>) =>
  Artifacts(h, { ...loaders, refreshInterval: 30_000 });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Diffs and compare"),
        h.p,
        d.effectP(
          "Pass the `commitDiff` and `compare` loaders to turn on commit diffs and\nthe Compare tab. Commits show changes as diffs, defaulting\nto Split layout (with Unified available), Collapse all and, on wide\nscreens, a file tree of the changed files to jump to. The Compare tab\n(placed between Files and Commits) lets people pick a base and a branch,\ntag or commit to inspect changes since they diverged (\n`base\u2026head`) along with the commits only on the compare side.\nOpen Compare or Commits in \n[the interactive demo above](#try-the-full-browser) to try both.",
        ),
        h.p,
        h.p,
        d.effectP(
          "To draw diff lines with another library, pass a view function,\n`(h, input) => \u2026`, as `renderDiff`. The block keeps the file headers and\npasses the patch, both texts when known, and the layout.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import {
  Artifacts,
  type ArtifactsRenderDiffInput,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import type { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

const PlainDiff = <M>(h: Html.H<M>, { patch }: ArtifactsRenderDiffInput) =>
  h.pre.class("overflow-x-auto p-3 font-mono text-xs").children(patch ?? "");

export const Repositories = <M>(h: Html.H<M>) =>
  Artifacts(h, { ...loaders, renderDiff: PlainDiff });`,
            ),
          ),
        ),
        h.p,
        d.effectP(
          "`ArtifactsDiffList(h, { files })` and `ArtifactsDiff(h, { \u2026 })` from\n`artifacts-diff` show diffs anywhere, such as in your own layout.\n`.diff` and `.patch` files preview with the same viewer.",
        ),
        h.p,
        h.p,
        d.p(
          "Each changed file uses a unified `patch`, with optional full\ntext in `oldFile` and `newFile` so people can expand\nhidden lines around each change. When server limits leave files out, \n`truncated` and `omittedFiles` tell the user how many\nare missing instead of showing a partial list as the whole change. A file\nwith `approximate: true` is marked as an approximate diff. When \n`compare` rejects with `NOT_FOUND` (such as in an\nempty repository), the tab shows that there is nothing to compare.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Routing and state"),
        h.p,
        d.effectP(
          'The `location` value selects the current view. Use\n`null` for the list, `{ view: "create" }` for\ncreation or `{ repo, tab?, ref?, path?, file?, commit?, base?, head?, compareMode? }`\nfor a repository. Leave it out\nand the block keeps it. Pass `location` and\n`onLocationChange` to keep it in your component\u2019s model or the URL:\n`onLocationChange` returns your message. `formatLocation` and `parseLocation` turn\nit into a query string (`repo=site&file=README.md`) and back.',
        ),
        h.p,
        h.p,
        d.effectP(
          "Pass `getHref` and every row, tab and breadcrumb becomes a real\nlink (open in a new tab works). A plain click still goes through\n`onLocationChange`. Kumo\u2019s `LinkProvider` isn\u2019t ported, so the links\nare plain anchors, not your router\u2019s Link. Nothing reads `window` on import.",
        ),
        h.p,
        d.h3("React state"),
        preview(h, {
          section: "artifacts-state",
          children: ArtifactsStateDemo(h),
        }),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import {
  Artifacts,
  type ArtifactsLocation,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

const Message = UiSchema.TaggedEnum({
  ChangedLocation: { location: Schema.Any },
});

export const ControlledRepositories = Html.component({
  name: "ControlledRepositories",
  model: Schema.Struct({ location: Schema.Any }),
  message: Message,
}).make({
  init: () => ({ location: null }),
  update: {
    ChangedLocation: ($, { location }) => $.evolve({ location }),
  },
  view: (h, { location }) =>
    Artifacts(h, {
      ...loaders,
      location: location as ArtifactsLocation | null,
      onLocationChange: (next) => Message.ChangedLocation({ location: next }),
    }),
});`,
            ),
          ),
        ),
        d.h3("URL fragment and fork"),
        h.p,
        d.p(
          "Open `docs` and select Fork. The example prints the source and\ndestination and adds the fork to the local list. Back and Forward restore\nthe selected repository and its scope.",
        ),
        h.p,
        preview(h, {
          section: "artifacts-hash",
          children: ArtifactsHashDemo(h),
        }),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import {
  Artifacts,
  formatLocation,
  parseLocation,
  type ArtifactsLocation,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import { Effect, Queue, Schema, Stream } from "effect";
import { Command, Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

const Message = UiSchema.TaggedEnum({
  ReadHash: { location: Schema.Any },
  Navigated: { location: Schema.Any, replace: Schema.Boolean },
  Ignored: {},
});

// The URL fragment, read once mounted and on every \`hashchange\`.
const WatchHash = Mount.makeStream("WatchHash", {}, () =>
  Stream.callback<ArtifactsLocation | null>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const read = () =>
          Queue.offerUnsafe(queue, parseLocation(window.location.hash));
        read();
        window.addEventListener("hashchange", read);
        return read;
      }),
      (read) => Effect.sync(() => window.removeEventListener("hashchange", read)),
    ),
  ),
);

const PushHash = Command.make(
  "app/PushHash",
  { args: { hash: Schema.String, replace: Schema.Boolean } },
  ({ hash, replace }) =>
    Effect.sync(() => {
      if (replace) window.history.replaceState(null, "", hash);
      else window.history.pushState(null, "", hash);
      return Message.Ignored();
    }),
);

export const HashRoutedRepositories = Html.component({
  name: "HashRoutedRepositories",
  model: Schema.Struct({ location: Schema.Any }),
  message: Message,
}).make({
  init: () => ({ location: null }),
  update: {
    ReadHash: ($, { location }) => $.evolve({ location }),
    Navigated: ($, { location, replace }) =>
      $.evolve({ location }).run(
        PushHash.make({ hash: \`#\${formatLocation(location)}\`, replace }),
      ),
    Ignored: ($) => $.set($.model),
  },
  view: (h, { location }) =>
    h.div
      .onMount(
        WatchHash().pipe(Mount.map((location) => Message.ReadHash({ location }))),
      )
      .children(
        Artifacts(h, {
          ...loaders,
          location: location as ArtifactsLocation | null,
          getHref: (next) => \`#\${formatLocation(next)}\`,
          onLocationChange: (next, { replace }) =>
            Message.Navigated({ location: next, replace }),
        }),
      ),
});`,
            ),
          ),
        ),
        d.h3("Your router\u2019s Link"),
        preview(h, {
          section: "artifacts-router-link",
          children: ArtifactsRouterLinkDemo(h),
        }),
        d.h3("Next.js (App Router)"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Next.js is a React framework, and Kumo's LinkProvider isn't ported, so
// there is no Next.js adapter. Let your router own the URL and read
// \`location\` from it: the block draws links with \`getHref\` and sends
// clicks through \`onLocationChange\`.
import {
  Artifacts,
  formatLocation,
  parseLocation,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

const Message = UiSchema.TaggedEnum({
  Navigated: { url: Schema.String },
});

export const RepoBrowser = Html.component({
  name: "RepoBrowser",
  model: Schema.Struct({ url: Schema.String }),
  message: Message,
}).make({
  init: () => ({ url: "/repos" }),
  update: {
    Navigated: ($, { url }) => $.evolve({ url }),
  },
  view: (h, { url }) =>
    Artifacts(h, {
      ...loaders,
      location: parseLocation(url.split("?")[1] ?? ""),
      getHref: (next) => \`/repos?\${formatLocation(next)}\`,
      onLocationChange: (next) =>
        Message.Navigated({ url: \`/repos?\${formatLocation(next)}\` }),
    }),
});`,
            ),
          ),
        ),
        h.p,
        d.effectP(
          "`update` stores the new URL. To write it to the browser\u2019s history as\nwell, run a command from `update`, as `PushHash` does in the URL fragment\nexample above.",
        ),
        h.p,
        d.h3("React Router"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// React Router isn't available in Effect UI. Keep the query string in your
// model and push it with a command, like the URL fragment example.
import {
  Artifacts,
  formatLocation,
  parseLocation,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

const Message = UiSchema.TaggedEnum({
  Navigated: { query: Schema.String, replace: Schema.Boolean },
  Ignored: {},
});

const PushQuery = Command.make(
  "app/PushQuery",
  { args: { query: Schema.String, replace: Schema.Boolean } },
  ({ query, replace }) =>
    Effect.sync(() => {
      const url = \`?\${query}\`;
      if (replace) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
      return Message.Ignored();
    }),
);

export const RepoBrowser = Html.component({
  name: "RepoBrowser",
  model: Schema.Struct({ query: Schema.String }),
  message: Message,
}).make({
  init: () => ({ query: window.location.search.slice(1) }),
  update: {
    Navigated: ($, { query, replace }) =>
      $.evolve({ query }).run(PushQuery.make({ query, replace })),
    Ignored: ($) => $.set($.model),
  },
  view: (h, { query }) =>
    Artifacts(h, {
      ...loaders,
      location: parseLocation(query),
      getHref: (next) => \`?\${formatLocation(next)}\`,
      onLocationChange: (next, { replace }) =>
        Message.Navigated({ query: formatLocation(next), replace }),
    }),
});`,
            ),
          ),
        ),
        d.h3("Vite SPA, no router"),
        h.p,
        d.effectP(
          "Keep the location in your component\u2019s model or the URL fragment. With a\nshared store, pass the store\u2019s value as `location` and return a message\nthat updates it from `onLocationChange`.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Editing the installed block"),
        h.p,
        d.effectP(
          "The block ships in the package, so you change it through props and\nparts instead of editing copied files. To change the repository view, pass\n`repository: (h, view) => \u2026` and draw the parts from\n`artifacts-repo-browser`. The repository list and create form keep their\nown routes, so Back still works.",
        ),
        h.p,
        " ",
        effectOnly(
          h.table.children(
            h.thead.children(
              h.tr.children(h.th.children("To change"), h.th.children("Use")),
            ),
            h.tbody.children(
              h.tr.children(
                h.td.children("Header, tabs and path bar"),
                h.td.children(
                  ...inline(
                    h,
                    "`repository` with the parts in `artifacts-repo-browser`",
                  ),
                ),
              ),
              h.tr.children(
                h.td.children("Creation, import and the repository list"),
                h.td.children(
                  ...inline(h, "`onCreateRepo`, `onImportRepo`, `labels`"),
                ),
              ),
              h.tr.children(
                h.td.children("Clone, fork and delete controls"),
                h.td.children(
                  ...inline(
                    h,
                    "`ArtifactsRepoHeader`\u2019s `actions`, with the parts in `artifacts-actions`",
                  ),
                ),
              ),
              h.tr.children(
                h.td.children("Clone command formatting"),
                h.td.children(
                  ...inline(
                    h,
                    "Not configurable: `defaultCloneCommands` in `artifacts-utils`",
                  ),
                ),
              ),
              h.tr.children(
                h.td.children("Copy and translations"),
                h.td.children(
                  ...inline(h, "`labels` (defaults in `artifacts-labels`)"),
                ),
              ),
              h.tr.children(
                h.td.children("Author lookup, avatars and agent labels"),
                h.td.children(...inline(h, "`authors`")),
              ),
              h.tr.children(
                h.td.children("File previews and syntax highlighting"),
                h.td.children(
                  ...inline(
                    h,
                    "`previews` (built-ins in `artifacts-previews`); `renderCode` on `ArtifactsFileView`",
                  ),
                ),
              ),
              h.tr.children(
                h.td.children("File icons"),
                h.td.children(
                  ...inline(h, "`renderFileIcon`, or a preview\u2019s `icon`"),
                ),
              ),
              h.tr.children(
                h.td.children("Diffs and the Compare tab"),
                h.td.children(
                  ...inline(
                    h,
                    "`renderDiff`, `commitDiff`, `compare`; parts in `artifacts-diff` and `artifacts-compare`",
                  ),
                ),
              ),
            ),
          ),
        ),
        d.h3("Your own layout"),
        h.p,
        d.effectP(
          "This example adds a sidebar to the repository view and changes the copy\nto French. Use the back arrow or the list link to see the default list.\nTo change one button, pass your own to `ArtifactsRepoHeader`\u2019s `actions`.",
        ),
        h.p,
        preview(h, {
          section: "artifacts-composed",
          children: ArtifactsComposedDemo(h),
        }),
        d.h3("Scope the browser in code"),
        h.p,
        d.effectP(
          "Pass `namespace` on `Artifacts` as a string or a list of\npermitted namespaces; leave it out for the server\u2019s default. When combining results, return the namespace on each\nrow. The browser keeps it in routes, requests and action targets without\nadding labels or a picker. Use descriptions to distinguish repositories that\nshare a name. Create and import use the namespace on the route, then the\nfirst configured value, then the server default. If a route falls outside\nthe configured scope, the browser stops loading that view. Change the\nblock\u2019s `key` when switching accounts or backends to reset its state.",
        ),
        h.p,
        d.h3("Find and reveal files"),
        h.p,
        h.p.children(
          "Press ",
          h.kbd.children("/"),
          " while browsing files to search. Type part of a filename,\nan abbreviation such as ",
          h.code.children("pymcrd"),
          " for ",
          h.code.children("payment-card.tsx"),
          ",\nor a folder followed by a space and a filename. Recent files win ties.\nOn desktop, use the tree button on a result to reveal it without opening it.\nEscape brings back the original preview. Pass ",
          h.code.children("filterTreeOnSearch"),
          "\nto narrow the sidebar to matching paths while searching.",
        ),
        h.p,
        h.p,
        d.p(
          "The file tree combines single-child\nfolders when they fit and pins up to two ancestors while scrolling.\nUse the arrow keys to navigate, type a name to move focus, then press Enter\nto open a file. Selection stays on the open file when switching views.",
        ),
        h.p,
        d.h3("Previews and code"),
        h.p,
        d.p(
          "Below 640 px the filename opens the file sheet. At 640 px and above,\nthe toolbar shows a sidebar button and breadcrumbs for nested paths.\nThe sidebar starts closed below 768 px. At these narrower widths,\nswitching to Commits expands the branch icon to show the selected\nbranch or tag. Below 640 px the picker fills the toolbar.",
        ),
        h.p,
        h.p,
        d.p(
          "For text files with a preview, Preview and Code appear beside search\nwhen the browser is at least 768 px wide. In narrower panels, open the\nthree-dot menu and choose Show code or Show preview. Below 640 px,\nuse the repository menu beside the title. Keep `ArtifactsRepoMenu`\nin a custom header so phone users can reach these actions.",
        ),
        h.p,
        h.p,
        d.effectP(
          "Pass `previews` to `Artifacts`, starting from the `previews` array\nexported by `artifacts-previews`. Remove an entry to disable it, or add a\nrenderer: `render` is a view function, `(h, input) => \u2026`. A filename match wins\nover an extension. Longer extensions win, and a later entry wins a tie.\nEvery text file can open as code with `plain: true` in its location.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// Add this entry to the array you pass as \`previews\`.
{
  id: "todo",
  match: { extensions: ["todo"] },
  label: "Checklist",
  render: (h, { text }) =>
    h.ul.children(...text.split("\\n").map((line) => h.li.children(line))),
}`,
            ),
          ),
        ),
        " ",
        h.table.children(
          h.thead.children(
            h.tr.children(
              h.th.children(...inline(h, "Built-in (`id`)")),
              h.th.children("Files"),
              h.th.children("Needs"),
              h.th.children("Shows"),
            ),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children(...inline(h, "`markdown`")),
              h.td.children(...inline(h, "`.md`, `.markdown`, `.mdx`")),
              h.td.children("text"),
              h.td.children(
                "The block\u2019s safe Markdown: no raw HTML, no images from other hosts, relative links open in the block",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`svg`")),
              h.td.children(...inline(h, "`.svg`")),
              h.td.children("text"),
              h.td.children(
                ...inline(
                  h,
                  "The image, drawn from the file\u2019s text in an `<img>`, so scripts inside never run",
                ),
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`image`")),
              h.td.children(
                ...inline(
                  h,
                  "`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.avif`, `.ico`, `.bmp`, `.apng`",
                ),
              ),
              h.td.children(...inline(h, "`url`")),
              h.td.children("The image"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`csv`")),
              h.td.children(...inline(h, "`.csv`, `.tsv`")),
              h.td.children("text"),
              h.td.children("A Kumo Table, first 1,000 rows (up to 2 MiB)"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`json`")),
              h.td.children(
                ...inline(h, "`.json`, `.jsonc`, `.geojson`, `.webmanifest`"),
              ),
              h.td.children("text"),
              h.td.children(
                ...inline(
                  h,
                  "A tree that folds; `.jsonc` comments and trailing commas are fine",
                ),
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`diff`")),
              h.td.children(...inline(h, "`.diff`, `.patch`")),
              h.td.children("text"),
              h.td.children(
                "Each changed file\u2019s diff, in the same viewer as commits. A file with no changes in it shows as code",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`pdf`")),
              h.td.children(...inline(h, "`.pdf`")),
              h.td.children(...inline(h, "`url`")),
              h.td.children(
                "The browser\u2019s PDF viewer, from bytes fetched and re-typed as PDF (up to 50 MiB)",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`audio`")),
              h.td.children(
                ...inline(
                  h,
                  "`.mp3`, `.wav`, `.ogg`, `.oga`, `.m4a`, `.flac`, `.aac`, `.opus`",
                ),
              ),
              h.td.children(...inline(h, "`url`")),
              h.td.children("The browser\u2019s audio player"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`video`")),
              h.td.children(
                ...inline(h, "`.mp4`, `.webm`, `.mov`, `.m4v`, `.ogv`"),
              ),
              h.td.children(...inline(h, "`url`")),
              h.td.children("The browser\u2019s video player"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`html`")),
              h.td.children(...inline(h, "`.html`, `.htm`")),
              h.td.children("text"),
              h.td.children(
                ...inline(
                  h,
                  '**Opt in by adding `builtins.html`.** The page in a `sandbox=""` iframe: no scripts, forms or requests to other hosts',
                ),
              ),
            ),
          ),
        ),
        h.p,
        d.p(
          "Text previews skip binary files. URL previews require `file.url`.\nThe default text preview limit is 1 MiB. Set `maxBytes` to\nchange a format\u2019s preview limit. Files above that limit ask before\nrendering unless the text also exceeds the inline source limit. The built-in\nPDF viewer caps previews at 50 MiB. Larger PDFs offer Download.",
        ),
        h.p,
        h.p,
        d.p(
          "CSV and TSV previews show up to 1,000 data rows. JSON previews show up\nto 1,000 entries per array or object. When a preview is incomplete, the\ncount and Download stay visible as you scroll. Download saves the full file.",
        ),
        h.p,
        h.p,
        d.p(
          "For source over 1 MiB, the viewer shows the size and line count.\n** View raw** opens the complete text in a new tab.\n** Download** saves the original file when the loader supplies\na URL, or the decoded text otherwise. The loader still returns the full\ntext. Providing `size` and `lineCount` saves the\nbrowser from measuring it.",
        ),
        h.p,
        h.p,
        d.effectP(
          "Code uses `@ericclemmons/kumo-effect-ui/code` to highlight supported file\nextensions in light and dark mode. Shiki loads the grammar when you open\nthe source. Unknown formats and expanded files over 5,000 lines use plain\ntext with line numbers. To replace this renderer, pass `renderCode` to\n`ArtifactsFileView` in your own `repository` layout; the default is\n`CodeView` from `artifacts-code`.",
        ),
        h.p,
        h.p,
        d.effectP(
          "This demo also draws Markdown with its own GFM renderer and a custom\nchecklist for `.todo` files.",
        ),
        h.p,
        preview(h, {
          section: "artifacts-renderers",
          children: ArtifactsRenderersDemo(h),
        }),
        d.h3("More preview recipes"),
        h.p,
        d.effectP(
          "Add any of these entries to the list you pass as `previews`. Install the\nparser or renderer only for the formats you use. A preview that throws while\ndrawing, such as on a parse error, shows a note and a way back to code. A\npreview that loads something itself reports its own failures.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { parse as parseYaml } from "yaml";
import { parse as parseToml } from "smol-toml";
import {
  Artifacts,
  type ArtifactsPreview,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import {
  builtins,
  previews,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts-previews";
import type { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";
import { MermaidPreview } from "./mermaid-preview";
import { NotebookPreview } from "./notebook-preview";
import { FontPreview } from "./font-preview";
import { AnsiLogPreview } from "./ansi-preview";

// YAML and TOML: parse, then draw with the built-in JSON tree.
const asTree =
  (parse: (text: string) => unknown): ArtifactsPreview["render"] =>
  (h, input) =>
    builtins.json.render(h, {
      ...input,
      text: JSON.stringify(parse(input.text)),
    });

const recipes: readonly ArtifactsPreview[] = [
  ...previews,
  { id: "mermaid",
    match: { extensions: ["mmd", "mermaid"] },
    label: "Diagram",
    render: (h, { path, text }) =>
      MermaidPreview(h, { key: \`mermaid:\${path}\`, props: { text } }),
  },
  { id: "yaml", match: { extensions: ["yaml", "yml"] }, render: asTree(parseYaml) },
  { id: "toml", match: { extensions: ["toml"] }, render: asTree(parseToml) },
  { id: "notebook",
    match: { extensions: ["ipynb"] },
    label: "Notebook",
    maxBytes: 5_000_000,
    render: NotebookPreview,
  },
  { id: "font",
    match: { extensions: ["woff2", "woff", "ttf", "otf"] },
    needs: "url",
    render: (h, { url }) =>
      FontPreview(h, { key: \`font:\${url}\`, props: { url: url ?? "" } }),
  },
  { id: "log",
    match: { extensions: ["log"] },
    label: "Colours",
    render: AnsiLogPreview,
  },
  { ...builtins.json, id: "har", match: { extensions: ["har"] } },
];

export const Demo = <M>(h: Html.H<M>) =>
  Artifacts(h, { ...loaders, previews: recipes });`,
            ),
          ),
        ),
        h.p,
        d.effectP(
          "**Mermaid.** Loaded with a dynamic `import()`, so the\nlibrary downloads only when a diagram opens. `securityLevel:\n\u201cstrict\u201d` escapes HTML in labels and drops click handlers, and the\nSVG is shown as an `<img>`, where nothing in it can run.\nThe theme follows Kumo\u2019s dark mode. For `mermaid` code\nblocks inside Markdown, override `markdown` with your own renderer (as the\ndemo above does) and draw those code blocks with the same component.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// mermaid-preview.ts
import { Effect, Queue, Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
  Rendered: { svg: Schema.String },
  Failed: {},
});

let renders = 0;

export const MermaidPreview = Html.component({
  name: "MermaidPreview",
  props: Schema.Struct({ text: Schema.String }),
  model: Schema.Struct({
    svg: Schema.NullOr(Schema.String),
    failed: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({ svg: null, failed: false }),
  update: {
    Rendered: ($, { svg }) => $.evolve({ svg }),
    Failed: ($) => $.evolve({ failed: true }),
  },
  subscriptions: ($) => [
    Subscription.make("mermaid", $.props.text, (text) =>
      Stream.callback<typeof Message.Type>((queue) =>
        Effect.acquireRelease(
          Effect.sync(() => {
            const state = { live: true };
            import("mermaid")
              .then(({ default: mermaid }) => {
                mermaid.initialize({
                  startOnLoad: false,
                  securityLevel: "strict", // no click handlers, HTML in labels is escaped
                  htmlLabels: false, // plain SVG text, so it shows inside an <img>
                  theme:
                    document.documentElement.dataset.mode === "dark" ? "dark" : "neutral",
                });
                return mermaid.render(\`mermaid-\${++renders}\`, text);
              })
              .then(
                ({ svg }) => state.live && Queue.offerUnsafe(queue, Message.Rendered({ svg })),
                () => state.live && Queue.offerUnsafe(queue, Message.Failed()),
              );
            return state;
          }),
          (state) => Effect.sync(() => void (state.live = false)),
        ),
      ),
    ),
  ],
  view: (h, { svg, failed }) => {
    if (failed) return h.p.class("p-4 text-kumo-subtle").children("This diagram can't be drawn.");
    if (svg === null) return null;
    // An <img>, not innerHTML: nothing in the SVG can run.
    return h.img
      .attrs({
        alt: "",
        src: \`data:image/svg+xml;charset=utf-8,\${encodeURIComponent(svg)}\`,
      })
      .class("mx-auto max-h-[70vh] max-w-full p-4");
  },
});`,
            ),
          ),
        ),
        h.p,
        d.p(
          '**Jupyter notebooks.** Markdown cells use\n` ArtifactsMarkdown`, so links and safety match READMEs. Code\ncells show their source and their text and PNG outputs. HTML and\nJavaScript outputs are skipped; to show them, put them in an iframe with\n` sandbox=""`.',
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// notebook-preview.ts
import type { ArtifactsPreview } from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import {
  ArtifactsMarkdown,
  type ArtifactsPreviewRenderInput,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts-previews";

type Source = string | string[];
interface Cell {
  cell_type: "markdown" | "code" | "raw";
  source: Source;
  outputs?: { text?: Source; data?: Record<string, Source> }[];
}
const join = (value: Source = "") => (Array.isArray(value) ? value.join("") : value);

export const NotebookPreview: ArtifactsPreview["render"] = (h, input) => {
  const { view } = input as ArtifactsPreviewRenderInput;
  const { cells } = JSON.parse(input.text) as { cells: Cell[] };
  return h.div.class("flex flex-col gap-3 p-4").children(
    ...cells.map((cell) =>
      cell.cell_type === "markdown"
        ? ArtifactsMarkdown(h, view, { source: join(cell.source), path: input.path })
        : h.div.class("overflow-hidden rounded-md ring ring-kumo-hairline").children(
            h.pre
              .class("overflow-x-auto bg-kumo-tint p-3 font-mono text-xs")
              .children(join(cell.source)),
            ...(cell.outputs ?? []).map((output) => {
              const png = output.data?.["image/png"];
              if (png)
                return h.img
                  .attrs({ alt: "", src: \`data:image/png;base64,\${join(png).trim()}\` })
                  .class("max-w-full p-3");
              // HTML and JavaScript outputs are skipped on purpose: showing
              // them safely takes a sandboxed iframe.
              const plain = output.text ?? output.data?.["text/plain"];
              return plain
                ? h.pre.class("overflow-x-auto p-3 font-mono text-xs").children(join(plain))
                : null;
            }),
          ),
    ),
  );
};`,
            ),
          ),
        ),
        h.p,
        d.p(
          "**Fonts.** Reads `url`, so set\n` needs: \u201curl\u201d`. The browser checks the font file before it\nuses it, and the face is removed when the preview closes.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// font-preview.ts
import { Effect, Queue, Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
  Loaded: { family: Schema.String },
  Failed: {},
});

export const FontPreview = Html.component({
  name: "FontPreview",
  props: Schema.Struct({ url: Schema.String }),
  model: Schema.Struct({
    family: Schema.NullOr(Schema.String),
    failed: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({ family: null, failed: false }),
  update: {
    Loaded: ($, { family }) => $.evolve({ family }),
    Failed: ($) => $.evolve({ failed: true }),
  },
  subscriptions: ($) => [
    Subscription.make("font", $.props.url, (url) =>
      Stream.callback<typeof Message.Type>((queue) =>
        Effect.acquireRelease(
          Effect.sync(() => {
            const name = \`preview-\${crypto.randomUUID()}\`;
            const face = new FontFace(name, \`url(\${JSON.stringify(url)})\`);
            face.load().then(
              () => {
                document.fonts.add(face);
                Queue.offerUnsafe(queue, Message.Loaded({ family: name }));
              },
              () => Queue.offerUnsafe(queue, Message.Failed()),
            );
            return face;
          }),
          (face) => Effect.sync(() => void document.fonts.delete(face)),
        ),
      ),
    ),
  ],
  view: (h, { family, failed }) => {
    if (failed) return h.p.class("p-4 text-kumo-subtle").children("This font can't be loaded.");
    if (family === null) return null;
    return h.div
      .style({ fontFamily: \`"\${family}"\` })
      .class("flex flex-col gap-3 p-6 text-kumo-default")
      .children(
        h.p.class("text-4xl").children("The quick brown fox jumps over the lazy dog"),
        h.p
          .class("text-xl")
          .children("ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789"),
      );
  },
});`,
            ),
          ),
        ),
        h.p,
        d.p(
          "**Logs with ANSI colours.** No dependencies. Colour codes\nbecome Kumo text colours, so they work in dark mode; other escape codes\nare dropped. The text is never turned into HTML.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `// ansi-preview.ts
import type { ArtifactsPreview } from "@kumo-effect/kumo/blocks/artifacts/artifacts";

// Black, red, green, yellow, blue, magenta, cyan, white, as Kumo colours.
const COLOURS = [
  "text-kumo-default",
  "text-kumo-danger",
  "text-kumo-success",
  "text-kumo-warning",
  "text-kumo-info",
  "text-kumo-brand",
  "text-kumo-info",
  "text-kumo-subtle",
];
const SGR = /\\u001b\\[([\\d;]*)m/g;

export const AnsiLogPreview: ArtifactsPreview["render"] = (h, { text }) => {
  // Drop cursor moves and other escapes; keep colours (SGR, ending in "m").
  const clean = text.replace(/\\u001b\\[[\\d;?]*[A-Za-ln-z]/g, "");
  const parts: { text: string; className: string }[] = [];
  let colour = "";
  let bold = false;
  let last = 0;
  for (const match of clean.matchAll(SGR)) {
    parts.push({
      text: clean.slice(last, match.index),
      className: \`\${colour} \${bold ? "font-bold" : ""}\`,
    });
    for (const code of (match[1] || "0").split(";").map(Number)) {
      if (code === 0) [colour, bold] = ["", false];
      else if (code === 1) bold = true;
      else if (code === 22) bold = false;
      else if (code === 39) colour = "";
      else if (code >= 30 && code <= 37) colour = COLOURS[code - 30] ?? "";
      else if (code >= 90 && code <= 97) colour = COLOURS[code - 90] ?? "";
    }
    last = match.index + match[0].length;
  }
  parts.push({
    text: clean.slice(last),
    className: \`\${colour} \${bold ? "font-bold" : ""}\`,
  });
  // Effect UI sets text, never HTML: a log can't inject markup.
  return h.pre
    .class("overflow-x-auto px-4 py-3 font-mono text-xs leading-5")
    .children(
      ...parts
        .filter((part) => part.text)
        .map((part) => h.span.class(part.className).children(part.text)),
    );
};`,
            ),
          ),
        ),
        h.p,
        d.p(
          "**YAML, TOML and HAR** need no component: YAML and TOML are\nparsed and handed to the built-in JSON tree, and HAR, which is JSON,\nreuses the built-in with its own `id` and extension. Neither\nparser runs code from the file.",
        ),
        h.p,
        d.h3("Custom file icons"),
        h.p,
        d.effectP(
          "Every file icon in the tree, file finder, headers and diffs draws through\n`ArtifactsFileIcon` in `artifacts-file-icon`.\nSet `icon` on a custom preview entry to give matching files a\ncustom icon, or pass `renderFileIcon: (h, path) => \u2026` on `Artifacts`\nfor file types without a preview. `renderFileIcon` takes\nprecedence over a preview\u2019s `icon`; returning `null`,\n`undefined` or `false` falls through to the next layer and then the\nbuilt-in icon.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Icon } from "@kumo-effect/kumo";
import {
  Artifacts,
  type ArtifactsPreview,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import { previews } from "@kumo-effect/kumo/blocks/artifacts/artifacts-previews";
import { GameControllerIcon } from "@kumo-effect/kumo/icons/GameController";
import { MusicNoteIcon } from "@kumo-effect/kumo/icons/MusicNote";
import type { Html } from "effect/ui/html";
import { loaders } from "./artifacts-loaders";

const customPreviews: readonly ArtifactsPreview[] = [
  ...previews,
  {
    id: "arcade",
    match: { extensions: ["arcade"] },
    icon: (h) => Icon(h, GameControllerIcon, {}),
    render: (h, { text }) => h.pre.class("p-4 font-mono text-xs").children(text),
  },
];

export const RepositoriesWithCustomIcons = <M>(h: Html.H<M>) =>
  Artifacts(h, {
    ...loaders,
    previews: customPreviews,
    renderFileIcon: (h, path) =>
      path.endsWith(".beat") ? Icon(h, MusicNoteIcon, {}) : null,
  });`,
            ),
          ),
        ),
        d.h3("Authors and avatars"),
        h.p,
        d.effectP(
          "Commit history and details show each author\u2019s photo or initials in a\nrounded square. Agents have a visible \u201c\u00b7 Agent\u201d label beside their name\nat every width. The browser recognizes `[bot]` in Git names\nand email addresses. Set `agent` to override that detection.\nPass `authors` to `Artifacts` with `getAuthor` for local matches or\n`loadAuthors` for a batched lookup. The results stay with that browser\nuntil it unmounts. For example, look people up from your app.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `const people = new Map([["sam@example.com", { name: "Sam", href: "/team/sam" }]]);
Artifacts(h, {
  ...loaders,
  authors: { getAuthor: ({ email }) => people.get(email.toLowerCase()) },
});`,
            ),
          ),
        ),
        d.h3("Styling"),
        h.p,
        d.effectP(
          "Use `className` on the browser for sizing. For local styling, draw the\nrepository view yourself through `repository` and pass `className` to\nthe parts. Compact controls respond to the width of the block, including\nin a narrow panel on a wide screen.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Manual data wiring (without the SDK)"),
        h.p,
        d.effectP("Effect UI has no bindings for "),
        h.a
          .attrs({ href: "https://github.com/cloudflare/artifacts-sdk" })
          .children(h.code.children("@cloudflare/artifacts")),
        " ",
        d.effectP(
          "\u2014 write the `ArtifactsLoaders` callbacks (and any optional write or token\ncallbacks), usually as calls to your own API, and pass them to `Artifacts`.",
        ),
        h.p,
        d.h3("What the browser needs"),
        d.p(
          "Supply all eight readers together. A folder\u2019s README uses the same `file` loader as every other file.",
        ),
        " ",
        h.table.children(
          h.thead.children(
            h.tr.children(h.th.children("Pass"), h.th.children("To enable")),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children(...inline(h, "`repos`")),
              h.td.children(
                "List, repository switcher and search across all accessible pages",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`repo`")),
              h.td.children(
                "Repository description, default branch and clone URL",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`tree` and `paths`")),
              h.td.children(
                "Expandable sidebar, mobile file picker and repository-wide file search",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`file`")),
              h.td.children("File contents and README previews"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`refs`")),
              h.td.children("Branch and tag selection"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`commits`")),
              h.td.children("Paginated history on the Commits tab"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`commit`")),
              h.td.children(
                ...inline(
                  h,
                  "One commit by hash with every changed file in `files`. Return an empty array when no files changed, or omit `files` when too many files changed to list. Set `truncated` (and `omittedFiles` when known) when limits left some out.",
                ),
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`commitDiff`")),
              h.td.children(
                "Optional. A commit\u2019s changes as diffs instead of a list of paths",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`compare`")),
              h.td.children(
                "Optional. The Compare tab, for the changes between two branches, tags or commits",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`tokens`, `onRevokeToken`")),
              h.td.children("Token list and revocation"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`onCreateRepo`, `onImportRepo`")),
              h.td.children(
                "Create an empty repository or import an HTTPS remote",
              ),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`onForkRepo`, `onDeleteRepo`")),
              h.td.children("Fork or delete the selected repository"),
            ),
            h.tr.children(
              h.td.children(...inline(h, "`onCreateToken`")),
              h.td.children("Clone with a short-lived token"),
            ),
          ),
        ),
        h.p,
        d.p(
          "Provide only the callbacks the viewer can use. The server must authorize\nevery request. Clone requests a read-only token by default. Set\n` allowWriteTokens` to request write access. The block reuses\nan unexpired token only for the same repository, namespace, remote and scope.",
        ),
        h.p,
        d.h3("Loader contract"),
        h.p,
        d.p(
          "Each loader receives the arguments for the current view and an\n` AbortSignal` in its second argument. Return a promise and\nthrow an error to show a retry button. The block cancels obsolete requests\nwhen you navigate. Recreating an inline loader alone does not trigger a\nrequest.",
        ),
        h.p,
        h.p,
        d.p(
          "Return immediate entries and their metadata from `tree`.\nUse `paths` for a complete index at the same revision. Reject\nincomplete indexes. If indexing fails, search can recover by walking up to\n256 folders. People can keep browsing even when that limit is reached.",
        ),
        h.p,
        h.p,
        d.p(
          "Fetch history with `commits`. Look up a commit by hash with\n` commit` so a shared link works before any history loads.\nIf you enable token history, return a page of authorized metadata per call.\nThe browser collects every page before sorting. Revocation requires its own permission.",
        ),
        h.p,
        h.p,
        d.p(
          "Repository requests include `namespace` and `repo`.\nThe empty namespace uses your server\u2019s default. An empty `ref`\nmeans the default branch. When a branch and tag share a name, loaders receive\nqualified Git refs such as `refs/heads/v1` and `refs/tags/v1`.\nPaths start at the repository root without a\nleading slash. The root folder has an empty path.",
        ),
        h.p,
        d.h3("Connecting a paginated endpoint"),
        h.p,
        d.p(
          "Implement `repos` like this when your endpoint returns \n`repositories` and an optional `next` cursor. Forward\nthe signal to cancel work on navigation. Check permissions for the requested\nnamespaces on your server.",
        ),
        h.p,
        d.code(
          effectCode(
            highlight(
              "ts",
              `import type {
  ArtifactsPageArgs,
  ArtifactsRepo,
  ArtifactsReposArgs,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";

async function repos(
  { namespaces, cursor, query: term }: ArtifactsReposArgs & ArtifactsPageArgs,
  { signal }: { signal: AbortSignal },
) {
  const query = new URLSearchParams();
  for (const ns of namespaces) query.append("namespace", ns);
  if (term) query.set("query", term);
  if (cursor) query.set("cursor", cursor);
  const response = await fetch(\`/api/repos?\${query}\`, { signal });
  if (!response.ok) throw new Error(\`Could not load repositories (\${response.status})\`);
  const page: { repositories: ArtifactsRepo[]; next?: string } = await response.json();
  return {
    items: page.repositories,
    hasMore: Boolean(page.next),
    ...(page.next && { cursor: page.next }),
  };
}`,
            ),
          ),
        ),
        h.p,
        d.p(
          "Use `repos` for the list and for search. An empty query lists\nall accessible repositories. Match names and descriptions within the requested scope\nbefore paging. Return a cursor only when more matches exist. Clearing the\nsearch restores the original rows and cursor.",
        ),
        h.p,
        h.p,
        d.p(
          "The list, search and history loaders return a page with\n` items`. Set `hasMore` to show Load more. The\nnext request includes the number of loaded items as `offset`\nand the previous page\u2019s optional `cursor`. Additional history\npages use the first commit\u2019s hash as their ref.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "Artifacts",
          effect: effectProps("Artifacts"),
        }),
      ]),
    ];
  },
});
