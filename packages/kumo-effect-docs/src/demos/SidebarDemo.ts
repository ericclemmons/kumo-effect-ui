// Port of kumo-docs-astro/src/components/demos/SidebarDemo.tsx.
import {
  Breadcrumbs,
  DropdownMenu,
  Icon,
  Sidebar,
  type IconData,
  type SidebarParts,
  type SidebarState,
  scrollSidebarToItem,
} from "@kumo-effect/kumo";
import { ArrowLeftIcon } from "@kumo-effect/kumo/icons/ArrowLeft";
import { ArrowsLeftRightIcon } from "@kumo-effect/kumo/icons/ArrowsLeftRight";
import { BellIcon } from "@kumo-effect/kumo/icons/Bell";
import { CaretUpDownIcon } from "@kumo-effect/kumo/icons/CaretUpDown";
import { ChartBarIcon } from "@kumo-effect/kumo/icons/ChartBar";
import { ChartPieIcon } from "@kumo-effect/kumo/icons/ChartPie";
import { CheckIcon } from "@kumo-effect/kumo/icons/Check";
import { ClockCounterClockwiseIcon } from "@kumo-effect/kumo/icons/ClockCounterClockwise";
import { CodeIcon } from "@kumo-effect/kumo/icons/Code";
import { CubeIcon } from "@kumo-effect/kumo/icons/Cube";
import { DatabaseIcon } from "@kumo-effect/kumo/icons/Database";
import { FileMagnifyingGlassIcon } from "@kumo-effect/kumo/icons/FileMagnifyingGlass";
import { GearIcon } from "@kumo-effect/kumo/icons/Gear";
import { GlobeIcon } from "@kumo-effect/kumo/icons/Globe";
import { HouseIcon } from "@kumo-effect/kumo/icons/House";
import { LockIcon } from "@kumo-effect/kumo/icons/Lock";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons/MagnifyingGlass";
import { ShieldCheckIcon } from "@kumo-effect/kumo/icons/ShieldCheck";
import { StackIcon } from "@kumo-effect/kumo/icons/Stack";
import { StackSimpleIcon } from "@kumo-effect/kumo/icons/StackSimple";
import { UserIcon } from "@kumo-effect/kumo/icons/User";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const DemoContainer = <M>(h: Html.H<M>, child: unknown) =>
  h.div
    .class(
      "relative h-[540px] w-full overflow-hidden rounded-lg border border-kumo-line bg-kumo-base",
    )
    .children(child as any);

const DemoMain = <M>(h: Html.H<M>, ...children: ReadonlyArray<unknown>) =>
  h.main
    .class(
      "flex flex-1 flex-col items-center justify-center gap-2 p-8 text-base text-kumo-subtle",
    )
    .children(...((children.length ? children : ["Main content area"]) as any));

/**
 * Keeps the footer action aligned with the collapsed rail. The library footer
 * deliberately gains breathing room in its expanded state; these demos use a
 * single bottom-left action, so retaining its x-position makes the transition
 * easier to follow.
 */
const DemoSidebarFooter = <M>(h: Html.H<M>, sidebar: SidebarParts) =>
  Sidebar.Footer(h, {
    className: "!px-[11px]",
    children: Sidebar.Trigger(h, sidebar),
  });

const BrandLogo = <M>(h: Html.H<M>) =>
  h.div
    .class(
      "flex w-full min-w-0 items-center gap-2 px-3 transition-[padding] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) group-data-[state=collapsed]/sidebar:px-2",
    )
    .children(
      Icon(h, CubeIcon, {
        className: "size-4 shrink-0 text-kumo-brand",
        weight: "duotone",
      }),
      h.span
        .class("flex-1 truncate text-sm font-semibold text-kumo-strong")
        .children("Company"),
    );

const demoButtonClass =
  "cursor-pointer rounded-lg border border-kumo-line bg-kumo-base px-3 py-1.5 text-base text-kumo-default transition-colors hover:bg-kumo-tint";

const accounts: ReadonlyArray<{
  readonly id: string;
  readonly name: string;
  readonly icon: IconData;
}> = [
  { id: "1", name: "Company", icon: CubeIcon },
  { id: "2", name: "Personal", icon: StackIcon },
  { id: "3", name: "Staging", icon: StackSimpleIcon },
];

const accountById = (id: string) =>
  accounts.find((account) => account.id === id) ?? accounts[0]!;

const AccountMessage = UiSchema.TaggedEnum({
  PickedAccount: { id: Schema.String },
});

const AccountSwitcher = Html.component({
  name: "SidebarAccountSwitcher",
  model: Schema.Struct({ active: Schema.String }),
  message: AccountMessage,
}).make({
  init: () => ({ active: "1" }),
  update: { PickedAccount: ($, { id }) => $.evolve({ active: id }) },
  view: (h, model) => {
    const active = accountById(model.active);
    return DropdownMenu.Root(h, {
      children: (menu) => [
        DropdownMenu.Trigger(h, menu, {
          render: h.button
            .attr("type", "button")
            .class(
              "flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-kumo-default transition-[padding] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) outline-none hover:bg-kumo-tint focus-visible:ring-1 focus-visible:ring-kumo-line",
            )
            .children(
              Icon(h, active.icon, {
                className: "size-4 shrink-0 text-kumo-brand",
                weight: "duotone",
              }),
              h.span
                .class(
                  "flex min-w-0 flex-1 items-center overflow-hidden text-left",
                )
                .children(active.name),
              h.span
                .class(
                  "w-4 shrink-0 overflow-hidden transition-[width] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) group-data-[state=collapsed]/sidebar:w-0",
                )
                .children(
                  Icon(h, CaretUpDownIcon, {
                    className: "size-4 text-kumo-subtle",
                  }),
                ),
            ),
        }),
        DropdownMenu.Content(h, menu, {
          className: "w-(--anchor-width)",
          children: accounts.map((account) =>
            DropdownMenu.Item(h, menu, {
              className: "cursor-pointer gap-2",
              label: account.name,
              onClick: AccountMessage.PickedAccount({ id: account.id }),
              children: [
                Icon(h, account.icon, {
                  className: "size-4 text-kumo-brand",
                  weight: "duotone",
                }),
                account.name,
                account.id === active.id
                  ? Icon(h, CheckIcon, { className: "ml-auto size-4" })
                  : null,
              ],
            }),
          ),
        }),
      ],
    });
  },
});

/** Initials from an account name: "Workers Prod" → "WP", "Company" → "CO". */
const initialsFor = (name: string) => {
  const words = name.trim().split(/\s+/);
  return (
    words.length > 1 ? words[0]![0]! + words[1]![0]! : name.slice(0, 2)
  ).toUpperCase();
};

/**
 * Squircle avatar with a hairline ring, so it sits on the surface rather than
 * floating.
 */
