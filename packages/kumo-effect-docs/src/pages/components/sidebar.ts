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
import { effectCode, highlight } from "../../lib/highlight.ts";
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
          code: highlight(
            "tsx",
            `<Sidebar.Provider defaultOpen>
  <Sidebar>
    <Sidebar.Content>
      <Sidebar.Group>
        <Sidebar.GroupLabel>Overview</Sidebar.GroupLabel>
        <Sidebar.Menu>
          <Sidebar.MenuButton icon={HouseIcon} active>Home</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={GlobeIcon}>Domains</Sidebar.MenuButton>
        </Sidebar.Menu>
      </Sidebar.Group>
    </Sidebar.Content>
  </Sidebar>
</Sidebar.Provider>`,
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
          code: highlight(
            "tsx",
            `import { Sidebar } from "@cloudflare/kumo";
import { HouseIcon, CodeIcon, GearIcon } from "@phosphor-icons/react";

function AppLayout({ children }) {
  return (
    <Sidebar.Provider defaultOpen>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Navigation</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuButton icon={HouseIcon} active>Home</Sidebar.MenuButton>
              {/* MenuItem only needed to wrap Collapsible */}
              <Sidebar.MenuItem>
                <Sidebar.Collapsible>
                  <Sidebar.CollapsibleTrigger
                    render={
                      <Sidebar.MenuButton icon={CodeIcon}>
                        Compute <Sidebar.MenuChevron />
                      </Sidebar.MenuButton>
                    }
                  />
                  <Sidebar.CollapsibleContent>
                    <Sidebar.MenuSub>
                      <Sidebar.MenuSubButton>Workers</Sidebar.MenuSubButton>
                    </Sidebar.MenuSub>
                  </Sidebar.CollapsibleContent>
                </Sidebar.Collapsible>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer>
          <Sidebar.Trigger />
        </Sidebar.Footer>
      </Sidebar>
      <div className="flex-1">{children}</div>
    </Sidebar.Provider>
  );
}`,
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
              code: highlight(
                "tsx",
                `<Sidebar.Provider defaultOpen>
  <Sidebar>
    <Sidebar.Content>
      <Sidebar.Group>
        <Sidebar.GroupLabel>Overview</Sidebar.GroupLabel>
        <Sidebar.Menu>
          <Sidebar.MenuButton icon={HouseIcon} active>Home</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={ChartBarIcon}>Analytics</Sidebar.MenuButton>
        </Sidebar.Menu>
      </Sidebar.Group>
    </Sidebar.Content>
  </Sidebar>
</Sidebar.Provider>`,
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
            prose(
              h,
              "Use `Sidebar.Trigger` in the footer or `useSidebar().toggleSidebar` programmatically. Pass `tooltip` to show labels on hover when collapsed.",
            ),
            ComponentExample(h, {
              key: "SidebarToggleDemo",
              code: highlight(
                "tsx",
                `<Sidebar.MenuButton icon={HouseIcon} tooltip="Home" active>
  Home
</Sidebar.MenuButton>

<Sidebar.Footer>
  <Sidebar.Trigger />
</Sidebar.Footer>

// Or programmatically:
const { toggleSidebar } = useSidebar();`,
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
              code: highlight(
                "tsx",
                `<Sidebar>
  <Sidebar.Header>…</Sidebar.Header>
  {isLoading ? (
    <Sidebar.Loading />
  ) : (
    <Sidebar.Content>…</Sidebar.Content>
  )}
  <Sidebar.Footer>…</Sidebar.Footer>
</Sidebar>`,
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
              code: highlight(
                "tsx",
                `<Sidebar.Provider defaultOpen resizable defaultWidth={240} minWidth={180} maxWidth={400}>
  <Sidebar>
    <Sidebar.Content>...</Sidebar.Content>
    <Sidebar.ResizeHandle />
  </Sidebar>
</Sidebar.Provider>`,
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
              code: highlight(
                "tsx",
                `<Sidebar.Provider defaultOpen side="right">
  <main className="flex-1">...</main>
  <Sidebar>
    <Sidebar.Content>
      <Sidebar.Group>
        <Sidebar.GroupLabel>Details</Sidebar.GroupLabel>
        <Sidebar.Menu>
          <Sidebar.MenuButton icon={GearIcon} active>Properties</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={ChartBarIcon}>Metrics</Sidebar.MenuButton>
        </Sidebar.Menu>
      </Sidebar.Group>
    </Sidebar.Content>
  </Sidebar>
</Sidebar.Provider>`,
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
              code: highlight(
                "tsx",
                `<Sidebar.Provider defaultOpen peekable>
  <Sidebar>
    <Sidebar.Content>...</Sidebar.Content>
    <Sidebar.Footer>
      <Sidebar.Trigger />
    </Sidebar.Footer>
  </Sidebar>
</Sidebar.Provider>

// Read peeking state:
const { state, isPeeking } = useSidebar();
// state: "expanded" | "collapsed" | "peeking"`,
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
              code: highlight(
                "tsx",
                `<Sidebar.Collapsible autoScrollOnOpen>
  <Sidebar.CollapsibleTrigger
    render={
      <Sidebar.MenuButton icon={CodeIcon}>
        Workers <Sidebar.MenuChevron />
      </Sidebar.MenuButton>
    }
  />
  <Sidebar.CollapsibleContent>
    <Sidebar.MenuSub>...</Sidebar.MenuSub>
  </Sidebar.CollapsibleContent>
</Sidebar.Collapsible>`,
              ),
              children: [SidebarAutoScrollDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Transition Completion"),
            prose(
              h,
              "Use `onOpenChangeComplete` when work must wait for a sidebar or collapsible transition to settle, such as measuring layout or scrolling newly revealed content. The callback receives the completed open state and also runs when reduced motion disables the transition. A `Sidebar.Collapsible` also completes when the sidebar or mobile drawer shows or hides an open section, so the callback always matches what the user sees.",
            ),
            ComponentExample(h, {
              key: "SidebarTransitionCompleteDemo",
              code: highlight(
                "tsx",
                `const [completion, setCompletion] = useState("");

<Sidebar.Provider
  defaultOpen
  onOpenChangeComplete={(open) => {
    setCompletion("Sidebar " + (open ? "opened." : "collapsed."));
  }}
>
  <Sidebar>
    <Sidebar.Content>
      <Sidebar.Menu>
        <Sidebar.MenuItem>
          <Sidebar.Collapsible
            onOpenChangeComplete={(open) => {
              setCompletion(
                "Compute section " + (open ? "opened." : "collapsed."),
              );
            }}
          >
            <Sidebar.CollapsibleTrigger render={<Sidebar.MenuButton>Compute</Sidebar.MenuButton>} />
            <Sidebar.CollapsibleContent>...</Sidebar.CollapsibleContent>
          </Sidebar.Collapsible>
        </Sidebar.MenuItem>
      </Sidebar.Menu>
    </Sidebar.Content>
    <Sidebar.Footer><Sidebar.Trigger /></Sidebar.Footer>
  </Sidebar>
</Sidebar.Provider>`,
              ),
              children: [SidebarTransitionCompleteDemo(h)],
            }),
          ),

          h.div.children(
            d.h3("Scroll to Item"),
            prose(
              h,
              'Tag nav items with `itemId`, then call `useSidebar().scrollToItem(id, options)` to bring one into view. Use `scrollItemIntoView(id, options)` to preserve the current position when the item is already fully visible.`align` is `"start"`, `"center"`, `"end"`, or `"auto"` (default — no-op if visible). `behavior` defaults to `"auto"` (instant) so cross-app landings don\'t animate on entry; pass `"smooth"` for in-app "jump to section" flows. Honors `prefers-reduced-motion`. Works correctly with `Sidebar.SlidingViews` — items are resolved from a per-provider registry, not a DOM query.',
            ),
            prose(
              h,
              "`itemId` works in both usage patterns: on `Sidebar.MenuButton` directly (the common case, which auto-wraps in a `<li>`), or on `Sidebar.MenuItem` when you wrap a `Collapsible`. If you put `itemId` on a `MenuButton` nested inside a `MenuItem`, it still works — the button itself becomes the scroll target.",
            ),
            ComponentExample(h, {
              key: "SidebarScrollToItemDemo",
              code: highlight(
                "tsx",
                `<Sidebar.MenuButton itemId="zero-trust" href="/zt">
  Zero Trust
</Sidebar.MenuButton>

// elsewhere:
const { scrollToItem } = useSidebar();
scrollToItem("zero-trust", { align: "center", behavior: "smooth" });`,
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
              code: highlight(
                "tsx",
                `const [surface, setSurface] = useState("account");

<Sidebar.SlidingViews activeKey={surface} direction="left">
  <Sidebar.SlidingView value="account">
    <Sidebar.Content>...account nav...</Sidebar.Content>
  </Sidebar.SlidingView>
  <Sidebar.SlidingView value="zone">
    <Sidebar.Content>...zone nav...</Sidebar.Content>
  </Sidebar.SlidingView>
</Sidebar.SlidingViews>`,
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
              code: highlight(
                "tsx",
                `<Sidebar>
  <Sidebar.Header>
    <AccountSwitcher />
  </Sidebar.Header>
  <Sidebar.Content>
    <Sidebar.Group>
      <Sidebar.Menu>
        <Sidebar.MenuButton icon={HouseIcon} active>Home</Sidebar.MenuButton>
      </Sidebar.Menu>
    </Sidebar.Group>
    <Sidebar.Group>
      <Sidebar.GroupLabel>Build</Sidebar.GroupLabel>
      <Sidebar.Menu>
        <Sidebar.MenuItem>
          <Sidebar.Collapsible defaultOpen>
            <Sidebar.CollapsibleTrigger
              render={
                <Sidebar.MenuButton icon={CodeIcon}>
                  Compute <Sidebar.MenuChevron />
                </Sidebar.MenuButton>
              }
            />
            <Sidebar.CollapsibleContent>
              <Sidebar.MenuSub>
                <Sidebar.MenuSubButton>
                  Containers <Sidebar.MenuBadge>Beta</Sidebar.MenuBadge>
                </Sidebar.MenuSubButton>
              </Sidebar.MenuSub>
            </Sidebar.CollapsibleContent>
          </Sidebar.Collapsible>
        </Sidebar.MenuItem>
      </Sidebar.Menu>
    </Sidebar.Group>
  </Sidebar.Content>
  <Sidebar.Footer>
    <Sidebar.Trigger />
  </Sidebar.Footer>
</Sidebar>`,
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
              code: highlight(
                "tsx",
                `<Sidebar.Provider mobileBreakpoint={9999}>
  <Sidebar>
    <Sidebar.Content>...</Sidebar.Content>
  </Sidebar>
</Sidebar.Provider>`,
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
              code: highlight(
                "tsx",
                `<Sidebar.Provider mobileBreakpoint={9999}>
  <Sidebar fullScreenOnMobile>
    <Sidebar.Header>
      <Sidebar.Close />
    </Sidebar.Header>
    <Sidebar.Content>...</Sidebar.Content>
  </Sidebar>

  <header>
    <Sidebar.Trigger />
    <Breadcrumbs size="sm">
      <Breadcrumbs.Link href="/">Company</Breadcrumbs.Link>
      <Breadcrumbs.Separator />
      <Breadcrumbs.Current>Analytics</Breadcrumbs.Current>
    </Breadcrumbs>
  </header>
</Sidebar.Provider>`,
              ),
              children: [SidebarFullScreenMobileDemo(h)],
            }),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference").attr("class", `${levelClass.h2} mb-6`),
        h.div
          .class("space-y-8")
          .children(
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
              prose(
                h,
                "Context provider managing expand/collapse state and mobile detection.",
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
