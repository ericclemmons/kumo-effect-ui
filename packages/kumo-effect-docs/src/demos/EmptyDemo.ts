import { Button, Empty, Icon } from "@kumo-effect/kumo";
import {
  CloudSlashIcon,
  CodeIcon,
  DatabaseIcon,
  FolderOpenIcon,
  GlobeIcon,
  PackageIcon,
} from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const EmptyDemo = <M>(h: Html.H<M>) =>
  Empty(h, {
    icon: Icon(h, PackageIcon, { size: 48 }),
    title: "No packages found",
    description: "Get started by installing your first package.",
    commandLine: "npm install @cloudflare/kumo",
    contents: h.div.class("flex items-center gap-2").children(
      Button(h, { icon: CodeIcon, children: "See examples" }),
      Button(h, {
        icon: GlobeIcon,
        variant: "primary",
        children: "View documentation",
      }),
    ),
  });

export const EmptySizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-8").children(
    h.div.children(
      h.p.class("mb-2 text-sm text-kumo-subtle").children("Small"),
      Empty(h, {
        size: "sm",
        icon: Icon(h, DatabaseIcon, {
          size: 32,
          className: "text-kumo-inactive",
        }),
        title: "No data available",
        description: "There is no data to display.",
      }),
    ),
    h.div.children(
      h.p.class("mb-2 text-sm text-kumo-subtle").children("Base"),
      Empty(h, {
        size: "base",
        icon: Icon(h, DatabaseIcon, {
          size: 48,
          className: "text-kumo-inactive",
        }),
        title: "No data available",
        description: "There is no data to display.",
      }),
    ),
    h.div.children(
      h.p.class("mb-2 text-sm text-kumo-subtle").children("Large"),
      Empty(h, {
        size: "lg",
        icon: Icon(h, DatabaseIcon, {
          size: 64,
          className: "text-kumo-inactive",
        }),
        title: "No data available",
        description: "There is no data to display.",
      }),
    ),
  );

export const EmptyWithCommandDemo = <M>(h: Html.H<M>) =>
  Empty(h, {
    icon: Icon(h, FolderOpenIcon, {
      size: 48,
      className: "text-kumo-inactive",
    }),
    title: "No projects found",
    description:
      "Get started by creating your first project using the command below.",
    commandLine: "npm create kumo-project",
  });

export const EmptyWithActionsDemo = <M>(h: Html.H<M>) =>
  Empty(h, {
    icon: Icon(h, CloudSlashIcon, {
      size: 48,
      className: "text-kumo-inactive",
    }),
    title: "No connection",
    description:
      "Unable to connect to the server. Please check your connection and try again.",
    contents: h.div
      .class("flex gap-2")
      .children(
        Button(h, { variant: "primary", children: "Retry" }),
        Button(h, { variant: "secondary", children: "Go Back" }),
      ),
  });

export const EmptyMinimalDemo = <M>(h: Html.H<M>) =>
  Empty(h, { title: "Nothing here" });

export const EmptyBasicDemo = <M>(h: Html.H<M>) =>
  Empty(h, {
    title: "No results found",
    description:
      "Try adjusting your search or filter to find what you're looking for.",
  });