const AccountAvatar = <M>(h: Html.H<M>, name: string, size = 28) =>
  h.span
    .attr("aria-hidden", "true")
    .style({ width: `${size}px`, height: `${size}px` })
    .class(
      "flex shrink-0 items-center justify-center rounded-[30%] bg-kumo-control text-kumo-default shadow-xs ring ring-kumo-line",
    )
    .children(
      h.span
        .class("leading-none font-semibold tracking-tight")
        .style({ fontSize: `${size * 0.4}px` })
        .children(initialsFor(name)),
    );

/** Avatar account switcher. */
const CompactAccountSwitcher = Html.component({
  name: "SidebarCompactAccountSwitcher",
  model: Schema.Struct({ active: Schema.String }),
  message: AccountMessage,
}).make({
  init: () => ({ active: "1" }),
  update: { PickedAccount: ($, { id }) => $.evolve({ active: id }) },
  view: (h, model) => {
    const active = accountById(model.active);
    return DropdownMenu.Root(h, {
      children: (menu) => [
        DropdownMenu.Trigger(h, menu, {
          render: h.button
            .attrs({ type: "button", "aria-label": `Account: ${active.name}` })
            .class(
              "shrink-0 cursor-pointer rounded-full transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-kumo-line",
            )
            .children(AccountAvatar(h, active.name)),
        }),
        DropdownMenu.Content(h, menu, {
          align: "start",
          children: accounts.map((account) =>
            DropdownMenu.Item(h, menu, {
              className: "cursor-pointer gap-2",
              label: account.name,
              onClick: AccountMessage.PickedAccount({ id: account.id }),
              children: [
                AccountAvatar(h, account.name, 20),
                account.name,
                account.id === active.id
                  ? Icon(h, CheckIcon, { className: "ml-auto size-4" })
                  : null,
              ],
            }),
          ),
        }),
      ],
    });
  },
});

const keyed = (key: string | undefined) => (key === undefined ? {} : { key });

// ---------------------------------------------------------------------------
// 1. Basic — absolute minimum: no header, no footer
// ---------------------------------------------------------------------------

