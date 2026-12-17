// Port of kumo-docs-astro/src/pages/components/sidebar.astro.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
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
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "sidebar",
  title: "Sidebar",
  description:
    "A composable sidebar navigation component with collapsible groups, icon-only mode, peeking, sliding views, and responsive mobile support.",
  sourceFile: "components/sidebar",
  scrapedHeadings: true,
  content: (d) => {
    const { h } = d;
    // The `.astro` page's inline code.
    const c = (text: string) =>
      h.code
        .class("rounded bg-kumo-control px-1 py-0.5 text-xs")
        .children(text);
    return [
      ComponentSection(h, [
        ComponentExample(h, {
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
        d.h3("Barrel", "mb-2 text-lg"),
        CodeBlock(h, {
          code: highlight("tsx", `import { Sidebar } from "@cloudflare/kumo";`),
        }),
        h.h3.class("mt-4 mb-2 text-lg font-semibold").children("Granular"),
        CodeBlock(h, {
          code: highlight(
            "tsx",
            `import { Sidebar } from "@cloudflare/kumo/components/sidebar";`,
          ),
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        h.p.children(
          "At minimum you need ",
          c("Provider"),
          ",",
          c("Sidebar"),
          ",",
          c("Content"),
          " (scrollable area),",
          c("Menu"),
          ", and",
          c("MenuButton"),
          ". Add ",
          c("Header"),
          " /",
          c("Footer"),
          " to pin content above or below the scroll area. Use ",
          c("Group"),
          " +",
          c("GroupLabel"),
          " to organize sections.",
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
        d.h2("Examples", "mb-6"),
        h.div.class("space-y-8").children(
          h.div.children(
            d.h3("Basic"),
            h.p.children(
              "The minimum viable sidebar: just groups, menu buttons, and collapsible sub-menus. No header or footer.",
              c("MenuButton"),
              " and ",
              c("MenuSubButton"),
              " auto-wrap in ",
              c("<li>"),
              " — no ",
              c("MenuItem"),
              " / ",
              c("MenuSubItem"),
              " needed.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Use ",
              c("Sidebar.Trigger"),
              " in the footer or ",
              c("useSidebar().toggleSidebar"),
              " programmatically. Pass ",
              c("tooltip"),
              " to show labels on hover when collapsed.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              c("Sidebar.Loading"),
              " shows nav-item-shaped skeleton rows in place of the nav content while routes and permissions resolve. When collapsed only the icon squares remain. Honours reduced-motion.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Drag the edge to resize. Dragging below ",
              c("minWidth"),
              " collapses; dragging outward from collapsed expands. The resize handle is keyboard accessible: use arrow keys, Home, and End.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Use ",
              c('side="right"'),
              " for a sidebar on the right edge. Place ",
              c("<main>"),
              " before ",
              c("<Sidebar>"),
              " in the DOM.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Set ",
              c("peekable"),
              " on the Provider. When the sidebar is collapsed, hovering or focusing it temporarily expands it. Moving away collapses it back. The ",
              c("data-state"),
              " attribute will be ",
              c('"peeking"'),
              " during the peek.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Use ",
              c("autoScrollOnOpen"),
              " on long collapsible sections to keep newly revealed content in view. This is useful when a group near the bottom of a scrollable sidebar expands below the visible area.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Use ",
              c("onOpenChangeComplete"),
              " when work must wait for a sidebar or collapsible transition to settle, such as measuring layout or scrolling newly revealed content. The callback receives the completed open state and also runs when reduced motion disables the transition. A ",
              c("Sidebar.Collapsible"),
              " also completes when the sidebar or mobile drawer shows or hides an open section, so the callback always matches what the user sees.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Tag nav items with ",
              c("itemId"),
              ", then call ",
              c("useSidebar().scrollToItem(id, options)"),
              " to bring one into view. Use ",
              c("scrollItemIntoView(id, options)"),
              " to preserve the current position when the item is already fully visible.",
              c("align"),
              " is ",
              c('"start"'),
              ", ",
              c('"center"'),
              ", ",
              c('"end"'),
              ", or ",
              c('"auto"'),
              " (default — no-op if visible). ",
              c("behavior"),
              " defaults to ",
              c('"auto"'),
              " (instant) so cross-app landings don't animate on entry; pass ",
              c('"smooth"'),
              ' for in-app "jump to section" flows. Honors ',
              c("prefers-reduced-motion"),
              ". Works correctly with ",
              c("Sidebar.SlidingViews"),
              " — items are resolved from a per-provider registry, not a DOM query.",
            ),
            h.p.children(
              c("itemId"),
              " works in both usage patterns: on ",
              c("Sidebar.MenuButton"),
              " directly (the common case, which auto-wraps in a ",
              c("<li>"),
              "), or on ",
              c("Sidebar.MenuItem"),
              " when you wrap a ",
              c("Collapsible"),
              ". If you put ",
              c("itemId"),
              " on a ",
              c("MenuButton"),
              " nested inside a ",
              c("MenuItem"),
              ", it still works — the button itself becomes the scroll target.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Use ",
              c("Sidebar.SlidingViews"),
              " and ",
              c("Sidebar.SlidingView"),
              "for animated horizontal transitions between navigation surfaces (e.g., account ↔ zone). Inactive views are automatically marked with ",
              c("aria-hidden"),
              " and ",
              c("inert"),
              ". Animation respects ",
              c("prefers-reduced-motion"),
              ".",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Kitchen sink showcasing every subcomponent: header with account switcher, groups with labels, collapsible sections with nested expandable, badges, sliding views, and a footer trigger.",
            ),
            ComponentExample(h, {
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
              children: [SidebarFullDemo(h, "full")],
            }),
          ),
          h.div.children(
            d.h3("Mobile"),
            h.p.children(
              "On narrow viewports the sidebar renders as a navigation drawer. Use ",
              c("mobileBreakpoint"),
              " to control the threshold. The drawer uses ",
              c("inert"),
              " and ",
              c("aria-hidden"),
              " while closed, moves focus in on open, and supports Escape-to-close. This demo forces mobile mode via a high breakpoint.",
            ),
            ComponentExample(h, {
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
            h.p.children(
              "Pass ",
              c("fullScreenOnMobile"),
              " to have the drawer cover the whole viewport instead of leaving a sliver of the page visible. Nav items get comfortable touch targets, and the backdrop is suppressed since nothing shows behind the sheet. Add ",
              c("Sidebar.Close"),
              " inside the header so the sheet can be dismissed from within the nav. Pair it with breadcrumbs in the page header so the current route stays visible once the nav is closed.",
            ),
            ComponentExample(h, {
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
        d.h2("API Reference", "mb-6"),
        h.div
          .class("space-y-8")
          .children(
            h.div.children(
              h.h3
                .class("mb-3 text-lg font-semibold font-mono")
                .children("Sidebar"),
              h.p.children(
                "The main sidebar container. Renders as ",
                c("<aside>"),
                " on desktop and a navigation drawer on mobile.",
              ),
              PropsTable(h, { component: "Sidebar" }),
            ),
            h.div.children(
              h.h3
                .class("mb-3 text-lg font-semibold font-mono")
                .children("Sidebar.Provider"),
              h.p.children(
                "Context provider managing expand/collapse state and mobile detection.",
              ),
              PropsTable(h, { component: "Sidebar.Provider" }),
            ),
            h.div.children(
              h.h3
                .class("mb-3 text-lg font-semibold font-mono")
                .children("Sidebar.Content"),
              h.p.children(
                "Scrollable middle section (",
                c("flex-1 overflow-y-auto"),
                "). Use ",
                c("Header"),
                " / ",
                c("Footer"),
                " to pin content above or below this scroll area.",
              ),
            ),
            h.div.children(
              h.h3
                .class("mb-3 text-lg font-semibold font-mono")
                .children("Sidebar.MenuButton"),
              h.p.children(
                "Primary interactive element. Supports icons, active state, links, and auto-tooltip when collapsed. Auto-wraps in ",
                c("<li>"),
                " — no ",
                c("MenuItem"),
                " wrapper needed unless wrapping a ",
                c("Collapsible"),
                ".",
              ),
              PropsTable(h, { component: "Sidebar.MenuButton" }),
            ),
            h.div.children(
              h.h3
                .class("mb-3 text-lg font-semibold font-mono")
                .children("Sidebar.MenuSubButton"),
              h.p.children(
                "Button inside a sub-menu for nested navigation. Auto-wraps in ",
                c("<li>"),
                " — no ",
                c("MenuSubItem"),
                " wrapper needed.",
              ),
              PropsTable(h, { component: "Sidebar.MenuSubButton" }),
            ),
          ),
      ]),
    ];
  },
});
