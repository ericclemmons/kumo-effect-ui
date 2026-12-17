// Port of kumo-docs-astro/src/components/demos/ArtifactsDemo.tsx.
// The viewport review (ArtifactsViewportFrame, ArtifactsViewportsReview)
// belongs to kumo-docs-astro's /tests pages and isn't ported.
import { Badge, Icon, Select, Text } from "@kumo-effect/kumo";
import {
  Artifacts,
  formatLocation,
  parseLocation,
  type ArtifactsLocation,
  type ArtifactsPreview,
  type ArtifactsProps,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts";
import {
  ArtifactsCloneButton,
  ArtifactsForkButton,
  ArtifactsRepoMenu,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts-actions";
import {
  ArtifactsPathBar,
  ArtifactsRepoContent,
  ArtifactsRepoHeader,
  ArtifactsRepoTabs,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts-repo-browser";
import {
  ARTIFACTS_DEFAULT_LABELS,
  type ArtifactsLabels,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts-labels";
import { ArtifactsLink } from "@kumo-effect/kumo/blocks/artifacts/artifacts-context";
import {
  builtins,
  previews,
  type ArtifactsPreviewRenderInput,
} from "@kumo-effect/kumo/blocks/artifacts/artifacts-previews";
import {
  DEMO_NAMESPACES,
  createDemoApi,
  demoProps,
} from "@kumo-effect/kumo/fixtures/artifacts-mock";
import { CheckSquareIcon } from "@kumo-effect/kumo/icons/CheckSquare";
import { SquareIcon } from "@kumo-effect/kumo/icons/Square";
import { Effect, Schema, Stream, Queue } from "effect";
import { Command, Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { gfmMarkdown } from "./gfmMarkdown.ts";

function starterLoaders() {
  const files = new Map([
    ["README.md", "# First repository\n\nOpen [config.json](config.json)."],
    ["config.json", JSON.stringify({ theme: "light" }, null, 2)],
  ]);
  const commit = {
    hash: "abc123456789",
    message: "Add example configuration",
    author: { name: "Sam", email: "sam@example.com" },
    committedAt: "2026-12-01T12:00:00Z",
  };
  const entries = [...files.keys()].map((name) => ({
    name,
    type: "blob" as const,
  }));
  return {
    repos: async ({ query }) => ({
      items: [{ name: "docs" }].filter((row) =>
        row.name.includes(query.toLowerCase()),
      ),
    }),
    repo: async ({ repo }) => ({ name: repo, default_branch: "main" }),
    refs: async () => ({
      defaultBranch: "main",
      branches: [{ name: "main", hash: commit.hash }],
      tags: [],
    }),
    tree: async ({ path }) => (path ? [] : entries),
    paths: async () => [...files.keys()],
    file: async ({ path }) => {
      const contents = files.get(path);
      if (contents === undefined)
        throw Object.assign(new Error("File unavailable"), {
          code: "NOT_FOUND",
        });
      return { path, file: { contents } };
    },
    commits: async () => ({ items: [commit] }),
    commit: async ({ hash }) => {
      if (hash !== commit.hash)
        throw Object.assign(new Error("Commit unavailable"), {
          code: "NOT_FOUND",
        });
      return {
        commit,
        files: entries.map(({ name }) => ({
          path: name,
          status: "added" as const,
        })),
      };
    },
  } satisfies ArtifactsProps;
}

/** @standalone */
export const ArtifactsStarterDemo = <M>(h: Html.H<M>) =>
  Artifacts(h, { key: "artifacts-starter", ...starterLoaders() });

/** @standalone */
export const ArtifactsRepositoryDemo = <M>(h: Html.H<M>) =>
  Artifacts(h, {
    key: "artifacts-repository",
    ...starterLoaders(),
    defaultLocation: { repo: "docs" },
  });

// The browser's URL fragment, read once mounted and on every `hashchange`.
const WatchHash = Mount.makeStream("ArtifactsDemoWatchHash", {}, () =>
  Stream.callback<ArtifactsLocation | null>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const read = () =>
          Queue.offerUnsafe(queue, parseLocation(window.location.hash));
        read();
        window.addEventListener("hashchange", read);
        return read;
      }),
      (read) =>
        Effect.sync(() => window.removeEventListener("hashchange", read)),
    ),
  ),
);

const HashMessage = UiSchema.TaggedEnum({
  ReadHash: { location: Schema.Any },
  Navigated: { location: Schema.Any, replace: Schema.Boolean },
  Ignored: {},
});

const PushHash = Command.make(
  "kumo-docs/ArtifactsDemoPushHash",
  { args: { hash: Schema.String, replace: Schema.Boolean } },
  ({ hash, replace }) =>
    Effect.sync(() => {
      if (replace) window.history.replaceState(null, "", hash);
      else window.history.pushState(null, "", hash);
      return HashMessage.Ignored();
    }),
);

interface HashRepo {
  readonly namespace: string;
  readonly name: string;
}

// `onForkRepo` is a Promise callback, so it can't send a message; the fork
// waits here until the block opens it through `onLocationChange`.
let pendingForks: Array<{ readonly repo: HashRepo; readonly note: string }> =
  [];

const HashDemo = Html.component({
  name: "ArtifactsHashDemo",
  model: Schema.Struct({
    location: Schema.Any,
    message: Schema.String,
    repos: Schema.Array(
      Schema.Struct({ namespace: Schema.String, name: Schema.String }),
    ),
  }),
  message: HashMessage,
}).make({
  init: () => ({
    location: null,
    message: "",
    repos: [
      { namespace: "alpha", name: "guides" },
      { namespace: "beta", name: "docs" },
    ],
  }),
  update: {
    ReadHash: ($, { location }) => $.evolve({ location }),
    Navigated: ($, { location, replace }) => {
      const forks = pendingForks;
      pendingForks = [];
      return $.evolve({
        location,
        message: forks.at(-1)?.note ?? $.model.message,
        repos: [...$.model.repos, ...forks.map(({ repo }) => repo)],
      }).run(PushHash.make({ hash: `#${formatLocation(location)}`, replace }));
    },
    Ignored: ($) => $.set($.model),
  },
  view: (h, { location, message, repos }) =>
    h.span
      .attr("data-kumo-fragment", "")
      .style({ display: "contents" })
      .onMount(
        WatchHash().pipe(
          Mount.map((location) => HashMessage.ReadHash({ location })),
        ),
      )
      .children(
        h.output.children(message),
        Artifacts(h, {
          ...starterLoaders(),
          namespace: ["alpha", "beta"],
          repos: async ({ query }) => ({
            items: repos.filter(({ name }) =>
              name.toLowerCase().includes(query.toLowerCase()),
            ),
          }),
          repo: async ({ namespace, repo }) => ({ name: repo, namespace }),
          onForkRepo: async (name, source) => {
            pendingForks.push({
              repo: { name, namespace: source.namespace ?? "" },
              note: `Forked ${source.repo} into ${name}`,
            });
            return { name };
          },
          location: location as ArtifactsLocation | null,
          getHref: (next) => `#${formatLocation(next)}`,
          onLocationChange: (next, { replace }) =>
            HashMessage.Navigated({ location: next, replace }),
        }),
      ),
});

/** @standalone */
export const ArtifactsHashDemo = <M>(h: Html.H<M>) => HashDemo(h, {});

const LocationMessage = UiSchema.TaggedEnum({
  ChangedLocation: { location: Schema.Any },
});

/** A demo that keeps the block's location in its own model. */
const controlled = (
  name: string,
  initial: ArtifactsLocation | null,
  render: <M>(
    h: Html.H<M>,
    location: ArtifactsLocation | null,
    onLocationChange: (next: ArtifactsLocation | null) => M,
  ) => ReturnType<typeof Artifacts<M>>,
) =>
  Html.component({
    name,
    model: Schema.Struct({ location: Schema.Any }),
    message: LocationMessage,
  }).make({
    init: () => ({ location: initial }),
    update: {
      ChangedLocation: ($, { location }) => $.evolve({ location }),
    },
    view: (h, { location }) =>
      render(h, location as ArtifactsLocation | null, (next) =>
        LocationMessage.ChangedLocation({ location: next }),
      ),
  });

const heroApi = createDemoApi({
  namespace: DEMO_NAMESPACES[0],
  mode: "normal",
});

const HeroDemo = controlled(
  "ArtifactsHeroDemo",
  { namespace: DEMO_NAMESPACES[0], repo: "agent-checkout-app" },
  (h, location, onLocationChange) =>
    Artifacts(h, {
      ...demoProps(heroApi),
      namespace: DEMO_NAMESPACES,
      location,
      onLocationChange,
      className: "min-h-[560px]",
    }),
);

/**
 * The whole block on made-up data, across two namespaces listed together.
 */
export const ArtifactsHeroDemo = <M>(h: Html.H<M>) => HeroDemo(h, {});

const StateDemo = controlled(
  "ArtifactsStateDemo",
  null,
  (h, location, onLocationChange) =>
    Artifacts(h, {
      ...starterLoaders(),
      namespace: "acme-sites",
      location,
      onLocationChange,
      className: "min-h-[520px]",
    }),
);

/** (a) Plain `useState`. The block knows nothing about URLs. */
export const ArtifactsStateDemo = <M>(h: Html.H<M>) => StateDemo(h, {});

const RouterMessage = UiSchema.TaggedEnum({
  Navigated: { url: Schema.String },
});

// A stand-in for a router: it owns the URL, and the block reads `location`
// from it. Without Kumo's `LinkProvider` in Effect UI, the block's own links
// navigate through `onLocationChange`.
const RouterLinkDemo = Html.component({
  name: "ArtifactsRouterLinkDemo",
  model: Schema.Struct({ url: Schema.String }),
  message: RouterMessage,
}).make({
  init: () => ({ url: "/repos" }),
  update: {
    Navigated: ($, { url }) => $.evolve({ url }),
  },
  view: (h, { url }) =>
    h.div.class("flex w-full flex-col gap-3").children(
      Text(h, {
        variant: "secondary",
        size: "sm",
        children: [
          "Router URL: ",
          h.code.class("text-kumo-default").children(url),
        ],
      }),
      Artifacts(h, {
        ...starterLoaders(),
        namespace: "acme-sites",
        location: parseLocation(url.split("?")[1] ?? ""),
        getHref: (next) => `/repos?${formatLocation(next)}`,
        onLocationChange: (next) =>
          RouterMessage.Navigated({ url: `/repos?${formatLocation(next)}` }),
        className: "min-h-[520px]",
      }),
    ),
});

/**
 * (c) Your router's Link through Kumo's `LinkProvider`. The router owns the
 * URL; the block reads `location` from it and renders its rows with your Link.
 */
export const ArtifactsRouterLinkDemo = <M>(h: Html.H<M>) =>
  RouterLinkDemo(h, {});

type LoadState = "ready" | "loading" | "error" | "empty";

// One loader per choice, as React's `useMemo([state])`: Retry recovers
// because the loader remembers it already failed once.
const reposFor = (state: LoadState): NonNullable<ArtifactsProps["repos"]> => {
  let fail = state === "error";
  return async ({ query }, { signal }) => {
    if (state === "loading")
      return new Promise<never>((_, reject) =>
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        }),
      );
    if (fail) {
      fail = false;
      throw new Error("503 Service Unavailable");
    }
    if (state === "empty") return { items: [] };
    return {
      items: [
        {
          name: "marketing-site",
          description: "The public marketing site",
          last_push_at: new Date(Date.now() - 7_200_000).toISOString(),
        },
        {
          name: "blog",
          description: "Posts, one Markdown file each",
          last_push_at: new Date(Date.now() - 86_400_000).toISOString(),
        },
      ].filter(({ name, description }) =>
        [name, description].some((value) =>
          value.toLowerCase().includes(query.toLowerCase()),
        ),
      ),
    };
  };
};

