// Port of kumo-docs-astro/src/components/demos/KumoPressDemo.tsx: a WordPress
// style posts dashboard themed through Kumo's token overrides.
import {
  Badge,
  Button,
  DropdownMenu,
  type DropdownMenuTriggerProps,
  Icon,
  type IconData,
  Input,
  LayerCard,
  Pagination,
  Select,
  Table,
  Tooltip,
} from "@kumo-effect/kumo";
import {
  ArticleIcon,
  ChatCircleIcon,
  DotsThreeIcon,
  EyeIcon,
  GearIcon,
  HouseIcon,
  ImagesIcon,
  MinusIcon,
  MoonIcon,
  NewspaperIcon,
  PaletteIcon,
  PencilSimpleIcon,
  PlugsConnectedIcon,
  PlusIcon,
  SunIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
  WrenchIcon,
} from "@kumo-effect/kumo/icons";
import { cn } from "cn";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { untitled } from "../lib/untitled.ts";

const wpThemeStyles = `
[data-theme="wordpress"] {
  /* WP Admin primary brand — the classic blue */
  --color-kumo-brand: #2271b1;
  --color-kumo-brand-hover: #135e96;
  --text-color-kumo-brand: #2271b1;

  /* WP surfaces */
  --color-kumo-base: #ffffff;
  --color-kumo-elevated: #f0f0f1;
  --color-kumo-recessed: #dcdcde;
  --color-kumo-overlay: #ffffff;
  --color-kumo-control: #ffffff;
  --color-kumo-tint: #f0f0f1;
  --color-kumo-fill: #dcdcde;
  --color-kumo-fill-hover: #c3c4c7;
  --color-kumo-contrast: #1d2327;
  --color-kumo-interact: #c3c4c7;

  /* WP borders — very subtle gray */
  --color-kumo-hairline: #c3c4c7;
  --color-kumo-hairline: #2271b1;

  /* WP text hierarchy */
  --text-color-kumo-default: #1d2327;
  --text-color-kumo-strong: #50575e;
  --text-color-kumo-subtle: #787c82;
  --text-color-kumo-inactive: #a7aaad;
  --text-color-kumo-link: #2271b1;

  /* WP semantic colors */
  --color-kumo-info: #72aee6;
  --color-kumo-info-tint: #e7f4fe;
  --color-kumo-success: #00a32a;
  --color-kumo-success-tint: #edfaef;
  --color-kumo-warning: #dba617;
  --color-kumo-warning-tint: #fcf9e8;
  --color-kumo-danger: #d63638;
  --color-kumo-danger-tint: #fcf0f1;
  --text-color-kumo-success: #00a32a;
  --text-color-kumo-danger: #d63638;
  --text-color-kumo-warning: #dba617;
}
`;

interface Post {
  id: string;
  title: string;
  author: string;
  categories: string[];
  tags: string[];
  comments: number;
  date: string;
  status: "published" | "draft" | "pending" | "trash";
}

const samplePosts: Post[] = [
  {
    id: "1",
    title: "Hello World!",
    author: "admin",
    categories: ["Uncategorized"],
    tags: [],
    comments: 1,
    date: "2026-03-10",
    status: "published",
  },
  {
    id: "2",
    title: "Getting Started with KumoPress",
    author: "admin",
    categories: ["Tutorials", "Getting Started"],
    tags: ["kumo", "introduction"],
    comments: 12,
    date: "2026-03-09",
    status: "published",
  },
  {
    id: "3",
    title: "Customizing Your Theme",
    author: "editor",
    categories: ["Design"],
    tags: ["themes", "css", "customization"],
    comments: 5,
    date: "2026-03-08",
    status: "published",
  },
  {
    id: "4",
    title: "Draft: Upcoming Features in KumoPress 2.0",
    author: "admin",
    categories: ["News"],
    tags: ["release", "features"],
    comments: 0,
    date: "2026-03-07",
    status: "draft",
  },
  {
    id: "5",
    title: "Building Blocks with Kumo Components",
    author: "contributor",
    categories: ["Development", "Tutorials"],
    tags: ["components", "react", "blocks"],
    comments: 8,
    date: "2026-03-06",
    status: "published",
  },
  {
    id: "6",
    title: "Performance Optimization Guide",
    author: "admin",
    categories: ["Development"],
    tags: ["performance", "optimization"],
    comments: 3,
    date: "2026-03-05",
    status: "pending",
  },
  {
    id: "7",
    title: "Community Spotlight: March 2026",
    author: "editor",
    categories: ["Community"],
    tags: ["community", "spotlight"],
    comments: 15,
    date: "2026-03-04",
    status: "published",
  },
  {
    id: "8",
    title: "Accessibility Best Practices",
    author: "contributor",
    categories: ["Development", "Accessibility"],
    tags: ["a11y", "aria", "wcag"],
    comments: 7,
    date: "2026-03-03",
    status: "published",
  },
  {
    id: "9",
    title: "Old Migration Notes",
    author: "admin",
    categories: ["Internal"],
    tags: ["migration"],
    comments: 0,
    date: "2026-02-15",
    status: "trash",
  },
  {
    id: "10",
    title: "API Reference Documentation",
    author: "admin",
    categories: ["Documentation"],
    tags: ["api", "reference"],
    comments: 2,
    date: "2026-03-02",
    status: "draft",
  },
];

