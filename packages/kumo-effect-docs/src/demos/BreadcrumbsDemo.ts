// Port of kumo-docs-astro/src/components/demos/BreadcrumbsDemo.tsx.
import { Breadcrumbs, Icon } from "@kumo-effect/kumo";
import { HouseIcon } from "@kumo-effect/kumo/icons/House";
import type { Html } from "effect/ui/html";

const house = <M>(h: Html.H<M>) => Icon(h, HouseIcon, { size: 16 });

export const BreadcrumbsDemo = <M>(h: Html.H<M>) =>
  Breadcrumbs(h, {
    children: [
      Breadcrumbs.Link(h, { href: "#", children: "Home" }),
      Breadcrumbs.Separator(h),
      Breadcrumbs.Link(h, { href: "#", children: "Docs" }),
      Breadcrumbs.Separator(h),
      Breadcrumbs.Current(h, { children: "Breadcrumbs" }),
    ],
  });

export const BreadcrumbsWithIconsDemo = <M>(h: Html.H<M>) =>
  Breadcrumbs(h, {
    children: [
      Breadcrumbs.Link(h, { href: "#", icon: house(h), children: "Home" }),
      Breadcrumbs.Separator(h),
      Breadcrumbs.Link(h, { href: "#", children: "Projects" }),
      Breadcrumbs.Separator(h),
      Breadcrumbs.Current(h, { children: "Current Project" }),
    ],
  });

export const BreadcrumbsLoadingDemo = <M>(h: Html.H<M>) =>
  Breadcrumbs(h, {
    children: [
      Breadcrumbs.Link(h, { href: "#", icon: house(h), children: "Home" }),
      Breadcrumbs.Separator(h),
      Breadcrumbs.Link(h, { href: "#", children: "Docs" }),
      Breadcrumbs.Separator(h),
      Breadcrumbs.Current(h, { loading: true }),
    ],
  });

export const BreadcrumbsRootDemo = <M>(h: Html.H<M>) =>
  Breadcrumbs(h, {
    children: [
      Breadcrumbs.Current(h, { icon: house(h), children: "Worker Analytics" }),
    ],
  });

export const BreadcrumbsWithClipboardDemo = <M>(h: Html.H<M>) =>
  Breadcrumbs(h, {
    children: [
      Breadcrumbs.Link(h, { href: "#", children: "Home" }),
      Breadcrumbs.Separator(h),
      Breadcrumbs.Current(h, { children: "Breadcrumbs" }),
      Breadcrumbs.Clipboard(h, { text: "#" }),
    ],
  });