const loadStateRepos = new Map<string, NonNullable<ArtifactsProps["repos"]>>();

const LoadStatesMessage = UiSchema.TaggedEnum({
  ChangedState: { state: Schema.String },
});

const LoadStatesDemo = Html.component({
  name: "ArtifactsLoadStatesDemo",
  model: Schema.Struct({ state: Schema.String, generation: Schema.Number }),
  message: LoadStatesMessage,
}).make({
  init: () => ({ state: "ready", generation: 0 }),
  update: {
    ChangedState: ($, { state }) =>
      $.evolve({ state, generation: $.model.generation + 1 }),
  },
  view: (h, { state, generation }) => {
    const key = `${generation}:${state}`;
    if (!loadStateRepos.has(key))
      loadStateRepos.set(key, reposFor(state as LoadState));
    return h.div.class("flex w-full flex-col gap-3").children(
      Select(h, {
        key: "artifacts-load-state",
        label: "Repository list",
        size: "sm",
        className: "w-48",
        value: state,
        onValueChange: (value: string | null) =>
          LoadStatesMessage.ChangedState({ state: value ?? "ready" }),
        items: {
          ready: "Loaded",
          loading: "Loading",
          error: "Failed",
          empty: "Empty",
        },
      }),
      Artifacts(h, {
        key: `artifacts-load-${key}`,
        ...starterLoaders(),
        repos: loadStateRepos.get(key)!,
        onCreateRepo: async (input) => input,
        className: "min-h-[280px]",
      }),
    );
  },
});

