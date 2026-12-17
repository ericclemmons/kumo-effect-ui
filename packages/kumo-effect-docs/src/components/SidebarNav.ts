import { Button, cn, Icon } from "@kumo-effect/kumo";
import { CaretDownIcon } from "@kumo-effect/kumo/icons/CaretDown";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons/MagnifyingGlass";
import { XIcon } from "@kumo-effect/kumo/icons/X";
import { Effect, Schema } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
import { KumoMenuIcon } from "./KumoMenuIcon.ts";
import { SearchDialog } from "./SearchDialog.ts";
import { ThemeToggle } from "./ThemeToggle.ts";

interface NavItem {
  readonly label: string;
  readonly href: string;
}

const normalizePathname = (pathname: string) => {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "");
};

const isActivePath = (activePath: string, href: string) => {
  const normalized = normalizePathname(href);
  return activePath === normalized || activePath.startsWith(normalized + "/");
};

const staticPages: ReadonlyArray<NavItem> = [
  { label: "Home", href: "/" },
  { label: "Installation", href: "/installation" },
  { label: "Components vs Blocks", href: "/components-vs-blocks" },
  { label: "Contributing", href: "/contributing" },
  { label: "Colors", href: "/colors" },
  { label: "Accessibility", href: "/accessibility" },
  { label: "Figma Resources", href: "/figma" },
  { label: "CLI", href: "/cli" },
  { label: "Design skill", href: "/skill" },
  { label: "Registry", href: "/registry" },
  { label: "Streaming UI", href: "/streaming" },
  { label: "Changelog", href: "/changelog" },
];

const componentItems: ReadonlyArray<NavItem> = [
  { label: "Autocomplete", href: "/components/autocomplete" },
  { label: "Badge", href: "/components/badge" },
  { label: "Banner", href: "/components/banner" },
  { label: "Breadcrumbs", href: "/components/breadcrumbs" },
  { label: "Button", href: "/components/button" },
  { label: "Button Group", href: "/components/button-group" },
  { label: "Checkbox", href: "/components/checkbox" },
  { label: "Clipboard Text", href: "/components/clipboard-text" },
  { label: "Cloudflare Logo", href: "/components/cloudflare-logo" },
  { label: "CodeHighlighted", href: "/components/code-highlighted" },
  { label: "Collapsible", href: "/components/collapsible" },
  { label: "Combobox", href: "/components/combobox" },
  { label: "Command Palette", href: "/components/command-palette" },
  { label: "Date Picker", href: "/components/date-picker" },
  { label: "Dialog", href: "/components/dialog" },
  { label: "Dropdown", href: "/components/dropdown" },
  { label: "Empty", href: "/components/empty" },
  { label: "Field", href: "/components/field" },
  { label: "Flow", href: "/components/flow" },
  { label: "Grid", href: "/components/grid" },
  { label: "Inline Copy Text", href: "/components/inline-copy-text" },
  { label: "Input", href: "/components/input" },
  { label: "InputArea", href: "/components/input-area" },
  { label: "InputGroup", href: "/components/input-group" },
  { label: "Label", href: "/components/label" },
  { label: "Layer Card", href: "/components/layer-card" },
  { label: "Layer Dialog", href: "/components/layer-dialog" },
  { label: "Link", href: "/components/link" },
  { label: "Loader", href: "/components/loader" },
  { label: "Meter", href: "/components/meter" },
  { label: "Pagination", href: "/components/pagination" },
  { label: "Popover", href: "/components/popover" },
  { label: "Radio", href: "/components/radio" },
  { label: "Select", href: "/components/select" },
  { label: "Sensitive Input", href: "/components/sensitive-input" },
  { label: "Sidebar", href: "/components/sidebar" },
  { label: "Skeleton Line", href: "/components/skeleton-line" },
  { label: "Slider", href: "/components/slider" },
  { label: "Switch", href: "/components/switch" },
  { label: "Table", href: "/components/table" },
  { label: "Table of Contents", href: "/components/table-of-contents" },
  { label: "Tag Input", href: "/components/tag-input" },
  { label: "Tabs", href: "/components/tabs" },
  { label: "Text", href: "/components/text" },
  { label: "Toolbar", href: "/components/toolbar" },
  { label: "Toast", href: "/components/toast" },
  { label: "Tooltip", href: "/components/tooltip" },
];

