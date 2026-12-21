// Port of kumo-docs-astro/src/pages/components/sidebar.astro (by hand: it is
// an .astro page, not MDX).
import type { Html } from "effect/ui/html";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  SidebarAutoScrollDemo,
  SidebarBasicDemo,
  SidebarFullDemo,
  SidebarFullScreenMobileDemo,
  SidebarLoadingDemo,
  SidebarMobileDemo,
  SidebarPeekingDemo,
  SidebarResizableDemo,
  SidebarRightDemo,
  SidebarScrollToItemDemo,
  SidebarSlidingViewsDemo,
  SidebarToggleDemo,
  SidebarTransitionCompleteDemo,
} from "../../demos/SidebarDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectOnly, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

/**
 * A `<p>` from the .astro page; `code` spans become its inline
 * `<code class="rounded bg-kumo-control …">`. Line breaks in the source are
 * already collapsed as Astro collapses them.
 */
const prose = <M>(h: Html.H<M>, text: string) =>
  h.p.children(
    ...text
      .split("`")
      .map((part, i) =>
        i % 2 === 1
          ? h.code
              .class("rounded bg-kumo-control px-1 py-0.5 text-xs")
              .children(part)
          : part,
      )
      .filter((part) => part !== ""),
  );

// Heading.astro appends `class` to its own without merging, so a heading
// with extra classes keeps both `mb-4` and `mb-2`.
const levelClass = {
  h2: "group relative scroll-mt-24 mb-4 text-2xl font-semibold",
  h3: "group relative scroll-mt-24 mb-4 text-xl font-semibold",
} as const;

const apiHeading = <M>(h: Html.H<M>, text: string) =>
  h.h3.class("mb-3 text-lg font-semibold font-mono").children(text);