const sidebarNav: ReadonlyArray<{
  icon: IconData;
  label: string;
  active: boolean;
}> = [
  { icon: HouseIcon, label: "Dashboard", active: false },
  { icon: ArticleIcon, label: "Posts", active: true },
  { icon: ImagesIcon, label: "Media", active: false },
  { icon: NewspaperIcon, label: "Pages", active: false },
  { icon: ChatCircleIcon, label: "Comments", active: false },
  { icon: PaletteIcon, label: "Appearance", active: false },
  { icon: PlugsConnectedIcon, label: "Plugins", active: false },
  { icon: UsersIcon, label: "Users", active: false },
  { icon: WrenchIcon, label: "Tools", active: false },
  { icon: GearIcon, label: "Settings", active: false },
];

const statusTabs = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Drafts" },
  { key: "pending", label: "Pending" },
  { key: "trash", label: "Trash" },
];

const statusBadgeVariant = (status: Post["status"]) => {
  switch (status) {
    case "published":
      return "success";
    case "draft":
      return "secondary";
    case "pending":
      return "outline";
    case "trash":
      return "destructive";
  }
};

const statusLabel = (status: Post["status"]) =>
  status.charAt(0).toUpperCase() + status.slice(1);

const statusCounts: Record<string, number> = { all: samplePosts.length };
for (const post of samplePosts)
  statusCounts[post.status] = (statusCounts[post.status] || 0) + 1;

const allCategories = Array.from(
  new Set(samplePosts.flatMap((post) => post.categories)),
).sort();

const Msg = UiSchema.TaggedEnum({
  ToggledRow: { id: Schema.String },
  ToggledAll: {},
  ChangedStatusFilter: { status: Schema.String },
  ChangedCategoryFilter: { category: Schema.String },
  ChangedBulkAction: { action: Schema.NullOr(Schema.String) },
  ChangedPage: { page: Schema.Number },
  ChangedPerPage: { perPage: Schema.Number },
  ToggledSidebar: {},
  ToggledDarkMode: {},
});
type Msg = typeof Msg.Type;

const Model = Schema.Struct({
  selected: Schema.Array(Schema.String),
  statusFilter: Schema.String,
  categoryFilter: Schema.String,
  bulkAction: Schema.NullOr(Schema.String),
  page: Schema.Number,
  perPage: Schema.Number,
  sidebarCollapsed: Schema.Boolean,
  darkMode: Schema.Boolean,
});
type Model = typeof Model.Type;

const filterPosts = (model: Model) =>
  samplePosts.filter(
    (post) =>
      (model.statusFilter === "all" || post.status === model.statusFilter) &&
      (model.categoryFilter === "all" ||
        post.categories.includes(model.categoryFilter)),
  );

const WPSidebar = (h: Html.H<Msg>, collapsed: boolean) =>
  h.div
    .class(
      cn(
        "flex h-full flex-col bg-[#1d2327] text-white transition-all duration-300",
        collapsed ? "w-[48px]" : "w-[200px]",
      ),
    )
    .children(
      h.div
        .class("flex h-[48px] items-center gap-2 border-b border-white/10 px-3")
        .children(
          !collapsed &&
            h.span
              .class("text-sm font-semibold tracking-wide text-white/90")
              .children("KumoPress"),
          collapsed &&
            h.span
              .class("mx-auto text-sm font-bold text-white/90")
              .children("K"),
        ),
      h.nav.class("flex flex-1 flex-col gap-px py-2").children(
        ...sidebarNav.map((item) =>
          h.button
            .attr("type", "button")
            .class(
              cn(
                "flex items-center gap-3 px-3 py-2 text-sm transition-colors",
                "hover:bg-white/10",
                item.active
                  ? "bg-[#2271b1] text-white"
                  : "text-white/70 hover:text-white",
              ),
            )
            .children(
              Icon(h, item.icon, {
                size: 18,
                weight: item.active ? "fill" : "regular",
              }),
              !collapsed && h.span.children(item.label),
            ),
        ),
      ),
      h.div
        .class("border-t border-white/10 p-2")
        .children(
          h.div
            .class("flex items-center justify-center text-xs text-white/40")
            .children(!collapsed && "Collapse menu"),
        ),
    );

