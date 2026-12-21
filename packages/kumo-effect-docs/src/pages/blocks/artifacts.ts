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
import { highlight } from "../../lib/highlight.ts";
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
        d.p(
          "This interactive demo uses the docs site\u2019s mock API. In your app, connect\nit with `@cloudflare/artifacts` as shown below. Browse files,\ncommits and branch comparisons, or open `locked-repo` and \n`empty-repo`. Two repositories show the extremes: one with the\nlongest name and description the API takes (256 and 1,024 characters), and \n`x` with the shortest name and none.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        h.p,
        d.p("Pair the Kumo `Artifacts` block with "),
        h.a
          .attrs({ href: "https://github.com/cloudflare/artifacts-sdk" })
          .children(h.code.children("@cloudflare/artifacts")),
        " ",
        d.p(
          "(the Artifacts SDK), which handles data fetching, caching, request\ncancellation, commit diffs and branch comparison out of the box. In a React\napp with [Kumo, Phosphor icons and Tailwind v4](/installation) \nset up, install both from your project root.",
        ),
        h.p,
        d.code(
          highlight(
            "bash",
            `npx @cloudflare/kumo add Artifacts
npm install @cloudflare/artifacts`,
          ),
        ),
        h.p,
        d.p(
          'The CLI copies the block into `src/components/kumo/artifacts/`.\nIf your `kumo.json` sets `blocksDir`, look for\n` artifacts/` there. You can edit those files.\nThe examples assume `src/App.tsx` and the default directory.\nMake sure Tailwind scans the copied files and add `className="isolate"`\nto your app wrapper so popups stack above its content.',
        ),
        h.p,
        h.p,
        d.p("Connecting to a custom backend without the SDK? See "),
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
        d.p(
          "Wrap the block in `ArtifactsProvider` from \n`@cloudflare/artifacts/react` with your API base URL and\nnamespace, then spread `useArtifactsLoaders()` into \n`Artifacts`.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// src/App.tsx
import {
  ArtifactsProvider,
  useArtifactsLoaders,
} from "@cloudflare/artifacts/react";
import { Artifacts } from "./components/kumo/artifacts/artifacts";

function Repositories() {
  const loaders = useArtifactsLoaders();
  return <Artifacts {...loaders} />;
}

export default function App() {
  return (
    <ArtifactsProvider baseUrl="/api/artifacts" namespace="acme">
      <Repositories />
    </ArtifactsProvider>
  );
}`,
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
        d.p(
          "`ArtifactsProvider` is required around \n`useArtifactsLoaders()` and every React hook from \n`@cloudflare/artifacts/react`. Pass `sessionKey` when\nthe signed-in user can change so the SDK clears cached data between\nsessions. `useArtifactsLoaders()` wires up repositories, refs,\nfolders, files, README previews, file search, commit history, commit diffs\nand Compare automatically.",
        ),
        h.p,
        h.p,
        d.p(
          "Repository actions (`onCreateRepo`, `onImportRepo`, \n`onForkRepo`, `onDeleteRepo`), Clone (\n`onCreateToken`) and token management (`tokens`, \n`onRevokeToken`) require separate server permissions. Pass only\nthe callbacks the viewer can use alongside `{...loaders}`.",
        ),
        h.p,
        h.p,
        d.p(
          "For a custom UI, `@cloudflare/artifacts/react` also exports\nsingle-object hooks. See the ",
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
          highlight(
            "tsx",
            `import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import { Artifacts } from "./components/kumo/artifacts/artifacts";

export function DocsRepository() {
  const loaders = useArtifactsLoaders();
  return <Artifacts {...loaders} defaultLocation={{ repo: "docs" }} />;
}`,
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
          highlight(
            "tsx",
            `import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import { Artifacts } from "./components/kumo/artifacts/artifacts";

export function AutoRefreshingRepositories() {
  const loaders = useArtifactsLoaders();
  return <Artifacts {...loaders} refreshInterval={30_000} />;
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Diffs and compare"),
        h.p,
        d.p(
          "`useArtifactsLoaders()` from \n`@cloudflare/artifacts/react` supplies both \n`commitDiff` and `compare`, so commit diffs and the\nCompare tab work out of the box. Commits show changes as diffs, defaulting\nto Split layout (with Unified available), Collapse all and, on wide\nscreens, a file tree of the changed files to jump to. The Compare tab\n(placed between Files and Commits) lets people pick a base and a branch,\ntag or commit to inspect changes since they diverged (\n`base\u2026head`) along with the commits only on the compare side.\nOpen Compare or Commits in \n[the interactive demo above](#try-the-full-browser) to try both.",
        ),
        h.p,
        h.p,
        d.p(
          "To draw diff lines with another library, pass a component as \n`renderDiff`. The block keeps the file headers and passes the\npatch, both texts when known, and the layout.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import {
  Artifacts,
  type ArtifactsRenderDiffInput,
} from "./components/kumo/artifacts/artifacts";

function PlainDiff({ patch }: ArtifactsRenderDiffInput) {
  return <pre className="overflow-x-auto p-3 font-mono text-xs">{patch}</pre>;
}

export function Repositories() {
  const loaders = useArtifactsLoaders();
  return <Artifacts {...loaders} renderDiff={PlainDiff} />;
}`,
          ),
        ),
        h.p,
        d.p(
          "`ArtifactsDiffList` and `ArtifactsDiff` in\n` artifacts-diff.tsx` show diffs anywhere inside the block,\nsuch as in your own layout. `.diff` and `.patch`\nfiles preview with the same viewer.",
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
        d.p(
          'The `location` value selects the current view. Use\n` null` for the list, `{ view: "create" }` for\ncreation or `{ repo, tab?, ref?, path?, file?, commit?, base?, head?, compareMode? }`\nfor a repository. Leave it out\nand the block keeps it. Pass `location` and\n` onLocationChange` to keep it in `useState`, a store,\nor the URL. `formatLocation` and `parseLocation` turn\nit into a query string (`repo=site&file=README.md`) and back.',
        ),
        h.p,
        h.p,
        d.p(
          "Pass `getHref` and every row, tab and breadcrumb becomes a real\nlink (open in a new tab works). Links render with Kumo\u2019s\n` LinkProvider` component, so your router\u2019s Link does the\nnavigation. Nothing reads `window` on import, so it renders on\nthe server.",
        ),
        h.p,
        d.h3("React state"),
        preview(h, {
          section: "artifacts-state",
          children: ArtifactsStateDemo(h),
        }),
        d.code(
          highlight(
            "tsx",
            `import { useState } from "react";
import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import {
  Artifacts,
  type ArtifactsLocation,
} from "./components/kumo/artifacts/artifacts";

export function ControlledRepositories() {
  const loaders = useArtifactsLoaders();
  const [location, setLocation] = useState<ArtifactsLocation | null>(null);

  return (
    <Artifacts
      {...loaders}
      location={location}
      onLocationChange={setLocation}
    />
  );
}`,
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
          highlight(
            "tsx",
            `import { useEffect, useState } from "react";
import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import {
  Artifacts,
  formatLocation,
  parseLocation,
  type ArtifactsLocation,
} from "./components/kumo/artifacts/artifacts";

export function HashRoutedRepositories() {
  const loaders = useArtifactsLoaders();
  const [location, setLocation] = useState<ArtifactsLocation | null>(null);

  useEffect(() => {
    const read = () => setLocation(parseLocation(window.location.hash));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  return (
    <Artifacts
      {...loaders}
      location={location}
      getHref={(next) => \`#\${formatLocation(next)}\`}
      onLocationChange={(next, { replace }) => {
        const hash = \`#\${formatLocation(next)}\`;
        if (replace) window.history.replaceState(null, "", hash);
        else window.history.pushState(null, "", hash);
        setLocation(next);
      }}
    />
  );
}`,
          ),
        ),
        d.h3("Your router\u2019s Link"),
        preview(h, {
          section: "artifacts-router-link",
          children: ArtifactsRouterLinkDemo(h),
        }),
        d.h3("Next.js (App Router)"),
        d.code(
          highlight(
            "tsx",
            `"use client";
import { forwardRef } from "react";
import NextLink from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import { LinkProvider, type LinkComponentProps } from "@cloudflare/kumo";
import {
  Artifacts,
  formatLocation,
  parseLocation,
  type ArtifactsLocation,
} from "@/components/kumo/artifacts/artifacts";

// Kumo's links may have no href; Next's Link needs one.
const AppLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(
  ({ href, ...rest }, ref) => <NextLink ref={ref} href={href ?? ""} {...rest} />,
);
AppLink.displayName = "AppLink";

export function RepoBrowser() {
  const loaders = useArtifactsLoaders();
  const router = useRouter();
  const pathname = usePathname();
  const location = parseLocation(useSearchParams().toString());
  const href = (next: ArtifactsLocation | null) => {
    const query = formatLocation(next);
    return query ? \`\${pathname}?\${query}\` : pathname;
  };

  return (
    <LinkProvider component={AppLink}>
      <Artifacts
        {...loaders}
        location={location}
        getHref={href}
        onLocationChange={(next, { replace }) =>
          replace ? router.replace(href(next)) : router.push(href(next))
        }
      />
    </LinkProvider>
  );
}`,
          ),
        ),
        h.p,
        d.p(
          "Render `RepoBrowser` inside `ArtifactsProvider`. \n`useSearchParams` needs a `<Suspense>` around\nthe component in a page that is otherwise static.",
        ),
        h.p,
        d.h3("React Router"),
        d.code(
          highlight(
            "tsx",
            `import { forwardRef } from "react";
import { Link, useSearchParams } from "react-router";
import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import { LinkProvider, type LinkComponentProps } from "@cloudflare/kumo";
import {
  Artifacts,
  formatLocation,
  parseLocation,
} from "./components/kumo/artifacts/artifacts";

// Kumo passes \`href\`; React Router's Link takes \`to\`.
const AppLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(
  ({ href, ...rest }, ref) => <Link ref={ref} to={href ?? ""} {...rest} />,
);
AppLink.displayName = "AppLink";

export function RepoBrowser() {
  const loaders = useArtifactsLoaders();
  const [params, setParams] = useSearchParams();
  return (
    <LinkProvider component={AppLink}>
      <Artifacts
        {...loaders}
        location={parseLocation(params.toString())}
        getHref={(next) => \`?\${formatLocation(next)}\`}
        onLocationChange={(next, { replace }) =>
          setParams(new URLSearchParams(formatLocation(next)), { replace })
        }
      />
    </LinkProvider>
  );
}`,
          ),
        ),
        d.h3("Vite SPA, no router"),
        h.p,
        d.p(
          "Keep the location in React state or the URL fragment. With a store\nsuch as Zustand or Redux, pass the store\u2019s value as `location`\nand its setter as `onLocationChange`.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Editing the installed block"),
        h.p,
        d.p(
          "Your app owns the files copied by the CLI. Start in\n` artifacts.tsx` for the three routes. To change the repository\nview, edit the JSX in `artifacts-repo-browser.tsx`. The\nrepository list and create form keep their own routes, so Back still works.",
        ),
        h.p,
        " ",
        h.table.children(
          h.thead.children(
            h.tr.children(h.th.children("To change"), h.th.children("Edit")),
          ),
          h.tbody.children(
            h.tr.children(
              h.td.children("Header, tabs and path bar"),
              h.td.children(...inline(h, "`artifacts-repo-browser.tsx`")),
            ),
            h.tr.children(
              h.td.children("Creation, import and the repository list"),
              h.td.children(...inline(h, "`artifacts-repo-list.tsx`")),
            ),
            h.tr.children(
              h.td.children("Clone, fork and delete controls"),
              h.td.children(...inline(h, "`artifacts-actions.tsx`")),
            ),
            h.tr.children(
              h.td.children("Clone command formatting"),
              h.td.children(
                ...inline(h, "`defaultCloneCommands` in `artifacts-utils.ts`"),
              ),
            ),
            h.tr.children(
              h.td.children("Copy and translations"),
              h.td.children(...inline(h, "`artifacts-labels.tsx`")),
            ),
            h.tr.children(
              h.td.children("Author lookup, avatars and agent labels"),
              h.td.children(
                ...inline(
                  h,
                  "`artifacts-authors.tsx` and `artifacts-commits.tsx`",
                ),
              ),
            ),
            h.tr.children(
              h.td.children("File previews and syntax highlighting"),
              h.td.children(
                ...inline(
                  h,
                  "`artifacts-previews.tsx` and `artifacts-code.tsx`",
                ),
              ),
            ),
            h.tr.children(
              h.td.children("File icons"),
              h.td.children(...inline(h, "`artifacts-file-icon.tsx`")),
            ),
            h.tr.children(
              h.td.children("Diffs and the Compare tab"),
              h.td.children(
                ...inline(
                  h,
                  "`artifacts-diff.tsx` and `artifacts-compare.tsx`",
                ),
              ),
            ),
          ),
        ),
        d.h3("Your own layout"),
        h.p,
        d.p(
          "This example adds a sidebar to the repository view and changes the copy\nto French. Use the back arrow or the list link to see the default list.\nTo change one button, edit its Kumo props where the header renders it.",
        ),
        h.p,
        preview(h, {
          section: "artifacts-composed",
          children: ArtifactsComposedDemo(h),
        }),
        d.h3("Scope the browser in code"),
        h.p,
        d.p(
          "`ArtifactsProvider` sets the default `namespace` for \n`useArtifactsLoaders()`. You can also pass \n`namespace` on `Artifacts` as a string or a list of\npermitted namespaces. When combining results, return the namespace on each\nrow. The browser keeps it in routes, requests and action targets without\nadding labels or a picker. Use descriptions to distinguish repositories that\nshare a name. Create and import use the namespace on the route, then the\nfirst configured value, then the server default. If a route falls outside\nthe configured scope, the browser stops loading that view. Pass \n`sessionKey` to `ArtifactsProvider` (or change the\nReact `key`) when switching accounts or backends to reset local\nstate.",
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
        d.p(
          "Edit the `previews` array in `artifacts-previews.tsx`.\nRemove an entry to disable it, or add a renderer. A filename match wins\nover an extension. Longer extensions win, and a later entry wins a tie.\nEvery text file can open as code with `plain: true` in its location.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// Add this entry to the previews array in artifacts-previews.tsx.
{
  id: "todo",
  match: { extensions: ["todo"] },
  label: "Checklist",
  render: ({ text }) => (
    <ul>
      {text.split("\\n").map((line, index) => <li key={index}>{line}</li>)}
    </ul>
  ),
}`,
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
        d.p(
          "Code uses `@cloudflare/kumo/code` to highlight supported file\nextensions in light and dark mode. Shiki loads the grammar when you open\nthe source. Unknown formats and expanded files over 5,000 lines use plain\ntext with line numbers. To replace this renderer, provide your own\n` CodeView.Provider` from `artifacts-code.tsx`.",
        ),
        h.p,
        h.p,
        d.p(
          "This demo also uses React Markdown for Markdown and a custom checklist\nfor `.todo` files.",
        ),
        h.p,
        preview(h, {
          section: "artifacts-renderers",
          children: ArtifactsRenderersDemo(h),
        }),
        d.h3("More preview recipes"),
        h.p,
        d.p(
          "Add any of these entries to your local list. Install the parser or renderer\nonly for the formats you use. The preview boundary handles failed imports\nand parse errors, and offers a way back to code.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { lazy } from "react";
import { parse as parseYaml } from "yaml";
import { parse as parseToml } from "smol-toml";
import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import {
  Artifacts,
  type ArtifactsPreviewInput,
  type ArtifactsPreview,
} from "./components/kumo/artifacts/artifacts";
import { builtins, FilePreviews, previews } from "./components/kumo/artifacts/artifacts-previews";
import { NotebookPreview } from "./notebook-preview";
import { FontPreview } from "./font-preview";
import { AnsiLogPreview } from "./ansi-preview";

const MermaidPreview = lazy(() => import("./mermaid-preview"));

// YAML and TOML: parse, then draw with the built-in JSON tree.
const asTree = (parse: (text: string) => unknown) => (input: ArtifactsPreviewInput) =>
  builtins.json.render({
    ...input,
    text: JSON.stringify(parse(input.text)),
  });

const recipes: readonly ArtifactsPreview[] = [
  ...previews,
  { id: "mermaid",
    match: { extensions: ["mmd", "mermaid"] },
    label: "Diagram",
    render: (input) => <MermaidPreview {...input} />,
  },
  { id: "yaml", match: { extensions: ["yaml", "yml"] }, render: asTree(parseYaml) },
  { id: "toml", match: { extensions: ["toml"] }, render: asTree(parseToml) },
  { id: "notebook",
    match: { extensions: ["ipynb"] },
    label: "Notebook",
    maxBytes: 5_000_000,
    render: (input) => <NotebookPreview {...input} />,
  },
  { id: "font",
    match: { extensions: ["woff2", "woff", "ttf", "otf"] },
    needs: "url",
    render: (input) => <FontPreview {...input} />,
  },
  { id: "log",
    match: { extensions: ["log"] },
    label: "Colours",
    render: (input) => <AnsiLogPreview {...input} />,
  },
  { ...builtins.json, id: "har", match: { extensions: ["har"] } },
];

export function Demo() {
  const loaders = useArtifactsLoaders();
  return (
    <FilePreviews.Provider value={recipes}>
      <Artifacts {...loaders} />
    </FilePreviews.Provider>
  );
}`,
          ),
        ),
        h.p,
        d.p(
          "**Mermaid.** Loaded with `React.lazy`, so the\nlibrary downloads only when a diagram opens. `securityLevel:\n\u201cstrict\u201d` escapes HTML in labels and drops click handlers, and the\nSVG is shown as an `<img>`, where nothing in it can run.\nThe theme follows Kumo\u2019s dark mode. For `mermaid` code\nblocks inside Markdown, override `markdown` with your own renderer (as the\ndemo above does with `react-markdown`) and render those code\nblocks with the same component.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// mermaid-preview.tsx
import { useEffect, useId, useState } from "react";
import mermaid from "mermaid";
import type { ArtifactsPreviewInput } from "./components/kumo/artifacts/artifacts";

export default function MermaidPreview({ text }: ArtifactsPreviewInput) {
  const id = \`mermaid-\${useId().replace(/\\W/g, "")}\`;
  const [svg, setSvg] = useState<string>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let live = true;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict", // no click handlers, HTML in labels is escaped
      htmlLabels: false, // plain SVG text, so it shows inside an <img>
      theme: document.documentElement.dataset.mode === "dark" ? "dark" : "neutral",
    });
    mermaid.render(id, text).then(
      (result) => live && setSvg(result.svg),
      (reason: unknown) => live && setError(reason),
    );
    return () => {
      live = false;
    };
  }, [id, text]);
  if (error) throw error; // the block shows "can't be previewed" and Show code
  if (!svg) return null;
  // An <img>, not innerHTML: nothing in the SVG can run.
  return (
    <img
      alt=""
      src={\`data:image/svg+xml;charset=utf-8,\${encodeURIComponent(svg)}\`}
      className="mx-auto max-h-[70vh] max-w-full p-4"
    />
  );
}`,
          ),
        ),
        h.p,
        d.p(
          '**Jupyter notebooks.** Markdown cells use\n` ArtifactsMarkdown`, so links and safety match READMEs. Code\ncells show their source and their text and PNG outputs. HTML and\nJavaScript outputs are skipped; to show them, put them in an iframe with\n` sandbox=""`.',
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// notebook-preview.tsx
import type { ArtifactsPreviewInput } from "./components/kumo/artifacts/artifacts";
import { ArtifactsMarkdown } from "./components/kumo/artifacts/artifacts-previews";

type Source = string | string[];
interface Cell {
  cell_type: "markdown" | "code" | "raw";
  source: Source;
  outputs?: { text?: Source; data?: Record<string, Source> }[];
}
const join = (value: Source = "") => (Array.isArray(value) ? value.join("") : value);

export function NotebookPreview({ text, path }: ArtifactsPreviewInput) {
  const { cells } = JSON.parse(text) as { cells: Cell[] };
  return (
    <div className="flex flex-col gap-3 p-4">
      {cells.map((cell, i) =>
        cell.cell_type === "markdown" ? (
          <ArtifactsMarkdown key={i} source={join(cell.source)} path={path} />
        ) : (
          <div key={i} className="overflow-hidden rounded-md ring ring-kumo-hairline">
            <pre className="overflow-x-auto bg-kumo-tint p-3 font-mono text-xs">
              {join(cell.source)}
            </pre>
            {cell.outputs?.map((output, j) => {
              const png = output.data?.["image/png"];
              if (png)
                return (
                  <img
                    key={j}
                    alt=""
                    src={\`data:image/png;base64,\${join(png).trim()}\`}
                    className="max-w-full p-3"
                  />
                );
              // HTML and JavaScript outputs are skipped on purpose: showing
              // them safely takes a sandboxed iframe.
              const plain = output.text ?? output.data?.["text/plain"];
              return plain ? (
                <pre key={j} className="overflow-x-auto p-3 font-mono text-xs">
                  {join(plain)}
                </pre>
              ) : null;
            })}
          </div>
        ),
      )}
    </div>
  );
}`,
          ),
        ),
        h.p,
        d.p(
          "**Fonts.** Reads `url`, so set\n` needs: \u201curl\u201d`. The browser checks the font file before it\nuses it, and the face is removed when the preview closes.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// font-preview.tsx
import { useEffect, useState } from "react";
import type { ArtifactsPreviewInput } from "./components/kumo/artifacts/artifacts";

export function FontPreview({ url }: ArtifactsPreviewInput) {
  const [family, setFamily] = useState<string>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    if (!url) return undefined;
    const name = \`preview-\${crypto.randomUUID()}\`;
    const face = new FontFace(name, \`url(\${JSON.stringify(url)})\`);
    face.load().then(() => {
      document.fonts.add(face);
      setFamily(name);
    }, setError);
    return () => void document.fonts.delete(face);
  }, [url]);
  if (error) throw error;
  if (!family) return null;
  return (
    <div
      style={{ fontFamily: \`"\${family}"\` }}
      className="flex flex-col gap-3 p-6 text-kumo-default"
    >
      <p className="text-4xl">The quick brown fox jumps over the lazy dog</p>
      <p className="text-xl">
        ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789
      </p>
    </div>
  );
}`,
          ),
        ),
        h.p,
        d.p(
          "**Logs with ANSI colours.** No dependencies. Colour codes\nbecome Kumo text colours, so they work in dark mode; other escape codes\nare dropped. The text is never turned into HTML.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `// ansi-preview.tsx
import type { ArtifactsPreviewInput } from "./components/kumo/artifacts/artifacts";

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

export function AnsiLogPreview({ text }: ArtifactsPreviewInput) {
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
  // React escapes the text: a log can't inject HTML.
  return (
    <pre className="overflow-x-auto px-4 py-3 font-mono text-xs leading-5">
      {parts.map(
        (part, i) =>
          part.text && (
            <span key={i} className={part.className}>
              {part.text}
            </span>
          ),
      )}
    </pre>
  );
}`,
          ),
        ),
        h.p,
        d.p(
          "**YAML, TOML and HAR** need no component: YAML and TOML are\nparsed and handed to the built-in JSON tree, and HAR, which is JSON,\nreuses the built-in with its own `id` and extension. Neither\nparser runs code from the file.",
        ),
        h.p,
        d.h3("Custom file icons"),
        h.p,
        d.p(
          "Every file icon in the tree, file finder, headers and diffs renders through\n` ArtifactsFileIcon` in `artifacts-file-icon.tsx`.\nSet `icon` on a custom preview entry to give matching files a\ncustom icon, or pass `renderFileIcon` on `Artifacts`\n for file types without a preview. `renderFileIcon` takes\nprecedence over a preview\u2019s `icon`; returning `null`\n or `undefined` falls through to the next layer and then the\nbuilt-in icon.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `import { GameControllerIcon, MusicNoteIcon } from "@phosphor-icons/react";
import { useArtifactsLoaders } from "@cloudflare/artifacts/react";
import {
  Artifacts,
  type ArtifactsPreview,
} from "./components/kumo/artifacts/artifacts";
import {
  FilePreviews,
  previews,
} from "./components/kumo/artifacts/artifacts-previews";

const customPreviews: readonly ArtifactsPreview[] = [
  ...previews,
  {
    id: "arcade",
    match: { extensions: ["arcade"] },
    icon: <GameControllerIcon />,
    render: ({ text }) => (
      <pre className="p-4 font-mono text-xs">{text}</pre>
    ),
  },
];

export function RepositoriesWithCustomIcons() {
  const loaders = useArtifactsLoaders();
  return (
    <FilePreviews.Provider value={customPreviews}>
      <Artifacts
        {...loaders}
        renderFileIcon={(path) =>
          path.endsWith(".beat") ? <MusicNoteIcon /> : null
        }
      />
    </FilePreviews.Provider>
  );
}`,
          ),
        ),
        d.h3("Authors and avatars"),
        h.p,
        d.p(
          "Commit history and details show each author\u2019s photo or initials in a\nrounded square. Agents have a visible \u201c\u00b7 Agent\u201d label beside their name\nat every width. The browser recognizes `[bot]` in Git names\nand email addresses. Set `agent` to override that detection.\nIn `artifacts-authors.tsx`, supply\n` getAuthor` for local matches or `loadAuthors` for\na batched lookup. The results stay with that browser until it unmounts.\nFor example, set the default directory to a lookup from your app.",
        ),
        h.p,
        d.code(
          highlight(
            "tsx",
            `const people = new Map([["sam@example.com", { name: "Sam", href: "/team/sam" }]]);
export const AuthorDirectory = createContext<Directory>({
  getAuthor: ({ email }) => people.get(email.toLowerCase()),
});`,
          ),
        ),
        d.h3("Styling"),
        h.p,
        d.p(
          "Use `className` on the browser for sizing. Edit the Kumo\nclasses in each file for local styling. Compact controls respond to the\nwidth of the block, including in a narrow panel on a wide screen.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Manual data wiring (without the SDK)"),
        h.p,
        d.p("If you cannot use "),
        h.a
          .attrs({ href: "https://github.com/cloudflare/artifacts-sdk" })
          .children(h.code.children("@cloudflare/artifacts")),
        " ",
        d.p(
          "\u2014 for example, when backing the browser with your own API \u2014 pass the \n`ArtifactsLoaders` callbacks (and any optional write or token\ncallbacks) directly to `Artifacts`.",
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
          highlight(
            "tsx",
            `import type { ArtifactsPageArgs, ArtifactsRepo, ArtifactsReposArgs } from "./components/kumo/artifacts/artifacts";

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