/** Simulate server responses. Retry recovers from a single failed request. */
export const ArtifactsLoadStatesDemo = <M>(h: Html.H<M>) =>
  LoadStatesDemo(h, {});

/**
 * Overrides one built-in (Markdown through react-markdown), turns on HTML
 * (opt-in), and adds one type the block doesn't know (`.todo`). The other
 * built-ins stay.
 */
const DEMO_PREVIEWS: readonly ArtifactsPreview[] = [
  ...previews.filter(({ id }) => id !== "markdown"),
  {
    ...builtins.markdown,
    render: (h, input) => {
      const { view } = input as ArtifactsPreviewRenderInput;
      return h.article
        .class("prose prose-sm kumo-prose max-w-none px-6 py-5")
        .children(
          ...gfmMarkdown(h, input.text, {
            li: (className, children) =>
              h.li
                .attrs({ class: className })
                .children(
                  ...(className?.includes("task-list-item")
                    ? [h.label.children(...children)]
                    : children),
                ),
            a: (href, children) => {
              const to = input.linkTo(href);
              if (to && view)
                return ArtifactsLink(h, view, {
                  to,
                  children: children as never,
                });
              if (/^https?:/.test(href))
                return h.a
                  .attrs({
                    href,
                    target: "_blank",
                    rel: "noopener noreferrer",
                  })
                  .children(...children);
              return h.span.children(...children);
            },
            // Leave images out, like the default renderer: no requests to other hosts.
            img: (alt) => h.span.children(alt),
          }),
        );
    },
  },
  builtins.html,
  {
    id: "todo",
    match: { extensions: ["todo"] },
    label: "Checklist",
    // A type the block doesn't know: `[x] done` / `[ ] open` lines as a checklist.
    render: (h, { text }) =>
      h.ul.class("flex flex-col gap-2 px-4 py-3 text-sm").children(
        ...text
          .split("\n")
          .map((line) => line.match(/^\s*\[( |x)\]\s+(.*)$/i))
          .filter((match) => match !== null)
          .map(([, mark, label]) => {
            const done = mark!.toLowerCase() === "x";
            return h.li.class("flex items-center gap-2").children(
              Icon(h, done ? CheckSquareIcon : SquareIcon, {
                weight: done ? "fill" : "regular",
                className: done
                  ? "size-4 text-kumo-success"
                  : "size-4 text-kumo-subtle",
              }).attr("aria-label", done ? "Done" : "Open"),
              h.span
                .class(done ? "text-kumo-subtle line-through" : "")
                .children(label ?? ""),
            );
          }),
      ),
  },
];