const WPTopBar = (h: Html.H<Msg>, darkMode: boolean) =>
  h.div
    .class(
      "flex h-[48px] items-center justify-between border-b border-kumo-hairline bg-kumo-elevated px-4",
    )
    .children(
      h.div.class("flex items-center gap-4").children(
        h.h1.class("text-lg font-semibold text-kumo-default").children("Posts"),
        Button(h, {
          variant: "primary",
          size: "sm",
          children: [
            Icon(h, PlusIcon, { size: 14, weight: "bold" }),
            "Add New Post",
          ],
        }),
      ),
      h.div.class("flex items-center gap-2").children(
        Input(h, {
          "aria-label": "Search posts",
          placeholder: "Search posts...",
          size: "sm",
          className: "w-[200px]",
        }),
        Tooltip(h, {
          content: darkMode ? "Light mode" : "Dark mode",
          render: untitled(
            Button(h, {
              variant: "ghost",
              size: "sm",
              shape: "square",
              "aria-label": darkMode ? "Light mode" : "Dark mode",
              onClick: Msg.ToggledDarkMode(),
              children: Icon(h, darkMode ? SunIcon : MoonIcon, { size: 16 }),
            }),
          ),
        }),
        Tooltip(h, {
          content: "View site",
          render: untitled(
            Button(h, {
              variant: "ghost",
              size: "sm",
              shape: "square",
              "aria-label": "View site",
              children: Icon(h, EyeIcon, { size: 16 }),
            }),
          ),
        }),
        Button(h, {
          variant: "ghost",
          size: "sm",
          shape: "circle",
          "aria-label": "User profile",
          children: Icon(h, UserIcon, { size: 16 }),
        }),
      ),
    );

const linkClass = "cursor-pointer text-xs text-kumo-link hover:underline";

const postRow = (h: Html.H<Msg>, post: Post, selected: ReadonlySet<string>) =>
  Table.Row(h, {
    variant: selected.has(post.id) ? "selected" : "default",
    children: [
      Table.CheckCell(h, {
        key: post.id,
        checked: selected.has(post.id),
        onValueChange: () => Msg.ToggledRow({ id: post.id }),
        "aria-label": `Select "${post.title}"`,
      }),
      Table.Cell(h, {
        children: h.div.class("flex flex-col gap-0.5").children(
          h.span
            .class("cursor-pointer font-medium text-kumo-link hover:underline")
            .children(post.title),
          post.status !== "published" &&
            Badge(h, {
              variant: statusBadgeVariant(post.status),
              children: statusLabel(post.status),
            }),
        ),
      }),
      Table.Cell(h, {
        children: h.span
          .class("cursor-pointer text-kumo-link hover:underline")
          .children(post.author),
      }),
      Table.Cell(h, {
        children: h.div
          .class("flex flex-wrap gap-1")
          .children(
            ...post.categories.map((cat) =>
              h.span.class(linkClass).children(cat),
            ),
          ),
      }),
      Table.Cell(h, {
        children: h.div.class("flex flex-wrap gap-1").children(
          ...(post.tags.length > 0
            ? post.tags.map((tag) => h.span.class(linkClass).children(tag))
            : [
                Icon(h, MinusIcon, {
                  size: 14,
                  className: "text-kumo-inactive",
                }),
              ]),
        ),
      }),
      Table.Cell(h, {
        children: h.span
          .class(
            cn(
              "tabular-nums",
              post.comments > 0 ? "text-kumo-link" : "text-kumo-subtle",
            ),
          )
          .children(String(post.comments)),
      }),
      Table.Cell(h, {
        children: h.div
          .class("flex flex-col text-xs")
          .children(
            h.span
              .class("text-kumo-default")
              .children(
                post.status === "published" ? "Published" : "Last Modified",
              ),
            h.span.class("text-kumo-subtle").children(post.date),
          ),
      }),
      Table.Cell(h, {
        children: DropdownMenu.Root(h, {
          key: `kumopress-${post.id}`,
          children: (menu) => [
            DropdownMenu.Trigger(h, menu, {
              render: Button(h, {
                variant: "ghost",
                size: "sm",
                shape: "square",
                "aria-label": "Post actions",
                children: Icon(h, DotsThreeIcon, { weight: "bold", size: 16 }),
              }) as DropdownMenuTriggerProps<Msg>["render"],
            }),
            DropdownMenu.Content(h, menu, {
              children: [
                DropdownMenu.Item(h, menu, {
                  icon: PencilSimpleIcon,
                  children: "Edit",
                }),
                DropdownMenu.Item(h, menu, { icon: EyeIcon, children: "View" }),
                DropdownMenu.Separator(h, menu),
                DropdownMenu.Item(h, menu, {
                  icon: TrashIcon,
                  variant: "danger",
                  children: "Trash",
                }),
              ],
            }),
          ],
        }),
      }),
    ],
  });

