// Port of kumo-docs-astro/src/components/demos/PageHeaderDemo.tsx.
import {
  Breadcrumbs,
  Button,
  cn,
  Icon,
  Tabs,
  type Children,
  type TabsItem,
} from "@kumo-effect/kumo";
import { pageHeaderVariants } from "@kumo-effect/kumo/blocks/page-header";
import { CodeIcon } from "@kumo-effect/kumo/icons/Code";
import { GearIcon } from "@kumo-effect/kumo/icons/Gear";
import { GlobeIcon } from "@kumo-effect/kumo/icons/Globe";
import { HouseIcon } from "@kumo-effect/kumo/icons/House";
import { PlusIcon } from "@kumo-effect/kumo/icons/Plus";
import type { Html } from "effect/ui/html";

interface PageHeaderProps<M> {
  readonly breadcrumbs: Children<M>;
  readonly title?: string;
  readonly description?: string;
  readonly tabs?: ReadonlyArray<TabsItem<M>>;
  readonly defaultTab?: string;
  readonly className?: string;
  readonly children?: Children<M>;
}

// kumo-docs-astro's installed copy (src/components/kumo/page-header), which
// these demos import: `kumo add` output after the docs restyled it
// (`border-kumo-hairline`, `tracking-tight`). The block itself is
// `@kumo-effect/kumo/blocks/page-header`.
const PageHeader = <M>(
  h: Html.H<M>,
  {
    breadcrumbs,
    title,
    description,
    tabs,
    defaultTab,
    className,
    children,
  }: PageHeaderProps<M>,
) =>
  h.div.class(cn(pageHeaderVariants({ spacing: "base" }), className)).children(
    h.div.class("border-b border-kumo-hairline").children(breadcrumbs as any),
    title || description
      ? h.div
          .class("flex flex-col gap-2 py-3 pl-3")
          .children(
            title
              ? h.h1
                  .class(
                    "font-heading text-3xl font-semibold tracking-tight text-kumo-default",
                  )
                  .children(title)
              : null,
            description
              ? h.p
                  .class("max-w-prose text-base text-kumo-subtle")
                  .children(description)
              : null,
          )
      : null,
    tabs
      ? h.div
          .class(
            "flex w-full items-center justify-between border-b border-kumo-hairline pt-1 pb-3 pl-3",
          )
          .children(
            Tabs(h, {
              key: tabs.map((tab) => tab.value).join("|"),
              tabs,
              selectedValue: defaultTab,
            }),
            h.div.class("flex items-center gap-2").children(children as any),
          )
      : null,
  );

const icon16 = <M>(h: Html.H<M>, data: typeof HouseIcon) =>
  Icon(h, data, { size: 16 });

const trail = <M>(h: Html.H<M>, ...labels: ReadonlyArray<string>) => {
  const current = labels.at(-1) ?? "";
  return Breadcrumbs(h, {
    children: [
      ...labels
        .slice(0, -1)
        .flatMap((label) => [
          Breadcrumbs.Link(h, { href: "#", children: label }),
          Breadcrumbs.Separator(h),
        ]),
      Breadcrumbs.Current(h, { children: current }),
    ],
  });
};

// Full-featured hero demo matching original
export const PageHeaderHeroDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, {
    className: "w-full",
    breadcrumbs: Breadcrumbs(h, {
      children: [
        Breadcrumbs.Link(h, {
          icon: icon16(h, HouseIcon),
          href: "#",
          children: "Workers & Pages",
        }),
        Breadcrumbs.Separator(h),
        Breadcrumbs.Current(h, { children: "cloudflare-dev-platform" }),
      ],
    }),
    tabs: [
      { label: "Overview", value: "overview" },
      { label: "Metrics", value: "metrics" },
      { label: "Deployments", value: "deployments" },
      { label: "Bindings", value: "bindings" },
      { label: "Observability", value: "observability" },
      { label: "Settings", value: "settings" },
    ],
    defaultTab: "overview",
    children: [
      Button(h, {
        icon: Icon(h, CodeIcon),
        className: "h-8",
        children: "Edit code",
      }),
      Button(h, {
        icon: Icon(h, GlobeIcon),
        variant: "primary",
        className: "h-8",
        children: "Visit",
      }),
    ],
  });

// Basic breadcrumbs-only demo
export const PageHeaderBasicDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, { breadcrumbs: trail(h, "Home", "Dashboard") });

// With icons in breadcrumbs
export const PageHeaderWithIconsDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, {
    breadcrumbs: Breadcrumbs(h, {
      children: [
        Breadcrumbs.Link(h, {
          icon: icon16(h, HouseIcon),
          href: "#",
          children: "Home",
        }),
        Breadcrumbs.Separator(h),
        Breadcrumbs.Current(h, {
          icon: icon16(h, GearIcon),
          children: "Settings",
        }),
      ],
    }),
  });

// With tabs
export const PageHeaderWithTabsDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, {
    breadcrumbs: trail(h, "Home", "Settings"),
    tabs: [
      { label: "General", value: "general" },
      { label: "Security", value: "security" },
      { label: "Notifications", value: "notifications" },
    ],
    defaultTab: "general",
  });

// With actions
export const PageHeaderWithActionsDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, {
    breadcrumbs: trail(h, "Home", "Projects", "My Project"),
    tabs: [
      { label: "Overview", value: "overview" },
      { label: "Settings", value: "settings" },
    ],
    defaultTab: "overview",
    children: Button(h, {
      variant: "primary",
      size: "base",
      children: "Deploy",
    }),
  });

// With title only
export const PageHeaderWithTitleDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, {
    breadcrumbs: trail(h, "Home", "Products", "Page title"),
    title: "Page title",
  });

// With title and description
export const PageHeaderWithTitleDescriptionDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, {
    breadcrumbs: trail(h, "Home", "Products", "Page title"),
    title: "Page title",
    description:
      "Action-led, value-oriented description of what this page does. Optional second sentence with use cases or prerequisites.",
  });

// Complete example with all features
export const PageHeaderCompleteDemo = <M>(h: Html.H<M>) =>
  PageHeader(h, {
    breadcrumbs: trail(h, "Home", "Products", "Page title"),
    title: "Page title",
    description:
      "Action-led, value-oriented description of what this page does.",
    tabs: [
      { label: "Overview", value: "overview" },
      { label: "Analytics", value: "analytics" },
      { label: "Settings", value: "settings" },
    ],
    defaultTab: "overview",
    children: [
      Button(h, { variant: "outline", size: "sm", children: "Export" }),
      Button(h, {
        variant: "primary",
        size: "sm",
        icon: icon16(h, PlusIcon),
        children: "New Item",
      }),
    ],
  });