const agentsApi = createDemoApi({ namespace: "acme-agents" });

const RenderersDemo = controlled(
  "ArtifactsRenderersDemo",
  { repo: "agent-checkout-app", file: "data/orders.csv" },
  (h, location, onLocationChange) =>
    Artifacts(h, {
      ...demoProps(agentsApi),
      previews: DEMO_PREVIEWS,
      location,
      onLocationChange,
      className: "min-h-[560px]",
    }),
);

export const ArtifactsRenderersDemo = <M>(h: Html.H<M>) => RenderersDemo(h, {});

const FRENCH: Partial<ArtifactsLabels> = {
  files: "Fichiers",
  deleteConfirmLabel: "Saisissez le nom complet pour confirmer",
  commits: "Commits",
  tokens: "Jetons",
  clone: "Cloner",
  fork: "Dupliquer",
  findFile: "Trouver un fichier",
  fileActions: "Actions du fichier",
  repositoryActions: "Actions du dépôt",
  view: "Affichage",
  preview: "Aperçu",
  showPreview: "Afficher l’aperçu",
  showCode: "Afficher le code",
  lines: (count) => `${count} ligne${count > 1 ? "s" : ""}`,
  copyPath: "Copier le chemin",
  download: "Télécharger",
  backToRepositories: "Retour aux dépôts",
  loadMore: "Charger plus",
  browseFiles: "Parcourir les fichiers",
  browseFilesAt: (hash) => `Parcourir les fichiers à ${hash}`,
  allCommits: "Retour",
  agent: "agent",
  noCommits: "Aucun commit",
  filesChanged: (count) =>
    `${count.toLocaleString("fr-FR")} fichier${count > 1 ? "s" : ""} modifié${count > 1 ? "s" : ""}`,
  fileStatus: {
    added: "Ajouté",
    modified: "Modifié",
    deleted: "Supprimé",
    renamed: "Renommé",
  },
  timeAgo: (ms) => {
    const minutes = Math.round((Date.now() - ms) / 60_000);
    if (minutes < 60) return `il y a ${minutes} min`;
    const hours = Math.round(minutes / 60);
    return hours < 48
      ? `il y a ${hours} h`
      : `il y a ${Math.round(hours / 24)} j`;
  },
  committed: (ago) => `commit ${ago}`,
};

