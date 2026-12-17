// Port of kumo-docs-astro/src/components/demos/TabsDemo.tsx.
import { Tabs } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const productionLikeTabs = [
  { value: "overview", label: "Overview" },
  { value: "metrics", label: "Metrics" },
  { value: "deployments", label: "Deployments" },
  { value: "observability", label: "Observability" },
  { value: "domains", label: "Domains" },
  { value: "access", label: "Access" },
  { value: "settings", label: "Settings" },
];

const productionLikeExtraTabs = [
  { value: "analytics", label: "Analytics" },
  { value: "logs", label: "Logs" },
  { value: "security", label: "Security" },
];

const threeTabs = [
  { value: "tab1", label: "Tab 1" },
  { value: "tab2", label: "Tab 2" },
  { value: "tab3", label: "Tab 3" },
];

const manyTabs = [
  { value: "overview", label: "Overview" },
  { value: "analytics", label: "Analytics" },
  { value: "reports", label: "Reports" },
  { value: "notifications", label: "Notifications" },
  { value: "settings", label: "Settings" },
  { value: "billing", label: "Billing" },
  { value: "security", label: "Security" },
  { value: "integrations", label: "Integrations" },
];

export const TabsDefaultDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col items-start gap-6").children(
    h.div.children(
      h.p
        .class("mb-2 text-sm text-kumo-subtle")
        .children("Segmented (default)"),
      Tabs(h, {
        key: "1",
        variant: "segmented",
        tabs: threeTabs,
        selectedValue: "tab1",
      }),
    ),
    h.div.children(
      h.p.class("mb-2 text-sm text-kumo-subtle").children("Underline"),
      Tabs(h, {
        key: "2",
        variant: "underline",
        tabs: threeTabs,
        selectedValue: "tab1",
      }),
    ),
  );

export const TabsSegmentedDemo = <M>(h: Html.H<M>) =>
  Tabs(h, {
    key: "3",
    variant: "segmented",
    tabs: threeTabs,
    selectedValue: "tab1",
  });

export const TabsUnderlineDemo = <M>(h: Html.H<M>) =>
  Tabs(h, {
    key: "4",
    variant: "underline",
    tabs: threeTabs,
    selectedValue: "tab1",
  });

const ControlledMessage = UiSchema.TaggedEnum({
  SelectedTab: { value: Schema.String },
});

const TabsControlled = Html.component({
  name: "TabsControlledDemo",
  model: Schema.Struct({ activeTab: Schema.String }),
  message: ControlledMessage,
}).make({
  init: () => ({ activeTab: "tab1" }),
  update: { SelectedTab: ($, { value }) => $.evolve({ activeTab: value }) },
  view: (h, model) =>
    h.div.class("space-y-4").children(
      Tabs(h, {
        key: "controlled",
        tabs: threeTabs,
        value: model.activeTab,
        onValueChange: (value) => ControlledMessage.SelectedTab({ value }),
      }),
      h.p
        .class("text-sm text-kumo-subtle")
        .children(
          "Active tab: ",
          h.code.class("text-sm").children(model.activeTab),
        ),
    ),
});

export const TabsControlledDemo = <M>(h: Html.H<M>) => TabsControlled(h, {});

export const TabsManyDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-full max-w-md")
    .children(Tabs(h, { key: "5", tabs: manyTabs, selectedValue: "overview" }));

export const TabsOverflowDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("w-full max-w-xs")
    .children(Tabs(h, { key: "6", tabs: manyTabs, selectedValue: "overview" }));

const DynamicCountMessage = UiSchema.TaggedEnum({ ClickedToggle: {} });

const TabsDynamicCount = Html.component({
  name: "TabsDynamicCountDemo",
  model: Schema.Struct({ showExtraTabs: Schema.Boolean }),
  message: DynamicCountMessage,
}).make({
  init: () => ({ showExtraTabs: true }),
  update: {
    ClickedToggle: ($) => $.evolve({ showExtraTabs: (current) => !current }),
  },
  view: (h, model) => {
    const tabs = model.showExtraTabs
      ? [...productionLikeTabs, ...productionLikeExtraTabs]
      : productionLikeTabs;
    return h.div
      .class("space-y-3")
      .children(
        h.div
          .class("w-full max-w-[588px]")
          .children(Tabs(h, { key: "7", tabs, selectedValue: "settings" })),
        h.div
          .class("flex items-center gap-3 text-sm text-kumo-subtle")
          .children(
            h.button
              .attr("type", "button")
              .class(
                "rounded-md border border-kumo-line bg-kumo-base px-2.5 py-1 text-kumo-default hover:bg-kumo-tint focus:ring-2 focus:ring-kumo-brand focus:outline-none",
              )
              .on("click", DynamicCountMessage.ClickedToggle())
              .children("Toggle extra tabs"),
            h.span.children(model.showExtraTabs ? "10 tabs" : "7 tabs"),
          ),
      );
  },
});

export const TabsDynamicCountDemo = <M>(h: Html.H<M>) =>
  TabsDynamicCount(h, {});

export const TabsSmDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col items-start gap-6").children(
    h.div.children(
      h.p.class("mb-2 text-sm text-kumo-subtle").children("Segmented sm"),
      Tabs(h, {
        key: "8",
        variant: "segmented",
        size: "sm",
        tabs: threeTabs,
        selectedValue: "tab1",
      }),
    ),
    h.div.children(
      h.p.class("mb-2 text-sm text-kumo-subtle").children("Underline sm"),
      Tabs(h, {
        key: "9",
        variant: "underline",
        size: "sm",
        tabs: threeTabs,
        selectedValue: "tab1",
      }),
    ),
  );

export const TabsRenderPropDemo = <M>(h: Html.H<M>) =>
  Tabs(h, {
    key: "render",
    tabs: [
      { value: "tab1", label: "Regular Tab" },
      { value: "tab2", label: "Link Tab", render: h.a.attr("href", "#tab2") },
      {
        value: "tab3",
        label: "Cloudflare",
        render: h.a.attrs({ href: "https://cloudflare.com", target: "_blank" }),
      },
    ],
    selectedValue: "tab1",
  });
