// Port of kumo-docs-astro/src/components/demos/ResourceListDemo.tsx.
import { Code, Surface, type Children } from "@kumo-effect/kumo";
import { DatabaseIcon } from "@kumo-effect/kumo/icons/Database";
import { Icon } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

// Note: In a real project, ResourceListPage would be installed via CLI
// npx @cloudflare/kumo add ResourceListPage
// For this demo, we're using a simplified inline version

interface ResourceListPageProps<M> {
  readonly title?: string;
  readonly description?: string;
  readonly icon?: Children<M>;
  readonly usage?: Children<M>;
  readonly additionalContent?: Children<M>;
  readonly children: Children<M>;
  readonly className?: string;
}

const ResourceListPage = <M>(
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
    .class(`min-h-[400px] w-full bg-kumo-overlay ${className || ""}`)
    .children(
      h.div
        .class("mx-auto flex max-w-[1400px] flex-col p-6 md:gap-4 md:p-8")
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
            .class(
              "flex flex-col-reverse gap-6 xl:grid xl:grid-cols-[1fr_2fr] xl:gap-8",
            )
            .children(
              h.div.class("min-w-0").children(children as any),
              usage || additionalContent
                ? h.div
                    .class(
                      "top-22 flex h-fit w-full min-w-0 flex-col gap-4 xl:sticky",
                    )
                    .children(
                      usage as any,
                      additionalContent
                        ? h.div
                            .class(usage ? "mt-6" : "")
                            .children(additionalContent as any)
                        : null,
                    )
                : null,
            ),
        ),
    );

const databaseIcon = <M>(h: Html.H<M>) =>
  Icon(h, DatabaseIcon, { size: 32, className: "text-kumo-subtle" });

export const ResourceListBasicDemo = <M>(h: Html.H<M>) =>
  ResourceListPage(h, {
    title: "Databases",
    description: "Manage your database instances and configurations",
    icon: databaseIcon(h),
    children: Surface(h, {
      className: "p-6",
      children: h.p("Main content area - your resource list would go here"),
    }),
  });

export const ResourceListWithUsageDemo = <M>(h: Html.H<M>) =>
  ResourceListPage(h, {
    title: "API Keys",
    description: "Create and manage API keys for your applications",
    usage: Surface(h, {
      className: "p-4",
      children: [
        h.h3.class("mb-2 font-semibold").children("Quick Start"),
        h.p
          .class("mb-3 text-sm text-kumo-subtle")
          .children("Generate an API key to authenticate your requests"),
        Code(h, {
          className: "overflow-x-auto",
          lang: "bash",
          code: 'curl -H "Authorization: Bearer YOUR_API_KEY" https://api.example.com',
        }),
      ],
    }),
    children: Surface(h, {
      className: "p-6",
      children: h.p("API keys list would appear here"),
    }),
  });

export const ResourceListCompleteDemo = <M>(h: Html.H<M>) =>
  ResourceListPage(h, {
    title: "KV Namespaces",
    description: "Store key-value data globally with low-latency access",
    icon: databaseIcon(h),
    usage: Surface(h, {
      className: "p-4",
      children: [
        h.h3.class("mb-2 font-semibold").children("Usage Example"),
        Code(h, {
          className: "overflow-x-auto",
          lang: "ts",
          code: `// Read from KV
const value = await KV.get('key');

// Write to KV
await KV.put('key', 'value');`,
        }),
      ],
    }),
    additionalContent: Surface(h, {
      className: "p-4",
      children: [
        h.h3.class("mb-2 font-semibold").children("Learn More"),
        h.p
          .class("text-sm text-kumo-subtle")
          .children(
            "Check out our documentation to learn more about KV storage.",
          ),
      ],
    }),
    children: h.div.class("space-y-4").children(
      Surface(h, {
        className: "p-6",
        children: [
          h.h4.class("mb-2 truncate font-semibold").children("production-kv"),
          h.p.class("text-sm text-kumo-subtle").children("Created 2 days ago"),
        ],
      }),
      Surface(h, {
        className: "p-6",
        children: [
          h.h4.class("mb-2 truncate font-semibold").children("staging-kv"),
          h.p.class("text-sm text-kumo-subtle").children("Created 1 week ago"),
        ],
      }),
    ),
  });