const composedApi = createDemoApi({ namespace: "acme-agents" });

const ComposedDemo = controlled(
  "ArtifactsComposedDemo",
  { repo: "agent-checkout-app", tab: "commits" },
  (h, location, onLocationChange) =>
    Artifacts(h, {
      ...demoProps(composedApi),
      labels: { ...ARTIFACTS_DEFAULT_LABELS, ...FRENCH },
      location,
      onLocationChange,
      className: "min-h-[520px]",
      repository: (h, view) =>
        h.div.class("grid gap-4 md:grid-cols-[1fr_16rem]").children(
          h.div
            .class(
              "flex min-w-0 flex-col overflow-hidden rounded-lg border border-kumo-hairline bg-kumo-base",
            )
            .children(
              ArtifactsRepoHeader(h, view, {
                actions: [
                  ArtifactsRepoMenu(h, view, {
                    className: "@min-[640px]/artifacts:hidden",
                  }),
                  ArtifactsCloneButton(h, view, {
                    variant: "primary",
                    size: "sm",
                    className: "@max-[640px]/artifacts:hidden",
                  }),
                ],
              }),
              ArtifactsRepoTabs(h, view),
              ArtifactsPathBar(h, view),
              ArtifactsRepoContent(h, view),
            ),
          h.aside
            .class(
              "flex flex-col gap-2 rounded-lg border border-kumo-hairline bg-kumo-elevated p-4",
            )
            .children(
              Text(h, { bold: true, children: "À propos" }),
              Text(h, {
                variant: "secondary",
                size: "sm",
                children: "Une barre latérale à vous, dans le même contexte.",
              }),
              h.div.class("flex flex-wrap gap-2").children(
                Badge(h, {
                  variant: "secondary",
                  children:
                    location && "tab" in location
                      ? (location.tab ?? "files")
                      : "files",
                }),
              ),
              ArtifactsForkButton(h, view, {
                variant: "outline",
                label: "Dupliquer ce dépôt",
              }),
            ),
        ),
    }),
);

/** A repository layout with a French sidebar. The other routes keep their defaults. */
export const ArtifactsComposedDemo = <M>(h: Html.H<M>) => ComposedDemo(h, {});