const chartItems: ReadonlyArray<NavItem> = [
  { label: "Charts", href: "/charts" },
  { label: "Colors", href: "/charts/colors" },
  { label: "Timeseries", href: "/charts/timeseries" },
  { label: "Maps", href: "/charts/maps" },
  { label: "Sankey", href: "/charts/sankey" },
  { label: "Custom Chart", href: "/charts/custom" },
];

const blockItems: ReadonlyArray<NavItem> = [
  { label: "Page Header", href: "/blocks/page-header" },
  { label: "Resource List", href: "/blocks/resource-list" },
  { label: "Delete Resource", href: "/blocks/delete-resource" },
  { label: "Artifacts", href: "/blocks/artifacts" },
];

const LI_STYLE =
  "block rounded-lg text-kumo-subtle hover:text-kumo-default hover:bg-kumo-tint p-2 my-[.05rem] cursor-pointer transition-colors no-underline relative z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kumo-brand";
const LI_ACTIVE_STYLE = "font-medium text-kumo-default bg-kumo-tint";

const SECTION_BUTTON =
  "flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-2 text-sm font-medium text-kumo-default transition-colors hover:bg-kumo-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset";

const SCROLL_KEY = "kumo-sidebar-scroll";

/** Restores the saved scroll position (MainLayout's inline script) and saves it on scroll. */
const PersistSidebarScroll = Mount.make(
  "PersistSidebarScroll",
  {},
  (node: HTMLElement) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        try {
          const pos = Number.parseInt(
            sessionStorage.getItem(SCROLL_KEY) ?? "",
            10,
          );
          if (Number.isFinite(pos)) node.scrollTop = pos;
        } catch {
          // no-op
        }
        const onScroll = () =>
          sessionStorage.setItem(SCROLL_KEY, node.scrollTop.toString());
        node.addEventListener("scroll", onScroll);
        return onScroll;
      }),
      (onScroll) =>
        Effect.sync(() => node.removeEventListener("scroll", onScroll)),
    ).pipe(Effect.andThen(Effect.never)),
);

const Section = Schema.Literals(["components", "charts", "blocks"]);

export const SidebarNavState = Schema.Struct({
  sidebarOpen: Schema.Boolean,
  mobileMenuOpen: Schema.Boolean,
  componentsOpen: Schema.Boolean,
  chartsOpen: Schema.Boolean,
  blocksOpen: Schema.Boolean,
  searchOpen: Schema.Boolean,
});
export type SidebarNavState = typeof SidebarNavState.Type;

export const initialSidebarNavState: SidebarNavState = {
  sidebarOpen: true,
  mobileMenuOpen: false,
  componentsOpen: true,
  chartsOpen: true,
  blocksOpen: true,
  searchOpen: false,
};

export const SidebarNavMessage = UiSchema.TaggedEnum({
  ClickedSidebarToggle: {},
  ClickedMobileMenuToggle: {},
  ClickedSection: { section: Section },
  ClickedSearch: {},
  PressedSearchShortcut: {},
  ChangedSearchOpen: { open: Schema.Boolean },
});
export type SidebarNavMessage = typeof SidebarNavMessage.Type;

export const updateSidebarNav = (
  state: SidebarNavState,
  message: SidebarNavMessage,
): SidebarNavState =>
  SidebarNavMessage.match(message, {
    ClickedSidebarToggle: () => ({ ...state, sidebarOpen: !state.sidebarOpen }),
    ClickedMobileMenuToggle: () => ({
      ...state,
      mobileMenuOpen: !state.mobileMenuOpen,
    }),
    ClickedSection: ({ section }) =>
      section === "components"
        ? { ...state, componentsOpen: !state.componentsOpen }
        : section === "charts"
          ? { ...state, chartsOpen: !state.chartsOpen }
          : { ...state, blocksOpen: !state.blocksOpen },
    ClickedSearch: () => ({ ...state, searchOpen: true }),
    PressedSearchShortcut: () => ({ ...state, searchOpen: true }),
    ChangedSearchOpen: ({ open }) => ({ ...state, searchOpen: open }),
  });

