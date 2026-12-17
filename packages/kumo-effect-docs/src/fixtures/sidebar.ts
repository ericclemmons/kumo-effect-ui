import type { Fixture, FixtureNode } from "@kumo-effect/kumo/fixtures";

const button = (
  label: string,
  props: Record<string, unknown> = {},
  extra: ReadonlyArray<FixtureNode> = [],
): FixtureNode => ({
  component: "Sidebar.MenuButton",
  props,
  children: extra.length > 0 ? [label, ...extra] : label,
});

const sub = (
  label: string,
  props: Record<string, unknown> = {},
): FixtureNode => ({
  component: "Sidebar.MenuSubButton",
  props,
  children: label,
});

const group = (
  label: string,
  items: ReadonlyArray<FixtureNode>,
): FixtureNode => ({
  component: "Sidebar.Group",
  children: [
    { component: "Sidebar.GroupLabel", children: label },
    { component: "Sidebar.Menu", children: items },
  ],
});

const collapsible = (
  label: string,
  icon: string,
  items: ReadonlyArray<FixtureNode>,
  props: Record<string, unknown> = {},
): FixtureNode => ({
  component: "Sidebar.MenuItem",
  children: {
    component: "Sidebar.Collapsible",
    props,
    children: [
      {
        component: "Sidebar.CollapsibleTrigger",
        props: {
          render: {
            node: button(label, { icon: { icon } }, [
              { component: "Sidebar.MenuChevron" },
            ]),
          },
        },
      },
      {
        component: "Sidebar.CollapsibleContent",
        children: { component: "Sidebar.MenuSub", children: items },
      },
    ],
  },
});

const header: FixtureNode = {
  component: "Sidebar.Header",
  children: {
    component: "span",
    props: { className: "truncate text-sm font-semibold" },
    children: "Company",
  },
};

const content: FixtureNode = {
  component: "Sidebar.Content",
  children: [
    group("Overview", [
      button("Home", { icon: { icon: "House" }, active: true }),
      button("Domains", { icon: { icon: "Globe" }, tooltip: "Domains" }),
      button("Analytics", { icon: { icon: "ChartBar" }, href: "#analytics" }),
    ]),
    group("Build", [
      collapsible(
        "Compute",
        "Code",
        [
          sub("Workers & Pages", { active: true }),
          sub("Durable Objects"),
          {
            component: "Sidebar.MenuSubButton",
            children: [
              "Containers",
              { component: "Sidebar.MenuBadge", children: "Beta" },
            ],
          },
        ],
        { defaultOpen: true },
      ),
      collapsible("Storage", "Database", [
        sub("KV"),
        sub("R2", { href: "#r2" }),
      ]),
    ]),
    { component: "Sidebar.Separator" },
    group("Protect", [
      button("Security", { icon: { icon: "ShieldCheck" }, size: "sm" }),
    ]),
  ],
};

const footer: FixtureNode = {
  component: "Sidebar.Footer",
  children: { component: "Sidebar.Trigger" },
};

const main: FixtureNode = {
  component: "main",
  props: {
    className: "flex flex-1 items-center justify-center p-8 text-kumo-subtle",
  },
  children: [{ component: "Sidebar.Trigger" }, "Main content area"],
};

const shell = (
  id: string,
  providerProps: Record<string, unknown>,
  sidebarChildren: ReadonlyArray<FixtureNode>,
  rest: Partial<Fixture> = {},
  sidebarProps: Record<string, unknown> = {},
): Fixture => ({
  id,
  component: "Sidebar.Provider",
  props: {
    contained: true,
    className: "h-[540px] w-[900px]",
    ...providerProps,
  },
  children: [
    { component: "Sidebar", props: sidebarProps, children: sidebarChildren },
    main,
  ],
  viewport: { width: 960, height: 600 },
  ...rest,
});

const full = [header, content, footer];
const mobile = { className: "h-[540px] w-[375px]" };
const phone = { viewport: { width: 375, height: 600 } };

export const sidebarFixtures: ReadonlyArray<Fixture> = [
  shell("sidebar/basic", {}, full),
  shell("sidebar/collapsed", { defaultOpen: false }, full),
  shell("sidebar/floating", { variant: "floating" }, full),
  shell("sidebar/inset", { variant: "inset" }, full),
  shell("sidebar/right", { side: "right" }, full),
  shell(
    "sidebar/offcanvas-collapsed",
    { collapsible: "offcanvas", defaultOpen: false },
    full,
  ),
  shell("sidebar/none", { collapsible: "none" }, full),
  shell("sidebar/resizable", { resizable: true, defaultWidth: 300 }, [
    ...full,
    { component: "Sidebar.ResizeHandle" },
    { component: "Sidebar.Rail" },
  ]),
  shell("sidebar/loading", {}, [
    header,
    { component: "Sidebar.Loading" },
    footer,
  ]),
  shell("sidebar/loading-collapsed", { defaultOpen: false }, [
    header,
    { component: "Sidebar.Loading" },
    footer,
  ]),
  shell("sidebar/sliding-views", {}, [
    header,
    {
      component: "Sidebar.SlidingViews",
      props: { activeKey: "zone" },
      children: [
        {
          component: "Sidebar.SlidingView",
          props: { value: "account" },
          children: content,
        },
        {
          component: "Sidebar.SlidingView",
          props: { value: "zone" },
          children: {
            component: "Sidebar.Content",
            children: group("Zone", [
              button("Overview", { icon: { icon: "House" } }),
            ]),
          },
        },
      ],
    },
    footer,
  ]),
  shell("sidebar/mobile", mobile, full, phone),
  shell("sidebar/mobile-open", mobile, full, {
    ...phone,
    steps: [{ click: "main [data-sidebar=trigger]", wait: 400 }],
  }),
  shell(
    "sidebar/full-screen-mobile-open",
    mobile,
    [
      {
        component: "Sidebar.Header",
        children: [
          {
            component: "span",
            props: { className: "flex-1" },
            children: "Navigation",
          },
          { component: "Sidebar.Close" },
        ],
      },
      content,
    ],
    { ...phone, steps: [{ click: "main [data-sidebar=trigger]", wait: 400 }] },
    { fullScreenOnMobile: true },
  ),
  shell("sidebar/peekable", { peekable: true, defaultOpen: false }, full, {
    steps: [{ mouse: [28, 200], wait: 400 }],
  }),
  shell("sidebar/collapsed-tooltip", { defaultOpen: false }, full, {
    steps: [
      {
        hover:
          "[data-trigger-disabled], [data-base-ui-tooltip-trigger], [data-tooltip-trigger]",
        wait: 900,
      },
    ],
  }),
  shell("sidebar/toggle", {}, full, {
    steps: [{ click: "[data-sidebar=trigger]", wait: 400 }],
  }),
  shell("sidebar/collapsible-toggle", {}, full, {
    steps: [{ click: "[aria-controls]:not([aria-expanded=true])", wait: 400 }],
  }),
];
