import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import type { Children } from "../../utils/props.ts";

export interface ResourceListPageProps<M> {
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  readonly icon?: Children<M> | undefined;
  readonly usage?: Children<M> | undefined;
  readonly additionalContent?: Children<M> | undefined;
  readonly children: Children<M>;
  readonly className?: string | undefined;
}

/**
 * ResourceListPage - A layout component for resource list pages
 *
 * Layouts are page-level components that provide consistent structure
 * for common page patterns like resource lists, dashboards, and settings.
 */
export const ResourceListPage = <M>(
  h: Html.H<M>,
  {
    title,
    description,
    icon,
    usage,
    additionalContent,
    children,
    className,
  }: ResourceListPageProps<M>,
) =>
  h.div
    .class(cn("h-full min-h-screen w-full bg-kumo-overlay", className))
    .children(
      h.div
        .class(
          "mx-auto flex max-w-[1400px] flex-col p-6 md:gap-4 md:p-8 lg:px-10 lg:py-9 xl:gap-6",
        )
        .children(
          h.div
            .class("flex flex-col")
            .children(
              h.div
                .class("mb-1.5 flex items-center gap-1.5")
                .children(
                  icon as any,
                  h.h1
                    .class("font-heading m-0 p-0 text-3xl font-semibold")
                    .children(title ?? null),
                ),
              h.p
                .class(
                  "hidden p-0 text-lg leading-normal text-pretty text-kumo-subtle md:block",
                )
                .children(description ?? null),
            ),
          h.div
            .class("flex flex-col-reverse gap-6 xl:flex-row xl:gap-8")
            .children(
              h.div.class("min-w-0 grow").children(children as any),
              usage || additionalContent
                ? h.div
                    .class(
                      "top-22 flex h-fit w-full shrink-0 flex-col gap-4 xl:sticky xl:w-[380px]",
                    )
                    .children(
                      usage as any,
                      h.div
                        .class(cn("hidden xl:block", usage ? "mt-6" : ""))
                        .children(additionalContent as any),
                    )
                : null,
            ),
          h.div.class("mt-6 xl:hidden").children(additionalContent as any),
        ),
    );
