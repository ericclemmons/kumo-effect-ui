import { Schema } from "effect";
import { Head, Router, UiSchema, type View } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import appCss from "./styles/app.css?url";
import {
  initialSidebarNavState,
  SidebarNavMessage,
  SidebarNavState,
  sidebarNavSubscription,
  updateSidebarNav,
} from "./components/SidebarNav.ts";
import { DocLayout, MainLayout } from "./layouts/layouts.ts";
import { type DocPage, makeDoc } from "./lib/page.ts";
import { FixturePage } from "./pages/FixturePage.ts";
import { HomePage } from "./pages/HomePage.ts";
import {
  NotFoundPage,
  notFoundDescription,
  notFoundTitle,
} from "./pages/NotFoundPage.ts";
import {
  blockPageBySlug,
  chartPageBySlug,
  componentPageBySlug,
  guidePageBySlug,
} from "./pages/registry.ts";
import { changelogPage } from "./pages/changelog.ts";
import { AppRoute } from "./routes.ts";

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  Sidebar: { message: SidebarNavMessage },
  ChangedShowStickyTitle: { show: Schema.Boolean },
});

// `index` is `/charts`, not `/charts/index`.
const chartPage = (name: string) =>
  name === "index" ? undefined : chartPageBySlug.get(name);

const docPageMeta = (page: DocPage | undefined) =>
  page
    ? { title: `${page.title} - Kumo`, description: page.description }
    : { title: notFoundTitle, description: notFoundDescription };

const pageMeta = (route: typeof AppRoute.Type) =>
  AppRoute.match(route, {
    Home: () => ({
      title: "Kumo",
      description: "Kumo – a modern component library",
    }),
    Block: (route) => docPageMeta(blockPageBySlug.get(route.params.name)),
    Component: (route) =>
      docPageMeta(componentPageBySlug.get(route.params.name)),
    Charts: () => docPageMeta(chartPageBySlug.get("index")),
    Chart: (route) => docPageMeta(chartPage(route.params.name)),
    Guide: (route) => docPageMeta(guidePageBySlug.get(route.params.name)),
    Changelog: () => docPageMeta(changelogPage(1)),
    ChangelogPage: (route) => docPageMeta(changelogPage(route.params.page)),
    Fixture: () => undefined,
    NotFound: () => ({
      title: notFoundTitle,
      description: notFoundDescription,
    }),
  });

// Kumo's view functions take `any` children (`Children<M>` in kumo-effect),
// which widens a view's requirements to `any`. Nothing here requires a service.
const noRequirements = <M>(content: View.Content<M, any>) =>
  content as View.Content<M, never>;

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  // The docs shell's state lives here: SidebarNav and StickyDocHeader render
  // sibling elements, and it persists across navigations like Astro's
  // `transition:persist`.
  model: Schema.Struct({
    route: AppRoute,
    sidebar: SidebarNavState,
    showStickyTitle: Schema.Boolean,
  }),
  message: AppMessage,
}).make({
  init: ($) => ({
    route: $.props.route,
    sidebar: initialSidebarNavState,
    showStickyTitle: false,
  }),
  update: {
    ChangedRoute: ($, { route }) => $.evolve({ route, showStickyTitle: false }),
    Sidebar: ($, { message }) =>
      $.evolve({ sidebar: (sidebar) => updateSidebarNav(sidebar, message) }),
    ChangedShowStickyTitle: ($, { show }) =>
      $.evolve({ showStickyTitle: show }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) =>
      AppMessage.ChangedRoute({ route }),
    ),
    model.route._tag !== "Fixture" &&
      sidebarNavSubscription((message) => AppMessage.Sidebar({ message })),
  ],
  head: ({ model }) => {
    const meta = pageMeta(model.route);
    if (!meta) return [];
    // BaseLayout.astro's head.
    return [
      HtmlHead.lang("en"),
      HtmlHead.htmlClass("bg-kumo-canvas text-kumo-default"),
      HtmlHead.meta({ name: "kumo-version", content: __KUMO_VERSION__ }),
      Head.title(meta.title),
      HtmlHead.meta({ name: "description", content: meta.description }),
      HtmlHead.meta({ name: "color-scheme", content: "light dark" }),
      HtmlHead.link({
        rel: "icon",
        type: "image/svg+xml",
        href: "/favicon.svg",
        media: "(prefers-color-scheme: light)",
      }),
      HtmlHead.link({
        rel: "icon",
        type: "image/svg+xml",
        href: "/favicon-white.svg",
        media: "(prefers-color-scheme: dark)",
      }),
      HtmlHead.link({
        rel: "preconnect",
        href: "https://fonts.googleapis.com",
      }),
      HtmlHead.link({
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossorigin: "",
      }),
      HtmlHead.link({
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=optional",
      }),
      HtmlHead.link({ rel: "stylesheet", href: appCss }),
    ];
  },
  view: (h, { route, sidebar: sidebarState, showStickyTitle }) => {
    const sidebar = {
      currentPath: AppRoute.printPath(route),
      state: sidebarState,
      toMessage: (message: SidebarNavMessage) =>
        AppMessage.Sidebar({ message }),
    };
    const docPage = (page: DocPage | undefined) => {
      if (!page) return MainLayout(h, { sidebar, children: [NotFoundPage(h)] });
      const { doc, headings } = makeDoc(h, { astro: page.astro });
      const content = page.content(doc);
      return MainLayout(h, {
        sidebar,
        children: [
          DocLayout(h, {
            key: page.slug,
            title: page.title,
            description: page.description,
            sourceFile: page.sourceFile,
            baseUIComponent: page.baseUIComponent,
            headings,
            scrapedHeadings: page.astro,
            sidebarOpen: sidebarState.sidebarOpen,
            showStickyTitle,
            onShowStickyTitle: (show) =>
              AppMessage.ChangedShowStickyTitle({ show }),
            children: content,
          }),
        ],
      });
    };
    return noRequirements(
      AppRoute.match(route, {
        Fixture: (route) =>
          FixturePage(h, {
            key: AppRoute.printPath(route),
            props: { id: route.params["*"], theme: route.params.theme },
          }),
        Home: () => MainLayout(h, { sidebar, children: [HomePage(h)] }),
        Block: (route) => docPage(blockPageBySlug.get(route.params.name)),
        Component: (route) =>
          docPage(componentPageBySlug.get(route.params.name)),
        Charts: () => docPage(chartPageBySlug.get("index")),
        Chart: (route) => docPage(chartPage(route.params.name)),
        Guide: (route) => docPage(guidePageBySlug.get(route.params.name)),
        Changelog: () => docPage(changelogPage(1)),
        ChangelogPage: (route) => docPage(changelogPage(route.params.page)),
        NotFound: () => MainLayout(h, { sidebar, children: [NotFoundPage(h)] }),
      }),
    );
  },
});