/** Minimal sidebar with groups and active state. No header or footer. */
export const SidebarBasicDemo = <M>(h: Html.H<M>) =>
  DemoContainer(
    h,
    Sidebar.Provider(h, {
      contained: true,
      defaultOpen: true,
      className: "h-full min-h-0!",
      children: (sidebar) => [
        Sidebar(h, sidebar, {
          children: Sidebar.Content(h, {
            children: [
              Sidebar.Group(h, {
                children: [
                  Sidebar.GroupLabel(h, { children: "Overview" }),
                  Sidebar.Menu(h, {
                    children: [
                      Sidebar.MenuButton(h, sidebar, {
                        icon: HouseIcon,
                        active: true,
                        children: "Home",
                      }),
                      Sidebar.MenuButton(h, sidebar, {
                        icon: ChartBarIcon,
                        children: "Analytics",
                      }),
                      Sidebar.MenuButton(h, sidebar, {
                        icon: GlobeIcon,
                        children: "Domains",
                      }),
                    ],
                  }),
                ],
              }),
              Sidebar.Group(h, {
                children: [
                  Sidebar.GroupLabel(h, { children: "Build" }),
                  Sidebar.Menu(h, {
                    children: [
                      Sidebar.MenuItem(h, {
                        children: Sidebar.Collapsible(h, sidebar, {
                          defaultOpen: true,
                          children: (compute) => [
                            Sidebar.CollapsibleTrigger(h, compute, {
                              render: Sidebar.MenuButton(h, sidebar, {
                                icon: CodeIcon,
                                children: [
                                  "Compute",
                                  Sidebar.MenuChevron(h, compute),
                                ],
                              }),
                            }),
                            Sidebar.CollapsibleContent(h, compute, {
                              children: Sidebar.MenuSub(h, {
                                children: [
                                  Sidebar.MenuSubItem(h, {
                                    children: Sidebar.Collapsible(h, sidebar, {
                                      children: (workers) => [
                                        Sidebar.CollapsibleTrigger(h, workers, {
                                          render: Sidebar.MenuSubButton(h, {
                                            children: [
                                              "Workers & Pages",
                                              Sidebar.MenuChevron(h, workers),
                                            ],
                                          }),
                                        }),
                                        Sidebar.CollapsibleContent(h, workers, {
                                          children: Sidebar.MenuSub(h, {
                                            children: [
                                              Sidebar.MenuSubButton(h, {
                                                children: "Overview",
                                              }),
                                              Sidebar.MenuSubButton(h, {
                                                children: "Workers",
                                              }),
                                              Sidebar.MenuSubButton(h, {
                                                children: "Pages",
                                              }),
                                            ],
                                          }),
                                        }),
                                      ],
                                    }),
                                  }),
                                  Sidebar.MenuSubButton(h, {
                                    children: "Durable Objects",
                                  }),
                                ],
                              }),
                            }),
                          ],
                        }),
                      }),
                      Sidebar.MenuButton(h, sidebar, {
                        icon: DatabaseIcon,
                        children: "Storage",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        }),
        DemoMain(h),
      ],
    }),
  );

// ---------------------------------------------------------------------------
// 2. Toggle — expand/collapse with trigger + tooltips
// ---------------------------------------------------------------------------

const ToggleButton = <M>(h: Html.H<M>, sidebar: SidebarParts) =>
  sidebar
    .toggle(h.button.attr("type", "button").class(demoButtonClass))
    .children(sidebar.state === "expanded" ? "Collapse" : "Expand");

const tooltipMenu = <M>(h: Html.H<M>, sidebar: SidebarParts) =>
  Sidebar.Group(h, {
    children: Sidebar.Menu(h, {
      children: [
        Sidebar.MenuButton(h, sidebar, {
          icon: HouseIcon,
          tooltip: "Home",
          active: true,
          children: "Home",
        }),
        Sidebar.MenuButton(h, sidebar, {
          icon: ChartBarIcon,
          tooltip: "Analytics",
          children: "Analytics",
        }),
        Sidebar.MenuButton(h, sidebar, {
          icon: CodeIcon,
          tooltip: "Compute",
          children: "Compute",
        }),
        Sidebar.MenuButton(h, sidebar, {
          icon: DatabaseIcon,
          tooltip: "Storage",
          children: "Storage",
        }),
      ],
    }),
  });

/** Interactive demo showing expand/collapse toggle with tooltips in collapsed state. */
export const SidebarToggleDemo = <M>(h: Html.H<M>) =>
  DemoContainer(
    h,
    Sidebar.Provider(h, {
      contained: true,
      defaultOpen: true,
      className: "h-full min-h-0!",
      children: (sidebar) => [
        Sidebar(h, sidebar, {
          children: [
            Sidebar.Header(h, { children: BrandLogo(h) }),
            Sidebar.Content(h, { children: tooltipMenu(h, sidebar) }),
            DemoSidebarFooter(h, sidebar),
          ],
        }),
        DemoMain(
          h,
          ToggleButton(h, sidebar),
          h.p.children("Click the button or the sidebar trigger to toggle"),
        ),
      ],
    }),
  );

// ---------------------------------------------------------------------------
// Loading — nav-item-shaped skeleton shown while nav resolves
// ---------------------------------------------------------------------------

const plainMenu = <M>(h: Html.H<M>, sidebar: SidebarParts) =>
  Sidebar.Group(h, {
    children: Sidebar.Menu(h, {
      children: [
        Sidebar.MenuButton(h, sidebar, {
          icon: HouseIcon,
          active: true,
          children: "Home",
        }),
        Sidebar.MenuButton(h, sidebar, {
          icon: ChartBarIcon,
          children: "Analytics",
        }),
        Sidebar.MenuButton(h, sidebar, {
          icon: CodeIcon,
          children: "Compute",
        }),
        Sidebar.MenuButton(h, sidebar, {
          icon: DatabaseIcon,
          children: "Storage",
        }),
      ],
    }),
  });

const LoadingMessage = UiSchema.TaggedEnum({ ToggledLoading: {} });

const SidebarLoading = Html.component({
  name: "SidebarLoadingDemo",
  model: Schema.Struct({ loading: Schema.Boolean }),
  message: LoadingMessage,
}).make({
  init: () => ({ loading: true }),
  update: {
    ToggledLoading: ($) => $.evolve({ loading: !$.model.loading }),
  },
  view: (h, { loading }) =>
    DemoContainer(
      h,
      Sidebar.Provider(h, {
        contained: true,
        defaultOpen: true,
        className: "h-full min-h-0!",
        children: (sidebar) => [
          Sidebar(h, sidebar, {
            children: [
              Sidebar.Header(h, { children: BrandLogo(h) }),
              loading
                ? Sidebar.Loading(h)
                : Sidebar.Content(h, { children: plainMenu(h, sidebar) }),
              DemoSidebarFooter(h, sidebar),
            ],
          }),
          DemoMain(
            h,
            h.button
              .attr("type", "button")
              .on("click", LoadingMessage.ToggledLoading())
              .class(demoButtonClass)
              .children(loading ? "Show loaded nav" : "Show loading"),
            h.p.children(
              "Toggle to compare the loading state with the loaded nav",
            ),
          ),
        ],
      }),
    ),
});

/** Loading state: nav-item-shaped skeleton rows shown until the nav is ready. */
export const SidebarLoadingDemo = <M>(h: Html.H<M>) => SidebarLoading(h, {});

// ---------------------------------------------------------------------------
// 3. Resizable — drag handle with auto-collapse
// ---------------------------------------------------------------------------

/** Resizable sidebar with drag handle. Drag the right edge to resize. */
export const SidebarResizableDemo = <M>(h: Html.H<M>) =>
  DemoContainer(
    h,
    Sidebar.Provider(h, {
      contained: true,
      defaultOpen: true,
      resizable: true,
      defaultWidth: 240,
      minWidth: 180,
      maxWidth: 400,
      className: "h-full min-h-0!",
      children: (sidebar) => [
        Sidebar(h, sidebar, {
          children: [
            Sidebar.Header(h, { children: BrandLogo(h) }),
            Sidebar.Content(h, {
              children: Sidebar.Group(h, {
                children: Sidebar.Menu(h, {
                  children: [
                    Sidebar.MenuButton(h, sidebar, {
                      icon: HouseIcon,
                      active: true,
                      children: "Home",
                    }),
                    Sidebar.MenuButton(h, sidebar, {
                      icon: ChartBarIcon,
                      children: "Analytics",
                    }),
                    Sidebar.MenuButton(h, sidebar, {
                      icon: DatabaseIcon,
                      children: "Storage",
                    }),
                  ],
                }),
              }),
            }),
            DemoSidebarFooter(h, sidebar),
            Sidebar.ResizeHandle(h, sidebar),
          ],
        }),
        DemoMain(h, h.p.children("Drag the sidebar edge to resize")),
      ],
    }),
  );

// ---------------------------------------------------------------------------
// 4. Right Side — right-aligned, content only
// ---------------------------------------------------------------------------

/** Right-side sidebar variant. */
export const SidebarRightDemo = <M>(h: Html.H<M>) =>
  DemoContainer(
    h,
    Sidebar.Provider(h, {
      contained: true,
      defaultOpen: true,
      side: "right",
      className: "h-full min-h-0!",
      children: (sidebar) => [
        DemoMain(h),
        Sidebar(h, sidebar, {
          children: Sidebar.Content(h, {
            children: Sidebar.Group(h, {
              children: [
                Sidebar.GroupLabel(h, { children: "Details" }),
                Sidebar.Menu(h, {
                  children: [
                    Sidebar.MenuButton(h, sidebar, {
                      icon: GearIcon,
                      active: true,
                      children: "Properties",
                    }),
                    Sidebar.MenuButton(h, sidebar, {
                      icon: ChartBarIcon,
                      children: "Metrics",
                    }),
                    Sidebar.MenuButton(h, sidebar, {
                      icon: BellIcon,
                      children: "Alerts",
                    }),
                  ],
                }),
              ],
            }),
          }),
        }),
      ],
    }),
  );

// ---------------------------------------------------------------------------
// 5. Peeking — hover to temporarily expand collapsed sidebar
// ---------------------------------------------------------------------------

const peekLabels: Record<SidebarState, string> = {
  expanded: "Expanded",
  collapsed: "Collapsed",
  peeking: "Peeking",
};

const PeekStateIndicator = <M>(h: Html.H<M>, sidebar: SidebarParts) =>
  h.div
    .class("flex flex-col items-center gap-2")
    .children(
      h.span
        .class("text font-medium text-kumo-default")
        .children("State: ", peekLabels[sidebar.state]),
      h.p.children("Collapse, then hover the sidebar to peek"),
    );

/** Peekable sidebar that temporarily expands on hover when collapsed. */
export const SidebarPeekingDemo = <M>(h: Html.H<M>) =>
  DemoContainer(
    h,
    Sidebar.Provider(h, {
      contained: true,
      defaultOpen: true,
      peekable: true,
      className: "h-full min-h-0!",
      children: (sidebar) => [
        Sidebar(h, sidebar, {
          children: [
            Sidebar.Header(h, { children: BrandLogo(h) }),
            Sidebar.Content(h, { children: tooltipMenu(h, sidebar) }),
            DemoSidebarFooter(h, sidebar),
          ],
        }),
        DemoMain(h, PeekStateIndicator(h, sidebar)),
      ],
    }),
  );

// ---------------------------------------------------------------------------
// 6. Auto Scroll — keep long collapsible content in view
// ---------------------------------------------------------------------------

/** Long sidebar where opening a lower collapsible scrolls its revealed content into view. */
export const SidebarAutoScrollDemo = <M>(h: Html.H<M>) =>
  h.div
    .class(
      "relative h-[420px] w-full overflow-hidden rounded-lg border border-kumo-line bg-kumo-base",
    )
    .children(
      Sidebar.Provider(h, {
        contained: true,
        defaultOpen: true,
        className: "h-full min-h-0!",
        children: (sidebar) => [
          Sidebar(h, sidebar, {
            children: [
              Sidebar.Header(h, { children: BrandLogo(h) }),
              Sidebar.Content(h, {
                children: [
                  Sidebar.Group(h, {
                    children: [
                      Sidebar.GroupLabel(h, { children: "Overview" }),
                      Sidebar.Menu(h, {
                        children: [
                          Sidebar.MenuButton(h, sidebar, {
                            icon: HouseIcon,
                            active: true,
                            children: "Home",
                          }),
                          Sidebar.MenuButton(h, sidebar, {
                            icon: ChartBarIcon,
                            children: "Analytics",
                          }),
                          Sidebar.MenuButton(h, sidebar, {
                            icon: GlobeIcon,
                            children: "Domains",
                          }),
                        ],
                      }),
                    ],
                  }),
                  Sidebar.Group(h, {
                    children: [
                      Sidebar.GroupLabel(h, { children: "Platform" }),
                      Sidebar.Menu(h, {
                        children: [
                          Sidebar.MenuButton(h, sidebar, {
                            icon: DatabaseIcon,
                            children: "Storage",
                          }),
                          Sidebar.MenuButton(h, sidebar, {
                            icon: ShieldCheckIcon,
                            children: "Security",
                          }),
                          Sidebar.MenuButton(h, sidebar, {
                            icon: LockIcon,
                            children: "Zero Trust",
                          }),
                          Sidebar.MenuButton(h, sidebar, {
                            icon: GearIcon,
                            children: "Settings",
                          }),
                        ],
                      }),
                    ],
                  }),
                  Sidebar.Group(h, {
                    children: [
                      Sidebar.GroupLabel(h, { children: "Build" }),
                      Sidebar.Menu(h, {
                        children: [
                          Sidebar.MenuItem(h, {
                            children: Sidebar.Collapsible(h, sidebar, {
                              autoScrollOnOpen: true,
                              children: (workers) => [
                                Sidebar.CollapsibleTrigger(h, workers, {
                                  render: Sidebar.MenuButton(h, sidebar, {
                                    icon: CodeIcon,
                                    children: [
                                      "Workers",
                                      Sidebar.MenuChevron(h, workers),
                                    ],
                                  }),
                                }),
                                Sidebar.CollapsibleContent(h, workers, {
                                  children: Sidebar.MenuSub(h, {
                                    children: [
                                      "Overview",
                                      "Deployments",
                                      "Observability",
                                      "Settings",
                                    ].map((label) =>
                                      Sidebar.MenuSubButton(h, {
                                        children: label,
                                      }),
                                    ),
                                  }),
                                }),
                              ],
                            }),
                          }),
                          Sidebar.MenuButton(h, sidebar, {
                            icon: CubeIcon,
                            children: [
                              "Containers",
                              Sidebar.MenuBadge(h, { children: "Beta" }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              DemoSidebarFooter(h, sidebar),
            ],
          }),
          DemoMain(h, h.p.children("Open Workers near the bottom of the list")),
        ],
      }),
    );

// ---------------------------------------------------------------------------
// 7. Transition completion — run work after sidebar and collapsible animations
// ---------------------------------------------------------------------------

const CompletionMessage = UiSchema.TaggedEnum({
  Completed: { text: Schema.String },
});

const SidebarTransitionComplete = Html.component({
  name: "SidebarTransitionCompleteDemo",
  model: Schema.Struct({ completion: Schema.String }),
  message: CompletionMessage,
}).make({
  init: () => ({ completion: "No transition has completed yet." }),
  update: {
    Completed: ($, { text }) => $.evolve({ completion: text }),
  },
  view: (h, { completion }) =>
    DemoContainer(
      h,
      Sidebar.Provider(h, {
        contained: true,
        defaultOpen: true,
        className: "h-full min-h-0!",
        onOpenChangeComplete: (open) =>
          CompletionMessage.Completed({
            text: `Sidebar ${open ? "opened" : "collapsed"}.`,
          }),
        children: (sidebar) => [
          Sidebar(h, sidebar, {
            children: [
              Sidebar.Content(h, {
                children: Sidebar.Group(h, {
                  children: [
                    Sidebar.GroupLabel(h, { children: "Overview" }),
                    Sidebar.Menu(h, {
                      children: [
                        Sidebar.MenuButton(h, sidebar, {
                          icon: HouseIcon,
                          active: true,
                          children: "Home",
                        }),
                        Sidebar.MenuItem(h, {
                          children: Sidebar.Collapsible(h, sidebar, {
                            onOpenChangeComplete: (open) =>
                              CompletionMessage.Completed({
                                text: `Compute section ${open ? "opened" : "collapsed"}.`,
                              }),
                            children: (compute) => [
                              Sidebar.CollapsibleTrigger(h, compute, {
                                render: Sidebar.MenuButton(h, sidebar, {
                                  icon: CodeIcon,
                                  children: [
                                    "Compute",
                                    Sidebar.MenuChevron(h, compute),
                                  ],
                                }),
                              }),
                              Sidebar.CollapsibleContent(h, compute, {
                                children: Sidebar.MenuSub(h, {
                                  children: [
                                    Sidebar.MenuSubButton(h, {
                                      children: "Workers",
                                    }),
                                    Sidebar.MenuSubButton(h, {
                                      children: "Pages",
                                    }),
                                  ],
                                }),
                              }),
                            ],
                          }),
                        }),
                      ],
                    }),
                  ],
                }),
              }),
              DemoSidebarFooter(h, sidebar),
            ],
          }),
          DemoMain(
            h,
            h.p.attr("aria-live", "polite").children(completion),
            h.p.children(
              "Toggle the sidebar or open Compute to see the completion callback.",
            ),
          ),
        ],
      }),
    ),
});

/** Run layout-dependent work after a sidebar or collapsible finishes transitioning. */
export const SidebarTransitionCompleteDemo = <M>(h: Html.H<M>) =>
  SidebarTransitionComplete(h, {});

// ---------------------------------------------------------------------------
// 8. Sliding Views — animated horizontal transitions between surfaces
// ---------------------------------------------------------------------------

const navMenu = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  label: string,
  items: ReadonlyArray<readonly [IconData, string]>,
) =>
  Sidebar.Content(h, {
    children: Sidebar.Group(h, {
      children: [
        Sidebar.GroupLabel(h, { children: label }),
        Sidebar.Menu(h, {
          children: items.map(([icon, text], index) =>
            Sidebar.MenuButton(h, sidebar, {
              icon,
              ...(index === 0 ? { active: true } : {}),
              children: text,
            }),
          ),
        }),
      ],
    }),
  });

const SurfaceMessage = UiSchema.TaggedEnum({
  SwitchedSurface: {},
  ChoseSurface: { surface: Schema.String },
});

const SidebarSlidingViews = Html.component({
  name: "SidebarSlidingViewsDemo",
  model: Schema.Struct({ surface: Schema.String }),
  message: SurfaceMessage,
}).make({
  init: () => ({ surface: "account" }),
  update: {
    SwitchedSurface: ($) =>
      $.evolve({
        surface: $.model.surface === "account" ? "zone" : "account",
      }),
    ChoseSurface: ($, { surface }) => $.evolve({ surface }),
  },
  view: (h, { surface }) =>
    DemoContainer(
      h,
      Sidebar.Provider(h, {
        contained: true,
        defaultOpen: true,
        className: "h-full min-h-0!",
        children: (sidebar) => [
          Sidebar(h, sidebar, {
            children: [
              Sidebar.Header(h, {
                children: h.button
                  .attr("type", "button")
                  .on("click", SurfaceMessage.SwitchedSurface())
                  .class(
                    "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-kumo-default transition-colors hover:bg-kumo-tint",
                  )
                  .children(
                    Icon(h, ArrowsLeftRightIcon, {
                      className: "size-4 shrink-0 text-kumo-brand",
                    }),
                    h.span
                      .class("flex-1 text-left font-semibold text-kumo-strong")
                      .children(
                        surface === "account" ? "Account Nav" : "Zone Nav",
                      ),
                  ),
              }),
              Sidebar.SlidingViews(h, {
                activeKey: surface,
                direction: surface === "zone" ? "left" : "right",
                children: [
                  Sidebar.SlidingView(h, {
                    value: "account",
                    children: navMenu(h, sidebar, "Account", [
                      [HouseIcon, "Home"],
                      [UserIcon, "Members"],
                      [ChartBarIcon, "Analytics"],
                      [GearIcon, "Settings"],
                    ]),
                  }),
                  Sidebar.SlidingView(h, {
                    value: "zone",
                    children: navMenu(h, sidebar, "Zone", [
                      [GlobeIcon, "Overview"],
                      [ShieldCheckIcon, "Security"],
                      [LockIcon, "SSL/TLS"],
                      [DatabaseIcon, "Caching"],
                    ]),
                  }),
                ],
              }),
            ],
          }),
          DemoMain(
            h,
            h.div
              .class("flex flex-col items-center gap-2")
              .children(
                h.p
                  .class("font-medium text-kumo-default")
                  .children(
                    "Active: ",
                    surface === "account" ? "Account" : "Zone",
                    " surface",
                  ),
                h.p.children("Click the header button to slide between views"),
              ),
          ),
        ],
      }),
    ),
});

/** Sidebar with animated sliding views between Account and Zone navigation. */
export const SidebarSlidingViewsDemo = <M>(h: Html.H<M>) =>
  SidebarSlidingViews(h, {});

// ---------------------------------------------------------------------------
// 9. Full — kitchen sink showcasing every subcomponent
// ---------------------------------------------------------------------------

const SidebarFull = Html.component({
  name: "SidebarFullDemo",
  model: Schema.Struct({ surface: Schema.String }),
  message: SurfaceMessage,
}).make({
  init: () => ({ surface: "account" }),
  update: {
    SwitchedSurface: ($) => $,
    ChoseSurface: ($, { surface }) => $.evolve({ surface }),
  },
  view: (h, { surface }) =>
    DemoContainer(
      h,
      Sidebar.Provider(h, {
        contained: true,
        defaultOpen: true,
        peekable: true,
        className: "h-full min-h-0!",
        children: (sidebar) => [
          Sidebar(h, sidebar, {
            children: [
              Sidebar.Header(h, { children: AccountSwitcher(h, {}) }),
              Sidebar.SlidingViews(h, {
                activeKey: surface,
                direction: surface === "domain" ? "left" : "right",
                children: [
                  Sidebar.SlidingView(h, {
                    value: "account",
                    children: Sidebar.Content(h, {
                      children: [
                        Sidebar.Group(h, {
                          children: Sidebar.Menu(h, {
                            children: Sidebar.MenuButton(h, sidebar, {
                              icon: MagnifyingGlassIcon,
                              tooltip: "Search",
                              className:
                                "mb-3 ring ring-kumo-line transition-[margin] duration-(--sidebar-animation-duration) group-data-[state=collapsed]/sidebar:mb-0 group-data-[state=collapsed]/sidebar:ring-transparent",
                              children: "Quick search…",
                            }),
                          }),
                        }),
                        Sidebar.Group(h, {
                          children: Sidebar.Menu(h, {
                            children: [
                              Sidebar.MenuButton(h, sidebar, {
                                icon: HouseIcon,
                                active: true,
                                children: "Home",
                              }),
                              Sidebar.MenuButton(h, sidebar, {
                                icon: ChartBarIcon,
                                children: "Analytics & Logs",
                              }),
                              Sidebar.MenuButton(h, sidebar, {
                                icon: GlobeIcon,
                                onClick: SurfaceMessage.ChoseSurface({
                                  surface: "domain",
                                }),
                                children: "Domains",
                              }),
                            ],
                          }),
                        }),
                        Sidebar.Group(h, {
                          children: [
                            Sidebar.GroupLabel(h, { children: "Build" }),
                            Sidebar.Menu(h, {
                              children: [
                                Sidebar.MenuItem(h, {
                                  children: Sidebar.Collapsible(h, sidebar, {
                                    defaultOpen: true,
                                    children: (compute) => [
                                      Sidebar.CollapsibleTrigger(h, compute, {
                                        render: Sidebar.MenuButton(h, sidebar, {
                                          icon: CodeIcon,
                                          children: [
                                            "Compute",
                                            Sidebar.MenuChevron(h, compute),
                                          ],
                                        }),
                                      }),
                                      Sidebar.CollapsibleContent(h, compute, {
                                        children: Sidebar.MenuSub(h, {
                                          children: [
                                            Sidebar.MenuSubItem(h, {
                                              children: Sidebar.Collapsible(
                                                h,
                                                sidebar,
                                                {
                                                  children: (workers) => [
                                                    Sidebar.CollapsibleTrigger(
                                                      h,
                                                      workers,
                                                      {
                                                        render:
                                                          Sidebar.MenuSubButton(
                                                            h,
                                                            {
                                                              children: [
                                                                "Workers & Pages",
                                                                Sidebar.MenuChevron(
                                                                  h,
                                                                  workers,
                                                                ),
                                                              ],
                                                            },
                                                          ),
                                                      },
                                                    ),
                                                    Sidebar.CollapsibleContent(
                                                      h,
                                                      workers,
                                                      {
                                                        children:
                                                          Sidebar.MenuSub(h, {
                                                            children: [
                                                              "Overview",
                                                              "Workers",
                                                              "Pages",
                                                            ].map((label) =>
                                                              Sidebar.MenuSubButton(
                                                                h,
                                                                {
                                                                  children:
                                                                    label,
                                                                },
                                                              ),
                                                            ),
                                                          }),
                                                      },
                                                    ),
                                                  ],
                                                },
                                              ),
                                            }),
                                            Sidebar.MenuSubButton(h, {
                                              children: "Durable Objects",
                                            }),
                                            Sidebar.MenuSubButton(h, {
                                              children: [
                                                "Containers",
                                                Sidebar.MenuBadge(h, {
                                                  children: "Beta",
                                                }),
                                              ],
                                            }),
                                          ],
                                        }),
                                      }),
                                    ],
                                  }),
                                }),
                                Sidebar.MenuButton(h, sidebar, {
                                  icon: DatabaseIcon,
                                  children: "Storage",
                                }),
                              ],
                            }),
                          ],
                        }),
                        Sidebar.Group(h, {
                          children: [
                            Sidebar.GroupLabel(h, {
                              children: "Protect & Connect",
                            }),
                            Sidebar.Menu(h, {
                              children: [
                                Sidebar.MenuButton(h, sidebar, {
                                  icon: ShieldCheckIcon,
                                  children: "Security",
                                }),
                                Sidebar.MenuButton(h, sidebar, {
                                  icon: LockIcon,
                                  children: [
                                    "Zero Trust",
                                    Sidebar.MenuBadge(h, { children: "Beta" }),
                                  ],
                                }),
                              ],
                            }),
                          ],
                        }),
                      ],
                    }),
                  }),
                  Sidebar.SlidingView(h, {
                    value: "domain",
                    children: Sidebar.Content(h, {
                      children: [
                        Sidebar.Group(h, {
                          children: Sidebar.Menu(h, {
                            children: Sidebar.MenuButton(h, sidebar, {
                              icon: ArrowLeftIcon,
                              onClick: SurfaceMessage.ChoseSurface({
                                surface: "account",
                              }),
                              children: "Back",
                            }),
                          }),
                        }),
                        Sidebar.Group(h, {
                          children: [
                            Sidebar.GroupLabel(h, { children: "example.com" }),
                            Sidebar.Menu(h, {
                              children: (
                                [
                                  [GlobeIcon, "Overview"],
                                  [ShieldCheckIcon, "Security"],
                                  [LockIcon, "SSL/TLS"],
                                  [ChartBarIcon, "Analytics"],
                                  [DatabaseIcon, "Caching"],
                                ] as const
                              ).map(([icon, text], index) =>
                                Sidebar.MenuButton(h, sidebar, {
                                  icon,
                                  ...(index === 0 ? { active: true } : {}),
                                  children: text,
                                }),
                              ),
                            }),
                          ],
                        }),
                      ],
                    }),
                  }),
                ],
              }),
              DemoSidebarFooter(h, sidebar),
            ],
          }),
          DemoMain(h),
        ],
      }),
    ),
});

/** Kitchen sink sidebar showcasing every subcomponent. */
export const SidebarFullDemo = <M>(h: Html.H<M>, key?: string) =>
  SidebarFull(h, keyed(key));

// ---------------------------------------------------------------------------
// 9. scrollToItem — imperative scroll to a tagged nav item
// ---------------------------------------------------------------------------

const LONG_NAV_ITEMS = [
  "Home",
  "Analytics",
  "Domains",
  "SSL/TLS",
  "Firewall",
  "Caching",
  "Workers",
  "Pages",
  "R2",
  "KV",
  "D1",
  "AI Gateway",
  "Queues",
  "Zaraz",
  "Turnstile",
  "Load Balancing",
  "Zero Trust",
  "Access",
  "Gateway",
  "Tunnels",
  "Logs",
  "Notifications",
  "Members",
  "API tokens",
  "Billing",
  "Settings",
] as const;

const ANCHOR_ID_BY_LABEL: Record<string, string> = {
  Home: "home",
  Workers: "workers",
  "Zero Trust": "zero-trust",
  Settings: "settings",
};

/** React's `useSidebar().scrollToItem(id, { align: "center", behavior: "smooth" })`. */
const ScrollSidebarToItem = Command.make(
  "kumo-docs/ScrollSidebarToItem",
  { args: { id: Schema.String } },
  ({ id }) =>
    Effect.sync(() =>
      scrollSidebarToItem(document, id, {
        align: "center",
        behavior: "smooth",
      }),
    ),
);

const ScrollMessage = UiSchema.TaggedEnum({
  ClickedScroll: { id: Schema.String },
});

const SidebarScrollToItem = Html.component({
  name: "SidebarScrollToItemDemo",
  model: Schema.Null,
  message: ScrollMessage,
}).make({
  init: () => null,
  update: {
    ClickedScroll: ($, { id }) =>
      $.run(Command.asNoop(ScrollSidebarToItem.make({ id }))),
  },
  view: (h) =>
    DemoContainer(
      h,
      Sidebar.Provider(h, {
        contained: true,
        defaultOpen: true,
        className: "h-full min-h-0!",
        children: (sidebar) => [
          Sidebar(h, sidebar, {
            children: [
              Sidebar.Header(h, { children: BrandLogo(h) }),
              Sidebar.Content(h, {
                children: Sidebar.Group(h, {
                  children: Sidebar.Menu(h, {
                    children: LONG_NAV_ITEMS.map((label, idx) =>
                      Sidebar.MenuButton(h, sidebar, {
                        icon: idx === 0 ? HouseIcon : GlobeIcon,
                        active: idx === 0,
                        itemId: ANCHOR_ID_BY_LABEL[label],
                        children: label,
                      }),
                    ),
                  }),
                }),
              }),
              DemoSidebarFooter(h, sidebar),
            ],
          }),
          DemoMain(
            h,
            h.div
              .class("flex flex-col items-center gap-2")
              .children(
                h.p.children("Jump to any tagged item."),
                h.div
                  .class("flex flex-wrap justify-center gap-2")
                  .children(
                    ...(
                      ["home", "workers", "zero-trust", "settings"] as const
                    ).map((id) =>
                      h.button
                        .attr("type", "button")
                        .on("click", ScrollMessage.ClickedScroll({ id }))
                        .class(demoButtonClass)
                        .children("Scroll to ", id),
                    ),
                  ),
              ),
          ),
        ],
      }),
    ),
});

/** Imperative scroll to an `itemId`, React's `useSidebar().scrollToItem(id, options)`. */
export const SidebarScrollToItemDemo = <M>(h: Html.H<M>) =>
  SidebarScrollToItem(h, {});

// ---------------------------------------------------------------------------
// 10. Mobile — navigation drawer with Escape to close
// ---------------------------------------------------------------------------

const MobileToggleButton = <M>(h: Html.H<M>, sidebar: SidebarParts) =>
  sidebar
    .toggle(h.button.attr("type", "button").class(demoButtonClass))
    .children(sidebar.openMobile ? "Close sidebar" : "Open sidebar");

/** Mobile sidebar demo. Uses a high `mobileBreakpoint` to force mobile mode at any viewport width. */
export const SidebarMobileDemo = <M>(h: Html.H<M>) =>
  DemoContainer(
    h,
    Sidebar.Provider(h, {
      contained: true,
      mobileBreakpoint: 9999,
      className: "h-full",
      children: (sidebar) => [
        Sidebar(h, sidebar, {
          children: [
            Sidebar.Header(h, { children: BrandLogo(h) }),
            Sidebar.Content(h, {
              children: [
                Sidebar.Group(h, {
                  children: [
                    Sidebar.GroupLabel(h, { children: "Overview" }),
                    Sidebar.Menu(h, {
                      children: [
                        Sidebar.MenuButton(h, sidebar, {
                          icon: HouseIcon,
                          active: true,
                          children: "Home",
                        }),
                        Sidebar.MenuButton(h, sidebar, {
                          icon: ChartBarIcon,
                          children: "Analytics",
                        }),
                        Sidebar.MenuButton(h, sidebar, {
                          icon: GlobeIcon,
                          children: "Domains",
                        }),
                      ],
                    }),
                  ],
                }),
                Sidebar.Group(h, {
                  children: [
                    Sidebar.GroupLabel(h, { children: "Build" }),
                    Sidebar.Menu(h, {
                      children: [
                        Sidebar.MenuButton(h, sidebar, {
                          icon: CodeIcon,
                          children: "Compute",
                        }),
                        Sidebar.MenuButton(h, sidebar, {
                          icon: DatabaseIcon,
                          children: "Storage",
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            DemoSidebarFooter(h, sidebar),
          ],
        }),
        DemoMain(
          h,
          MobileToggleButton(h, sidebar),
          h.p.children("Click the button to open the mobile sidebar"),
          h.p
            .class("text-sm text-kumo-subtle")
            .children("Press Escape or click the backdrop to close"),
        ),
      ],
    }),
  );

// ---------------------------------------------------------------------------
// 11. Full-screen mobile — nav fills the viewport, route lives in breadcrumbs
// ---------------------------------------------------------------------------

/** A node in the nav tree. Leaves are navigable; branches expand. */
interface NavNode {
  readonly label: string;
  readonly icon?: IconData;
  /** Small status pill, e.g. "Beta" / "New". */
  readonly badge?: string;
  readonly children?: ReadonlyArray<NavNode>;
}

/** Status pill used beside nav labels. */
const NavBadge = <M>(h: Html.H<M>, text: string) =>
  h.span
    .class(
      "ml-1.5 shrink-0 rounded-full border border-dashed border-kumo-line px-1.5 py-px text-[10px] font-medium text-kumo-subtle",
    )
    .children(text);

/** Quick search affordance pinned above the nav list. */
const QuickSearch = <M>(h: Html.H<M>) =>
  h.button
    .attr("type", "button")
    .class(
      "group flex h-8 w-full shrink-0 cursor-pointer items-center gap-2 overflow-x-clip rounded-lg border-0 bg-kumo-base px-3 text-left text-sm font-normal !text-kumo-default shadow-xs ring ring-kumo-line transition-[color,background,border,box-shadow] duration-250 select-none not-disabled:hover:bg-kumo-tint focus:ring-kumo-focus/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand",
    )
    .children(
      Icon(h, MagnifyingGlassIcon, { className: "size-4 shrink-0" }),
      h.span.class("flex-1 text-left").children("Quick search..."),
      h.kbd.class("shrink-0 font-sans text-xs text-kumo-subtle").children("⌘K"),
    );

/**
 * The nav tree. Breadcrumbs are derived from this, so the trail can never drift
 * out of sync with the sidebar — selecting a leaf yields its full ancestry.
 */
const NAV_TREE: ReadonlyArray<{
  readonly group: string | null;
  readonly items: ReadonlyArray<NavNode>;
}> = [
  {
    group: null,
    items: [
      { label: "Account home", icon: HouseIcon },
      { label: "Recents", icon: ClockCounterClockwiseIcon },
      { label: "Domains", icon: GlobeIcon },
    ],
  },
  {
    group: "Observe",
    items: [
      {
        label: "Investigate",
        icon: FileMagnifyingGlassIcon,
        children: [
          { label: "Log Explorer" },
          { label: "Trace", badge: "Beta" },
          { label: "Logpush" },
        ],
      },
      {
        label: "Analytics",
        icon: ChartPieIcon,
        children: [
          { label: "Dashboards", badge: "New" },
          { label: "Account analytics" },
          { label: "Web analytics" },
        ],
      },
    ],
  },
  {
    group: "Build",
    items: [
      {
        label: "Compute",
        icon: CodeIcon,
        children: [
          { label: "Workers & Pages" },
          { label: "Observability" },
          { label: "Workers for Platforms" },
          { label: "Containers" },
          { label: "Durable Objects" },
          { label: "Queues" },
          { label: "Workflows" },
          { label: "Browser Run" },
          { label: "VPC", badge: "Beta" },
        ],
      },
      {
        label: "Storage & Databases",
        icon: DatabaseIcon,
        children: [
          { label: "R2 Object Storage" },
          { label: "KV" },
          { label: "D1 SQL Database" },
          { label: "Hyperdrive" },
        ],
      },
    ],
  },
  {
    group: "Secure",
    items: [
      {
        label: "Access",
        icon: LockIcon,
        children: [{ label: "Applications" }, { label: "Service Auth" }],
      },
      { label: "WAF", icon: ShieldCheckIcon },
    ],
  },
];

const NavMessage = UiSchema.TaggedEnum({
  Selected: { path: Schema.Array(Schema.String) },
  Resized: { width: Schema.Number },
});

/**
 * Renders a nav subtree. Branches are collapsible and auto-open when they are
 * on the selected path; leaves select and close the nav.
 */
const NavSubtree = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  nodes: ReadonlyArray<NavNode>,
  path: ReadonlyArray<string>,
  selected: ReadonlyArray<string>,
): any =>
  Sidebar.MenuSub(h, {
    children: nodes.map((node) => {
      const nodePath = [...path, node.label];
      const onSelectedPath = nodePath.every((p, i) => selected[i] === p);
      if (!node.children) {
        return Sidebar.MenuSubItem(h, {
          children: Sidebar.MenuSubButton(h, {
            active: onSelectedPath && selected.length === nodePath.length,
            onClick: NavMessage.Selected({ path: nodePath }) as M,
            part: sidebar.closeMobile,
            children: [node.label, node.badge ? NavBadge(h, node.badge) : null],
          }),
        });
      }
      const branch = node.children;
      return Sidebar.MenuSubItem(h, {
        children: Sidebar.Collapsible(h, sidebar, {
          defaultOpen: onSelectedPath,
          children: (collapse) => [
            Sidebar.CollapsibleTrigger(h, collapse, {
              render: Sidebar.MenuSubButton(h, {
                children: [node.label, Sidebar.MenuChevron(h, collapse)],
              }),
            }),
            Sidebar.CollapsibleContent(h, collapse, {
              children: NavSubtree(h, sidebar, branch, nodePath, selected),
            }),
          ],
        }),
      });
    }),
  });

/** Closes the mobile nav after a leaf is chosen, mirroring real navigation. */
const NavTree = <M>(
  h: Html.H<M>,
  sidebar: SidebarParts,
  selected: ReadonlyArray<string>,
) =>
  NAV_TREE.map(({ group, items }) =>
    Sidebar.Group(h, {
      children: [
        group ? Sidebar.GroupLabel(h, { children: group }) : null,
        Sidebar.Menu(h, {
          children: items.map((node) => {
            const nodePath = [node.label];
            const onSelectedPath = selected[0] === node.label;
            if (!node.children) {
              return Sidebar.MenuButton(h, sidebar, {
                icon: node.icon,
                active: onSelectedPath && selected.length === 1,
                onClick: NavMessage.Selected({ path: nodePath }) as M,
                part: sidebar.closeMobile,
                children: node.label,
              });
            }
            const branch = node.children;
            return Sidebar.MenuItem(h, {
              children: Sidebar.Collapsible(h, sidebar, {
                defaultOpen: onSelectedPath,
                children: (collapse) => [
                  Sidebar.CollapsibleTrigger(h, collapse, {
                    render: Sidebar.MenuButton(h, sidebar, {
                      icon: node.icon,
                      children: [node.label, Sidebar.MenuChevron(h, collapse)],
                    }),
                  }),
                  Sidebar.CollapsibleContent(h, collapse, {
                    children: NavSubtree(
                      h,
                      sidebar,
                      branch,
                      nodePath,
                      selected,
                    ),
                  }),
                ],
              }),
            });
          }),
        }),
      ],
    }),
  );

const trailOf = <M>(h: Html.H<M>, selected: ReadonlyArray<string>) => {
  // Ancestors collapse, leaf is current.
  const ancestors = selected.slice(0, -1);
  const current = selected[selected.length - 1];
  return Breadcrumbs(h, {
    size: "sm",
    children: [
      ...ancestors.flatMap((label) => [
        Breadcrumbs.Link(h, { href: "#", children: label }),
        Breadcrumbs.Separator(h),
      ]),
      Breadcrumbs.Current(h, { children: current }),
    ],
  });
};

const SidebarFullScreenMobile = Html.component({
  name: "SidebarFullScreenMobileDemo",
  model: Schema.Struct({
    selected: Schema.Array(Schema.String),
    width: Schema.Number,
  }),
  message: NavMessage,
}).make({
  // Deep default selection, so the trail starts in a realistic overflow state.
  // Narrower than the demo box, so overflow collapsing is visible without
  // needing to resize the browser.
  init: () => ({ selected: ["Analytics", "Account analytics"], width: 390 }),
  update: {
    Selected: ($, { path }) => $.evolve({ selected: path }),
    Resized: ($, { width }) => $.evolve({ width }),
  },
  view: (h, { selected, width }) => {
    const current = selected[selected.length - 1];
    return h.div.class("flex flex-col gap-3").children(
      // Width control — stands in for resizing a real phone viewport.
      h.label
        .class("flex items-center gap-3 text-sm text-kumo-subtle")
        .children(
          h.span.class("shrink-0").children("Viewport"),
          h.input
            .attrs({
              type: "range",
              min: "280",
              max: "720",
              value: String(width),
            })
            .on("input", ({ value }) =>
              NavMessage.Resized({ width: Number(value) }),
            )
            .class("flex-1 cursor-pointer"),
          h.span
            .class("w-14 shrink-0 text-right tabular-nums")
            .children(String(width), "px"),
        ),
      h.div
        .class(
          "relative h-[540px] overflow-hidden rounded-lg border border-kumo-line bg-kumo-base",
        )
        .style({ width: `${width}px` })
        .children(
          Sidebar.Provider(h, {
            contained: true,
            mobileBreakpoint: 9999,
            className: "h-full",
            children: (sidebar) => [
              Sidebar(h, sidebar, {
                fullScreenOnMobile: true,
                children: [
                  // Single row: avatar, then the trail takes the rest of the width.
                  Sidebar.Header(h, {
                    className: "gap-2 px-3.5",
                    children: [
                      CompactAccountSwitcher(h, {}),
                      h.div
                        .class("min-w-0 flex-1")
                        .children(trailOf(h, selected)),
                      Sidebar.Close(h, sidebar),
                    ],
                  }),
                  Sidebar.Content(h, {
                    children: [
                      h.div.class("pt-1 pb-2").children(QuickSearch(h)),
                      ...NavTree(h, sidebar, selected),
                    ],
                  }),
                ],
              }),
              h.div
                .class("flex min-w-0 flex-1 flex-col")
                .children(
                  h.header
                    .class(
                      "flex h-12 shrink-0 items-center gap-2 border-b border-kumo-line px-3",
                    )
                    .children(
                      Sidebar.Trigger(h, sidebar),
                      h.div
                        .class("min-w-0 flex-1")
                        .children(trailOf(h, selected)),
                    ),
                  DemoMain(
                    h,
                    h.p.class("text-kumo-default").children(current ?? ""),
                    h.p
                      .class("text-sm text-kumo-subtle")
                      .children(
                        "Drill into the nav — the trail is derived from the tree, so it always matches where you are.",
                      ),
                  ),
                ),
            ],
          }),
        ),
    );
  },
});

/**
 * Full-screen mobile nav. The sheet covers the viewport instead of leaving a
 * sliver of the page behind; the current route is carried by breadcrumbs.
 */
export const SidebarFullScreenMobileDemo = <M>(h: Html.H<M>) =>
  SidebarFullScreenMobile(h, {});