export default definePage({
  slug: "sidebar",
  title: "Sidebar",
  description:
    "A composable sidebar navigation component with collapsible groups, icon-only mode, peeking, sliding views, and responsive mobile support.",
  sourceFile: "components/sidebar",
  astro: true,
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          key: "SidebarFullDemo-hero",
          code: effectCode(
            highlight(
              "ts",
              `Sidebar.Provider(h, {
  defaultOpen: true,
  children: (sidebar) => [
    Sidebar(h, sidebar, {
      children: Sidebar.Content(h, {
        children: Sidebar.Group(h, {
          children: [
            Sidebar.GroupLabel(h, { children: "Overview" }),
            Sidebar.Menu(h, {
              children: [
                Sidebar.MenuButton(h, sidebar, { icon: HouseIcon, active: true, children: "Home" }),
                Sidebar.MenuButton(h, sidebar, { icon: GlobeIcon, children: "Domains" }),
              ],
            }),
          ],
        }),
      }),
    }),
  ],
});`,
            ),
          ),
          children: [SidebarFullDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel").attr("class", `${levelClass.h3} mb-2 text-lg`),
        CodeBlock(h, {
          code: effectCode(
            highlight("ts", `import { Sidebar } from "@kumo-effect/kumo";`),
          ),
        }),
        h.h3.class("mt-4 mb-2 text-lg font-semibold").children("Granular"),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Sidebar } from "@kumo-effect/kumo";`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        prose(
          h,
          "At minimum you need `Provider`,`Sidebar`,`Content` (scrollable area),`Menu`, and`MenuButton`. Add `Header` /`Footer` to pin content above or below the scroll area. Use `Group` +`GroupLabel` to organize sections.",
        ),
        CodeBlock(h, {
          code: effectCode(
            highlight(
              "ts",
              `import { Sidebar } from "@kumo-effect/kumo";
import { CodeIcon, HouseIcon } from "@kumo-effect/kumo/icons";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export const AppLayout = <M>(h: Html.H<M>, children: View.Children<M>) =>
  Sidebar.Provider(h, {
    defaultOpen: true,
    // The Provider hands its parts to this function, like React's useSidebar().
    children: (sidebar) => [
      Sidebar(h, sidebar, {
        children: [
          Sidebar.Content(h, {
            children: Sidebar.Group(h, {
              children: [
                Sidebar.GroupLabel(h, { children: "Navigation" }),
                Sidebar.Menu(h, {
                  children: [
                    Sidebar.MenuButton(h, sidebar, { icon: HouseIcon, active: true, children: "Home" }),
                    // MenuItem only needed to wrap Collapsible
                    Sidebar.MenuItem(h, {
                      children: Sidebar.Collapsible(h, sidebar, {
                        key: "compute",
                        children: (compute) => [
                          Sidebar.CollapsibleTrigger(h, compute, {
                            render: Sidebar.MenuButton(h, sidebar, {
                              icon: CodeIcon,
                              children: ["Compute", Sidebar.MenuChevron(h, compute)],
                            }),
                          }),
                          Sidebar.CollapsibleContent(h, compute, {
                            children: Sidebar.MenuSub(h, {
                              children: Sidebar.MenuSubButton(h, { children: "Workers" }),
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
          Sidebar.Footer(h, { children: Sidebar.Trigger(h, sidebar) }),
        ],
      }),
      h.div.class("flex-1").children(children),
    ],
  });`,
            ),
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Examples").attr("class", `${levelClass.h2} mb-6`),
        h.div.class("space-y-8").children(
          h.div.children(
            d.h3("Basic"),
            prose(
              h,
              "The minimum viable sidebar: just groups, menu buttons, and collapsible sub-menus. No header or footer.`MenuButton` and `MenuSubButton` auto-wrap in `<li>` — no `MenuItem` / `MenuSubItem` needed.",
            ),
            ComponentExample(h, {
              key: "SidebarBasicDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.Provider(h, {
  defaultOpen: true,
  children: (sidebar) => [
    Sidebar(h, sidebar, {
      children: Sidebar.Content(h, {
        children: Sidebar.Group(h, {
          children: [
            Sidebar.GroupLabel(h, { children: "Overview" }),
            Sidebar.Menu(h, {
              children: [
                Sidebar.MenuButton(h, sidebar, { icon: HouseIcon, active: true, children: "Home" }),
                Sidebar.MenuButton(h, sidebar, { icon: ChartBarIcon, children: "Analytics" }),
              ],
            }),
          ],
        }),
      }),
    }),
  ],
});`,
                ),
              ),
              children: [SidebarBasicDemo(h)],
            }),
          ),

          h.div.children(
            d.h3(
              "Toggle & Collapsed State",
              undefined,
              "toggle-collapsed-state",
            ),
            effectOnly(
              prose(
                h,
                "Use `Sidebar.Trigger` in the footer, or the Provider's `sidebar.toggle` part on your own button. For full control, pass `open` and `onOpenChange`. Pass `tooltip` to show labels on hover when collapsed.",
              ),
            ),
            ComponentExample(h, {
              key: "SidebarToggleDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.MenuButton(h, sidebar, {
  icon: HouseIcon,
  tooltip: "Home",
  active: true,
  children: "Home",
});

Sidebar.Footer(h, { children: Sidebar.Trigger(h, sidebar) });

// Or on your own button, inside the Provider's children function:
sidebar
  .toggle(h.button.attr("type", "button"))
  .children(sidebar.state === "expanded" ? "Collapse" : "Expand");`,
                ),
              ),
              children: [SidebarToggleDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Loading"),
            prose(
              h,
              "`Sidebar.Loading` shows nav-item-shaped skeleton rows in place of the nav content while routes and permissions resolve. When collapsed only the icon squares remain. Honours reduced-motion.",
            ),
            ComponentExample(h, {
              key: "SidebarLoadingDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar(h, sidebar, {
  children: [
    Sidebar.Header(h, { children: "…" }),
    model.loading ? Sidebar.Loading(h) : Sidebar.Content(h, { children: "…" }),
    Sidebar.Footer(h, { children: "…" }),
  ],
});`,
                ),
              ),
              children: [SidebarLoadingDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Resizable"),
            prose(
              h,
              "Drag the edge to resize. Dragging below `minWidth` collapses; dragging outward from collapsed expands. The resize handle is keyboard accessible: use arrow keys, Home, and End.",
            ),
            ComponentExample(h, {
              key: "SidebarResizableDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.Provider(h, {
  defaultOpen: true,
  resizable: true,
  defaultWidth: 240,
  minWidth: 180,
  maxWidth: 400,
  children: (sidebar) => [
    Sidebar(h, sidebar, {
      children: [
        Sidebar.Content(h, { children: "..." }),
        Sidebar.ResizeHandle(h, sidebar),
      ],
    }),
  ],
});`,
                ),
              ),
              children: [SidebarResizableDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Right Side"),
            prose(
              h,
              'Use `side="right"` for a sidebar on the right edge. Place `<main>` before `<Sidebar>` in the DOM.',
            ),
            ComponentExample(h, {
              key: "SidebarRightDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.Provider(h, {
  defaultOpen: true,
  side: "right",
  children: (sidebar) => [
    h.main.class("flex-1").children("..."),
    Sidebar(h, sidebar, {
      children: Sidebar.Content(h, {
        children: Sidebar.Group(h, {
          children: [
            Sidebar.GroupLabel(h, { children: "Details" }),
            Sidebar.Menu(h, {
              children: [
                Sidebar.MenuButton(h, sidebar, { icon: GearIcon, active: true, children: "Properties" }),
                Sidebar.MenuButton(h, sidebar, { icon: ChartBarIcon, children: "Metrics" }),
              ],
            }),
          ],
        }),
      }),
    }),
  ],
});`,
                ),
              ),
              children: [SidebarRightDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Peeking"),
            prose(
              h,
              'Set `peekable` on the Provider. When the sidebar is collapsed, hovering or focusing it temporarily expands it. Moving away collapses it back. The `data-state` attribute will be `"peeking"` during the peek.',
            ),
            ComponentExample(h, {
              key: "SidebarPeekingDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.Provider(h, {
  defaultOpen: true,
  peekable: true,
  children: (sidebar) => [
    Sidebar(h, sidebar, {
      children: [
        Sidebar.Content(h, { children: "..." }),
        Sidebar.Footer(h, { children: Sidebar.Trigger(h, sidebar) }),
      ],
    }),
    // Read peeking state from the parts:
    // sidebar.state: "expanded" | "collapsed" | "peeking"
    h.main.children("State: ", sidebar.state, sidebar.isPeeking ? " (peeking)" : ""),
  ],
});`,
                ),
              ),
              children: [SidebarPeekingDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Auto Scroll"),
            prose(
              h,
              "Use `autoScrollOnOpen` on long collapsible sections to keep newly revealed content in view. This is useful when a group near the bottom of a scrollable sidebar expands below the visible area.",
            ),
            ComponentExample(h, {
              key: "SidebarAutoScrollDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.Collapsible(h, sidebar, {
  key: "workers",
  autoScrollOnOpen: true,
  children: (workers) => [
    Sidebar.CollapsibleTrigger(h, workers, {
      render: Sidebar.MenuButton(h, sidebar, {
        icon: CodeIcon,
        children: ["Workers", Sidebar.MenuChevron(h, workers)],
      }),
    }),
    Sidebar.CollapsibleContent(h, workers, {
      children: Sidebar.MenuSub(h, { children: "..." }),
    }),
  ],
});`,
                ),
              ),
              children: [SidebarAutoScrollDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Transition Completion"),
            effectOnly(
              prose(
                h,
                "Use `onOpenChangeComplete` when work must wait for a sidebar or collapsible transition to settle, such as measuring layout or scrolling newly revealed content. It receives the completed open state and returns a message, also when reduced motion disables the transition. A `Sidebar.Collapsible` also completes when the sidebar or mobile drawer shows or hides an open section, so the message always matches what the user sees.",
              ),
            ),
            ComponentExample(h, {
              key: "SidebarTransitionCompleteDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `const Message = UiSchema.TaggedEnum({
  Completed: { completion: Schema.String },
});

// In the component's view, with model.completion shown in the main area:
Sidebar.Provider(h, {
  defaultOpen: true,
  onOpenChangeComplete: (open) =>
    Message.Completed({ completion: "Sidebar " + (open ? "opened." : "collapsed.") }),
  children: (sidebar) => [
    Sidebar(h, sidebar, {
      children: [
        Sidebar.Content(h, {
          children: Sidebar.Menu(h, {
            children: Sidebar.MenuItem(h, {
              children: Sidebar.Collapsible(h, sidebar, {
                key: "compute",
                onOpenChangeComplete: (open) =>
                  Message.Completed({
                    completion: "Compute section " + (open ? "opened." : "collapsed."),
                  }),
                children: (compute) => [
                  Sidebar.CollapsibleTrigger(h, compute, {
                    render: Sidebar.MenuButton(h, sidebar, { children: "Compute" }),
                  }),
                  Sidebar.CollapsibleContent(h, compute, { children: "..." }),
                ],
              }),
            }),
          }),
        }),
        Sidebar.Footer(h, { children: Sidebar.Trigger(h, sidebar) }),
      ],
    }),
  ],
});`,
                ),
              ),
              children: [SidebarTransitionCompleteDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Scroll to Item"),
            effectOnly(
              prose(
                h,
                'Tag nav items with `itemId`, then call `scrollSidebarToItem(root, id, options)` from a `Command` to bring one into view. `root` is the document or any element around the sidebar. Use `scrollSidebarItemIntoView(root, id, options)` to preserve the current position when the item is already fully visible.`align` is `"start"`, `"center"`, `"end"`, or `"auto"` (default — no-op if visible). `behavior` defaults to `"auto"` (instant) so cross-app landings don\'t animate on entry; pass `"smooth"` for in-app "jump to section" flows. Honors `prefers-reduced-motion`. Works with `Sidebar.SlidingViews`: the item is found by its `data-sidebar-item-id` under `root`, and only mounted items can be scrolled to.',
              ),
            ),
            prose(
              h,
              "`itemId` works in both usage patterns: on `Sidebar.MenuButton` directly (the common case, which auto-wraps in a `<li>`), or on `Sidebar.MenuItem` when you wrap a `Collapsible`. If you put `itemId` on a `MenuButton` nested inside a `MenuItem`, it still works — the button itself becomes the scroll target.",
            ),
            ComponentExample(h, {
              key: "SidebarScrollToItemDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.MenuButton(h, sidebar, {
  itemId: "zero-trust",
  href: "/zt",
  children: "Zero Trust",
});

// elsewhere: a Command your update runs
const ScrollToItem = Command.make(
  "ScrollToItem",
  { args: { id: Schema.String } },
  ({ id }) =>
    Effect.sync(() =>
      scrollSidebarToItem(document, id, { align: "center", behavior: "smooth" }),
    ),
);
// update: $.run(ScrollToItem.make({ id: "zero-trust" }).pipe(Command.asNoop))`,
                ),
              ),
              children: [SidebarScrollToItemDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Sliding Views"),
            prose(
              h,
              "Use `Sidebar.SlidingViews` and `Sidebar.SlidingView`for animated horizontal transitions between navigation surfaces (e.g., account ↔ zone). Inactive views are automatically marked with `aria-hidden` and `inert`. Animation respects `prefers-reduced-motion`.",
            ),
            ComponentExample(h, {
              key: "SidebarSlidingViewsDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `// model.surface: "account" | "zone", changed by a message

Sidebar.SlidingViews(h, {
  activeKey: model.surface,
  direction: "left",
  children: [
    Sidebar.SlidingView(h, {
      value: "account",
      children: Sidebar.Content(h, { children: "...account nav..." }),
    }),
    Sidebar.SlidingView(h, {
      value: "zone",
      children: Sidebar.Content(h, { children: "...zone nav..." }),
    }),
  ],
});`,
                ),
              ),
              children: [SidebarSlidingViewsDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Full Example"),
            prose(
              h,
              "Kitchen sink showcasing every subcomponent: header with account switcher, groups with labels, collapsible sections with nested expandable, badges, sliding views, and a footer trigger.",
            ),
            ComponentExample(h, {
              key: "SidebarFullDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar(h, sidebar, {
  children: [
    Sidebar.Header(h, { children: AccountSwitcher(h, {}) }),
    Sidebar.Content(h, {
      children: [
        Sidebar.Group(h, {
          children: Sidebar.Menu(h, {
            children: Sidebar.MenuButton(h, sidebar, { icon: HouseIcon, active: true, children: "Home" }),
          }),
        }),
        Sidebar.Group(h, {
          children: [
            Sidebar.GroupLabel(h, { children: "Build" }),
            Sidebar.Menu(h, {
              children: Sidebar.MenuItem(h, {
                children: Sidebar.Collapsible(h, sidebar, {
                  key: "compute",
                  defaultOpen: true,
                  children: (compute) => [
                    Sidebar.CollapsibleTrigger(h, compute, {
                      render: Sidebar.MenuButton(h, sidebar, {
                        icon: CodeIcon,
                        children: ["Compute", Sidebar.MenuChevron(h, compute)],
                      }),
                    }),
                    Sidebar.CollapsibleContent(h, compute, {
                      children: Sidebar.MenuSub(h, {
                        children: Sidebar.MenuSubButton(h, {
                          children: ["Containers", Sidebar.MenuBadge(h, { children: "Beta" })],
                        }),
                      }),
                    }),
                  ],
                }),
              }),
            }),
          ],
        }),
      ],
    }),
    Sidebar.Footer(h, { children: Sidebar.Trigger(h, sidebar) }),
  ],
});`,
                ),
              ),
              children: [SidebarFullDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Mobile"),
            prose(
              h,
              "On narrow viewports the sidebar renders as a navigation drawer. Use `mobileBreakpoint` to control the threshold. The drawer uses `inert` and `aria-hidden` while closed, moves focus in on open, and supports Escape-to-close. This demo forces mobile mode via a high breakpoint.",
            ),
            ComponentExample(h, {
              key: "SidebarMobileDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.Provider(h, {
  mobileBreakpoint: 9999,
  children: (sidebar) => [
    Sidebar(h, sidebar, {
      children: Sidebar.Content(h, { children: "..." }),
    }),
  ],
});`,
                ),
              ),
              children: [SidebarMobileDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Full-screen mobile"),
            prose(
              h,
              "Pass `fullScreenOnMobile` to have the drawer cover the whole viewport instead of leaving a sliver of the page visible. Nav items get comfortable touch targets, and the backdrop is suppressed since nothing shows behind the sheet. Add `Sidebar.Close` inside the header so the sheet can be dismissed from within the nav. Pair it with breadcrumbs in the page header so the current route stays visible once the nav is closed.",
            ),
            ComponentExample(h, {
              key: "SidebarFullScreenMobileDemo",
              code: effectCode(
                highlight(
                  "ts",
                  `Sidebar.Provider(h, {
  mobileBreakpoint: 9999,
  children: (sidebar) => [
    Sidebar(h, sidebar, {
      fullScreenOnMobile: true,
      children: [
        Sidebar.Header(h, { children: Sidebar.Close(h, sidebar) }),
        Sidebar.Content(h, { children: "..." }),
      ],
    }),

    h.header.children(
      Sidebar.Trigger(h, sidebar),
      Breadcrumbs(h, {
        size: "sm",
        children: [
          Breadcrumbs.Link(h, { href: "/", children: "Company" }),
          Breadcrumbs.Separator(h),
          Breadcrumbs.Current(h, { children: "Analytics" }),
        ],
      }),
    ),
  ],
});`,
                ),
              ),
              children: [SidebarFullScreenMobileDemo(h)],
            }),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference").attr("class", `${levelClass.h2} mb-6`),
        h.div.class("space-y-8").children(
          h.div.children(
            apiHeading(h, "Sidebar"),
            prose(
              h,
              "The main sidebar container. Renders as `<aside>` on desktop and a navigation drawer on mobile.",
            ),
            PropsTable(h, {
              component: "Sidebar",
              effect: effectProps("Sidebar"),
            }),
          ),
          h.div.children(
            apiHeading(h, "Sidebar.Provider"),
            effectOnly(
              prose(
                h,
                "Component holding the expand/collapse, mobile, peek and resize state. `children` is a function of the sidebar's parts, which `Sidebar`, `MenuButton`, `Trigger`, `Close`, `Rail`, `ResizeHandle` and `Collapsible` take as their second argument.",
              ),
            ),
            PropsTable(h, {
              component: "Sidebar.Provider",
              effect: effectProps("Sidebar.Provider"),
            }),
          ),
          h.div.children(
            apiHeading(h, "Sidebar.Content"),
            prose(
              h,
              "Scrollable middle section (`flex-1 overflow-y-auto`). Use `Header` / `Footer` to pin content above or below this scroll area.",
            ),
          ),
          h.div.children(
            apiHeading(h, "Sidebar.MenuButton"),
            prose(
              h,
              "Primary interactive element. Supports icons, active state, links, and auto-tooltip when collapsed. Auto-wraps in `<li>` — no `MenuItem` wrapper needed unless wrapping a `Collapsible`.",
            ),
            PropsTable(h, {
              component: "Sidebar.MenuButton",
              effect: effectProps("Sidebar.MenuButton"),
            }),
          ),
          h.div.children(
            apiHeading(h, "Sidebar.MenuSubButton"),
            prose(
              h,
              "Button inside a sub-menu for nested navigation. Auto-wraps in `<li>` — no `MenuSubItem` wrapper needed.",
            ),
            PropsTable(h, {
              component: "Sidebar.MenuSubButton",
              effect: effectProps("Sidebar.MenuSubButton"),
            }),
          ),
        ),
      ]),
    ];
  },
});
