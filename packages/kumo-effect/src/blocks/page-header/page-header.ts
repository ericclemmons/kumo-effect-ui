import type { Html } from "effect/ui/html";
import { Tabs, type TabsItem } from "../../components/tabs/tabs.ts";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";

export const KUMO_PAGE_HEADER_VARIANTS = {
  spacing: {
    compact: {
      classes: "gap-1",
      description: "Compact spacing between header elements",
    },
    base: {
      classes: "gap-2",
      description: "Default spacing between header elements",
    },
    relaxed: {
      classes: "gap-4",
      description: "Relaxed spacing for more prominent headers",
    },
  },
} as const;

export const KUMO_PAGE_HEADER_DEFAULT_VARIANTS = {
  spacing: "base",
} as const;

export type KumoPageHeaderSpacing =
  keyof typeof KUMO_PAGE_HEADER_VARIANTS.spacing;

export interface KumoPageHeaderVariantsProps {
  readonly spacing?: KumoPageHeaderSpacing | undefined;
}

export function pageHeaderVariants({
  spacing = KUMO_PAGE_HEADER_DEFAULT_VARIANTS.spacing,
}: KumoPageHeaderVariantsProps = {}) {
  return cn(
    "flex flex-col",
    KUMO_PAGE_HEADER_VARIANTS.spacing[spacing].classes,
  );
}

export interface PageHeaderProps<M> extends KumoPageHeaderVariantsProps {
  readonly breadcrumbs: Children<M>;
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  readonly tabs?: ReadonlyArray<TabsItem<M>> | undefined;
  readonly defaultTab?: string | undefined;
  /** Message sent when the selected tab changes. */
  readonly onValueChange?: ((value: string) => M | undefined) | undefined;
  readonly className?: string | undefined;
  readonly children?: Children<M> | undefined;
  /** Tells several PageHeaders with tabs under one parent apart. Defaults to the tab values. */
  readonly key?: string | undefined;
}

export const PageHeader = <M>(
  h: Html.H<M>,
  {
    breadcrumbs,
    title,
    description,
    tabs,
    defaultTab,
    onValueChange,
    spacing = "base",
    className,
    children,
    key,
  }: PageHeaderProps<M>,
) =>
  h.div.class(cn(pageHeaderVariants({ spacing }), className)).children(
    h.div.class("border-b border-kumo-line").children(breadcrumbs as any),
    title || description
      ? h.div
          .class("flex flex-col gap-2 py-3 pl-3")
          .children(
            title
              ? h.h1
                  .class(
                    "font-heading text-3xl font-semibold text-kumo-default",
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
            "flex w-full items-center justify-between border-b border-kumo-line pt-1 pb-3 pl-3",
          )
          .children(
            Tabs(h, {
              key: key ?? tabs.map((tab) => tab.value).join("|"),
              tabs,
              selectedValue: defaultTab,
              onValueChange: (nextValue) => {
                const stringValue = String(nextValue);
                return onValueChange?.(stringValue);
              },
            }),
            h.div.class("flex items-center gap-2").children(children as any),
          )
      : null,
  );