const statCard = (h: Html.H<Msg>, label: string, value: number) =>
  LayerCard(h, {
    children: LayerCard.Primary(h, {
      className: "p-4",
      children: [
        h.div
          .class("text-xs font-medium tracking-wide text-kumo-subtle uppercase")
          .children(label),
        h.div
          .class("mt-1 text-2xl font-bold text-kumo-default")
          .children(String(value)),
      ],
    }),
  });

const view = (h: Html.H<Msg>, model: Model) => {
  const filteredPosts = filterPosts(model);
  const selected = new Set(model.selected);
  return [
    h.style.children(wpThemeStyles),
    h.div
      .attrs({
        "data-theme": "wordpress",
        "data-mode": model.darkMode ? "dark" : undefined,
      } as Record<string, string | undefined>)
      .class(
        "flex h-[720px] overflow-hidden rounded-xl border border-kumo-hairline bg-kumo-elevated font-sans shadow-lg",
      )
      .children(
        h.div
          .class("flex-none cursor-pointer")
          .on("click", Msg.ToggledSidebar())
          .children(WPSidebar(h, model.sidebarCollapsed)),
        h.div.class("flex flex-1 flex-col overflow-hidden").children(
          WPTopBar(h, model.darkMode),
          h.div.class("flex-1 overflow-y-auto bg-kumo-elevated p-6").children(
            h.div.class("mb-4 flex items-center gap-1 text-sm").children(
              ...statusTabs.map((tab, idx, arr) =>
                h.span.class("flex items-center").children(
                  h.button
                    .attr("type", "button")
                    .on("click", Msg.ChangedStatusFilter({ status: tab.key }))
                    .class(
                      cn(
                        "transition-colors hover:text-kumo-default",
                        model.statusFilter === tab.key
                          ? "font-semibold text-kumo-default"
                          : "text-kumo-link",
                      ),
                    )
                    .children(
                      tab.label,
                      h.span
                        .class("ml-1 text-kumo-subtle")
                        .children(`(${statusCounts[tab.key] || 0})`),
                    ),
                  idx < arr.length - 1 &&
                    h.span.class("mx-2 text-kumo-subtle").children("|"),
                ),
              ),
            ),
            h.div.class("mb-4 flex items-center gap-3").children(
              Select(h, {
                key: "kumopress-bulk",
                "aria-label": "Bulk actions",
                placeholder: "Bulk actions",
                className: "w-[160px]",
                value: model.bulkAction,
                onValueChange: (v: string | null) =>
                  Msg.ChangedBulkAction({ action: v }),
                items: { edit: "Edit", trash: "Move to Trash" },
              }),
              Button(h, {
                variant: "secondary",
                size: "sm",
                disabled: !model.bulkAction || selected.size === 0,
                children: "Apply",
              }),
              h.div.class("flex-1"),
              Select(h, {
                key: "kumopress-category",
                "aria-label": "Filter by category",
                placeholder: "All categories",
                className: "w-[180px]",
                value:
                  model.categoryFilter === "all" ? null : model.categoryFilter,
                onValueChange: (v: string | null) =>
                  Msg.ChangedCategoryFilter({ category: v || "all" }),
                items: Object.fromEntries(
                  allCategories.map((cat) => [cat, cat]),
                ),
              }),
              Button(h, {
                variant: "secondary",
                size: "sm",
                onClick: Msg.ChangedCategoryFilter({ category: "all" }),
                children: "Filter",
              }),
            ),
            LayerCard(h, {
              children: LayerCard.Primary(h, {
                className: "w-full overflow-x-auto p-0",
                children: Table(h, {
                  layout: "fixed",
                  children: [
                    h.colgroup.children(
                      h.col.style({ width: "40px" }),
                      h.col,
                      h.col.style({ width: "120px" }),
                      h.col.style({ width: "160px" }),
                      h.col.style({ width: "120px" }),
                      h.col.style({ width: "70px" }),
                      h.col.style({ width: "130px" }),
                      h.col.style({ width: "50px" }),
                    ),
                    Table.Header(h, {
                      children: Table.Row(h, {
                        children: [
                          Table.CheckHead(h, {
                            checked:
                              filteredPosts.length > 0 &&
                              selected.size === filteredPosts.length,
                            indeterminate:
                              selected.size > 0 &&
                              selected.size < filteredPosts.length,
                            onValueChange: () => Msg.ToggledAll(),
                            "aria-label": "Select all posts",
                          }),
                          Table.Head(h, { children: "Title" }),
                          Table.Head(h, { children: "Author" }),
                          Table.Head(h, { children: "Categories" }),
                          Table.Head(h, { children: "Tags" }),
                          Table.Head(h, {
                            children: h.span
                              .class("flex items-center gap-1")
                              .children(Icon(h, ChatCircleIcon, { size: 14 })),
                          }),
                          Table.Head(h, { children: "Date" }),
                          Table.Head(h),
                        ],
                      }),
                    }),
                    Table.Body(h, {
                      children:
                        filteredPosts.length === 0
                          ? Table.Row(h, {
                              children: Table.Cell(h, {
                                colSpan: 8,
                                className: "py-12 text-center text-kumo-subtle",
                                children: "No posts found.",
                              }),
                            })
                          : filteredPosts.map((post) =>
                              postRow(h, post, selected),
                            ),
                    }),
                  ],
                }),
              }),
            }),
            h.div.class("mt-4").children(
              Pagination(h, {
                page: model.page,
                setPage: (page: number) => Msg.ChangedPage({ page }),
                perPage: model.perPage,
                totalCount: filteredPosts.length,
                children: [
                  Pagination.Info(h),
                  Pagination.Separator(h),
                  Pagination.PageSize(h, {
                    value: model.perPage,
                    onChange: (perPage: number) =>
                      Msg.ChangedPerPage({ perPage }),
                    options: [10, 20, 50],
                  }),
                  Pagination.Controls(h),
                ],
              }),
            ),
            h.div
              .class(
                "mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
              )
              .children(
                statCard(h, "Published", statusCounts.published || 0),
                statCard(h, "Drafts", statusCounts.draft || 0),
                statCard(
                  h,
                  "Total Comments",
                  samplePosts.reduce((sum, p) => sum + p.comments, 0),
                ),
                statCard(h, "Categories", allCategories.length),
              ),
          ),
        ),
      ),
  ];
};