/** Cmd/Ctrl+K opens search. */
export const sidebarNavSubscription = <M>(
  toMessage: (message: SidebarNavMessage) => M,
) =>
  HtmlSubscription.shortcuts(
    [
      {
        key: "k",
        mod: true,
        whileTyping: true,
        message: toMessage(SidebarNavMessage.PressedSearchShortcut()),
      },
    ],
    { preventDefault: true },
  );

export interface SidebarNavProps<M> {
  readonly currentPath: string;
  readonly state: SidebarNavState;
  /** Wraps this view's messages in the owner's. */
  readonly toMessage: (message: SidebarNavMessage) => M;
}

/**
 * Port of `SidebarNav.tsx`: the mobile bar and drawer, the desktop rail and
 * the sliding panel, as sibling elements. A component's view has one root,
 * so the state lives in App (`updateSidebarNav`), which also keeps it across
 * navigations like Astro's `transition:persist`.
 */
export const SidebarNav = <M>(
  h: Html.H<M>,
  { currentPath, state: model, toMessage }: SidebarNavProps<M>,
) => {
  const livePath = currentPath;
  const activePath = normalizePathname(livePath);
  const link = (item: NavItem, active: boolean, nested: boolean) =>
    h.li.key(item.href).children(
      h.a
        .attr("href", item.href)
        .on("mousedown", () => undefined, { preventDefault: "always" })
        .class(cn(LI_STYLE, nested && "pl-4", active && LI_ACTIVE_STYLE))
        .children(item.label),
    );
  const section = (
    name: typeof Section.Type,
    label: string,
    open: boolean,
    maxHeight: string,
    items: ReadonlyArray<NavItem>,
    isActive: (item: NavItem) => boolean,
  ) => [
    h.button
      .attr("type", "button")
      .class(SECTION_BUTTON)
      .on(
        "click",
        toMessage(SidebarNavMessage.ClickedSection({ section: name })),
      )
      .children(
        h.span(label),
        Icon(h, CaretDownIcon, {
          size: 12,
          className: cn(
            "text-kumo-subtle transition-transform duration-200",
            !open && "-rotate-90",
          ),
        }),
      ),
    h.ul
      .class(
        cn(
          "mt-1 flex flex-col gap-px overflow-x-visible overflow-y-hidden transition-all duration-300 ease-in-out",
          open ? `${maxHeight} opacity-100` : "max-h-0 opacity-0",
        ),
      )
      .children(...items.map((item) => link(item, isActive(item), true))),
  ];

  const navContent = () => [
    h.button
      .on("click", toMessage(SidebarNavMessage.ClickedSearch()))
      .class(
        "mb-3 flex w-full items-center gap-2 rounded-lg bg-kumo-control px-3 py-2 text-sm text-kumo-subtle ring-1 ring-kumo-line transition-all hover:ring-kumo-hairline focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset",
      )
      .children(
        Icon(h, MagnifyingGlassIcon, { size: 16, className: "shrink-0" }),
        h.span("Search..."),
      ),
    h.ul
      .class("flex flex-col gap-px")
      .children(
        ...staticPages.map((item) =>
          link(item, isActivePath(activePath, item.href), false),
        ),
      ),
    h.div.class("my-4 border-b border-kumo-hairline"),
    h.div
      .class("mb-4")
      .children(
        ...section(
          "components",
          "Components",
          model.componentsOpen,
          "max-h-[2000px]",
          componentItems,
          (item) => activePath === normalizePathname(item.href),
        ),
      ),
    h.div
      .class("mb-4")
      .children(
        ...section(
          "charts",
          "Charts",
          model.chartsOpen,
          "max-h-[500px]",
          chartItems,
          (item) => livePath === item.href,
        ),
      ),
    h.div.children(
      ...section(
        "blocks",
        "Blocks",
        model.blocksOpen,
        "max-h-[500px]",
        blockItems,
        (item) => activePath === normalizePathname(item.href),
      ),
    ),
  ];

  return [
    h.div
      .class(
        "fixed inset-x-0 top-0 z-50 flex h-12 items-center justify-between border-b border-kumo-hairline bg-kumo-canvas px-3 md:px-6 lg:hidden",
      )
      .children(
        Button(h, {
          variant: "ghost",
          shape: "square",
          "aria-label": "Open menu",
          onClick: toMessage(SidebarNavMessage.ClickedMobileMenuToggle()),
          children: KumoMenuIcon(h, { key: "mobile" }),
        }),
        h.h1.class("text-base font-medium").children("Kumo"),
        ThemeToggle(h, { key: "mobile" }),
      ),
    h.aside
      .class(
        cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-kumo-hairline bg-kumo-canvas lg:hidden",
          "transition-transform duration-300 will-change-transform",
          model.mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
        ),
      )
      .children(
        h.div
          .class(
            "flex h-12 flex-none items-center justify-between border-b border-kumo-hairline px-3",
          )
          .children(
            h.h1.class("text-base font-medium").children("Kumo"),
            Button(h, {
              variant: "ghost",
              shape: "square",
              "aria-label": "Close menu",
              onClick: toMessage(SidebarNavMessage.ClickedMobileMenuToggle()),
              children: Icon(h, XIcon, { size: 20 }),
            }),
          ),
        h.div
          .attr("data-sidebar-scroll", "mobile")
          .class(
            "min-h-0 grow overflow-y-auto overscroll-contain px-3 py-4 text-sm text-kumo-subtle",
          )
          .style({ scrollBehavior: "auto" })
          .onMount(PersistSidebarScroll())
          .children(...navContent()),
      ),
    h.div
      .class(
        cn(
          "fixed inset-y-0 left-0 z-50 hidden w-12 bg-kumo-canvas lg:block",
          "border-r border-kumo-hairline",
        ),
      )
      .children(
        h.div.class("relative h-12 border-b border-kumo-hairline").children(
          h.div.class("absolute inset-0 grid place-items-center").children(
            Button(h, {
              variant: "ghost",
              shape: "square",
              "aria-label": "Toggle sidebar",
              "aria-pressed": model.sidebarOpen,
              onClick: toMessage(SidebarNavMessage.ClickedSidebarToggle()),
              children: KumoMenuIcon(h, { key: "desktop" }),
            }),
          ),
        ),
      ),
    h.div
      .class(
        "pointer-events-none fixed top-0 left-12 z-50 hidden h-12 items-center px-3 font-medium select-none lg:flex",
      )
      .children(h.h1.class("text-base").children("Kumo")),
    h.aside
      .attr("data-sidebar-open", String(model.sidebarOpen))
      .class(
        cn(
          "fixed inset-y-0 left-12 z-40 hidden w-64 flex-col bg-kumo-canvas lg:flex",
          "transition-transform duration-300 ease-out will-change-transform",
          model.sidebarOpen
            ? "translate-x-0 border-r border-kumo-hairline"
            : "-translate-x-full",
        ),
      )
      .children(
        h.div.class("h-12 flex-none border-b border-kumo-hairline"),
        h.div
          .attr("data-sidebar-scroll", "desktop")
          .class(
            "min-h-0 grow overflow-y-auto overscroll-contain px-3 py-4 text-sm text-kumo-subtle",
          )
          .onMount(PersistSidebarScroll())
          .children(...navContent()),
      ),
    SearchDialog(h, {
      open: model.searchOpen,
      onOpenChange: (open) =>
        toMessage(SidebarNavMessage.ChangedSearchOpen({ open })),
    }),
  ];
};