const KumoPress = Html.component({
  name: "KumoPressDemo",
  model: Model,
  message: Msg,
}).make({
  init: () => ({
    selected: [],
    statusFilter: "all",
    categoryFilter: "all",
    bulkAction: null,
    page: 1,
    perPage: 20,
    sidebarCollapsed: false,
    darkMode: false,
  }),
  update: {
    ToggledRow: ($, { id }) =>
      $.evolve({
        selected: $.model.selected.includes(id)
          ? $.model.selected.filter((selected) => selected !== id)
          : [...$.model.selected, id],
      }),
    ToggledAll: ($) => {
      const visible = filterPosts($.model);
      return $.evolve({
        selected:
          $.model.selected.length === visible.length
            ? []
            : visible.map((post) => post.id),
      });
    },
    ChangedStatusFilter: ($, { status }) =>
      $.evolve({ statusFilter: status, page: 1 }),
    ChangedCategoryFilter: ($, { category }) =>
      $.evolve({ categoryFilter: category, page: 1 }),
    ChangedBulkAction: ($, { action }) => $.evolve({ bulkAction: action }),
    ChangedPage: ($, { page }) => $.evolve({ page }),
    ChangedPerPage: ($, { perPage }) => $.evolve({ perPage, page: 1 }),
    ToggledSidebar: ($) =>
      $.evolve({ sidebarCollapsed: !$.model.sidebarCollapsed }),
    ToggledDarkMode: ($) => $.evolve({ darkMode: !$.model.darkMode }),
  },
  view,
});

export const KumoPressDemo = <M>(h: Html.H<M>) => KumoPress(h, {});
