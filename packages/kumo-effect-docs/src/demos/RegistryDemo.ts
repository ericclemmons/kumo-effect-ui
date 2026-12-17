import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import registryJson from "virtual:kumo-registry";

/** Port of kumo-docs-astro's `RegistryDemo.tsx`. */

interface PropInfo {
  readonly values?: ReadonlyArray<string>;
  readonly default?: string;
}

interface ComponentInfo {
  readonly name: string;
  readonly description: string;
  readonly importPath: string;
  readonly category: string;
  readonly props: Readonly<Record<string, PropInfo>>;
  readonly colors?: ReadonlyArray<string>;
  readonly subComponents?: Readonly<Record<string, unknown>>;
}

const registry = registryJson as {
  readonly version: string;
  readonly components: Readonly<Record<string, ComponentInfo>>;
  // Absent from the empty stand-in plugins/registry.ts serves before a build.
  readonly search?: {
    readonly byCategory: Readonly<Record<string, ReadonlyArray<string>>>;
  };
};

const categories = Object.keys(registry.search?.byCategory ?? {}).sort();
const byName = (a: ComponentInfo, b: ComponentInfo) =>
  a.name.localeCompare(b.name);

const Message = UiSchema.TaggedEnum({
  ToggledComponent: { name: Schema.String },
  SelectedCategory: { category: Schema.NullOr(Schema.String) },
});

const chip = "rounded bg-kumo-overlay px-2 py-0.5 text-xs text-kumo-default";
const sectionTitle = "mb-2 text-xs font-medium text-kumo-subtle uppercase";

const ComponentCard = <M>(
  h: Html.H<M>,
  component: ComponentInfo,
  isExpanded: boolean,
  onToggle: M,
) => {
  const variantProps = Object.entries(component.props).filter(
    ([, prop]) => prop.values && prop.values.length > 0,
  );
  const subNames = Object.keys(component.subComponents ?? {});
  return h.div
    .key(component.name)
    .class("rounded-lg border border-kumo-hairline bg-kumo-base")
    .children(
      h.button
        .attr("type", "button")
        .on("click", onToggle)
        .class(
          "flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-kumo-overlay",
        )
        .children(
          h.div.children(
            h.h3
              .class("font-semibold text-kumo-default")
              .children(component.name),
            h.p
              .class("mt-1 text-sm text-kumo-subtle")
              .children(component.description),
          ),
          h.span
            .class("ml-4 text-kumo-subtle")
            .children(isExpanded ? "−" : "+"),
        ),
      isExpanded
        ? h.div
            .class("border-t border-kumo-hairline p-4")
            .children(
              h.div
                .class("mb-4")
                .children(
                  h.h4.class(sectionTitle).children("Import"),
                  h.code
                    .class("block rounded bg-kumo-overlay p-2 text-xs")
                    .children(
                      `import { ${component.name} } from "${component.importPath}";`,
                    ),
                ),
              variantProps.length > 0
                ? h.div
                    .class("mb-4")
                    .children(
                      h.h4.class(sectionTitle).children("Variants"),
                      h.div
                        .class("space-y-2")
                        .children(
                          variantProps.map(([propName, prop]) =>
                            h.div
                              .key(propName)
                              .children(
                                h.span
                                  .class("font-mono text-sm text-kumo-default")
                                  .children(propName),
                                prop.default
                                  ? h.span
                                      .class("ml-2 text-xs text-kumo-subtle")
                                      .children(`(default: ${prop.default})`)
                                  : null,
                                h.div
                                  .class("mt-1 flex flex-wrap gap-1")
                                  .children(
                                    (prop.values ?? []).map((value) =>
                                      h.span
                                        .key(value)
                                        .class(chip)
                                        .children(value),
                                    ),
                                  ),
                              ),
                          ),
                        ),
                    )
                : null,
              subNames.length > 0
                ? h.div
                    .class("mb-4")
                    .children(
                      h.h4.class(sectionTitle).children("Sub-components"),
                      h.div
                        .class("flex flex-wrap gap-1")
                        .children(
                          subNames.map((subName) =>
                            h.span
                              .key(subName)
                              .class(chip)
                              .children(`${component.name}.${subName}`),
                          ),
                        ),
                    )
                : null,
              component.colors && component.colors.length > 0
                ? h.div.children(
                    h.h4.class(sectionTitle).children("Semantic Tokens"),
                    h.div
                      .class("flex flex-wrap gap-1")
                      .children(
                        component.colors.map((color) =>
                          h.span.key(color).class(chip).children(color),
                        ),
                      ),
                  )
                : null,
            )
        : null,
    );
};

const pill = (selected: boolean) =>
  `rounded-full px-3 py-1 text-sm transition-colors ${
    selected
      ? "bg-kumo-brand text-white"
      : "bg-kumo-overlay text-kumo-default hover:bg-kumo-recessed"
  }`;

const stat = "rounded-lg border border-kumo-hairline bg-kumo-base px-4 py-2";

const RegistryView = Html.component({
  name: "ComponentRegistryView",
  model: Schema.Struct({
    expanded: Schema.NullOr(Schema.String),
    category: Schema.NullOr(Schema.String),
  }),
  message: Message,
}).make({
  init: () => ({ expanded: null, category: null }),
  update: {
    ToggledComponent: ($, { name }) =>
      $.evolve({ expanded: (current) => (current === name ? null : name) }),
    SelectedCategory: ($, { category }) => $.evolve({ category }),
  },
  view: (h, { expanded, category }) => {
    const components = Object.values(registry.components)
      .filter((c) => category === null || c.category === category)
      .sort(byName);
    return h.div.class("flex flex-col gap-6").children(
      h.div
        .class("flex flex-wrap gap-4 text-sm")
        .children(
          h.div
            .class(stat)
            .children(
              h.span
                .class("font-semibold text-kumo-default")
                .children(String(Object.keys(registry.components).length)),
              h.span.class("ml-1 text-kumo-subtle").children("components"),
            ),
          h.div
            .class(stat)
            .children(
              h.span
                .class("font-semibold text-kumo-default")
                .children(String(categories.length)),
              h.span.class("ml-1 text-kumo-subtle").children("categories"),
            ),
          h.div
            .class(stat)
            .children(
              h.span.class("text-kumo-subtle").children("v"),
              h.span
                .class("font-semibold text-kumo-default")
                .children(registry.version),
            ),
        ),
      h.div.class("flex flex-wrap gap-2").children(
        h.button
          .attr("type", "button")
          .on("click", Message.SelectedCategory({ category: null }))
          .class(pill(category === null))
          .children("All"),
        categories.map((name) =>
          h.button
            .key(name)
            .attr("type", "button")
            .on("click", Message.SelectedCategory({ category: name }))
            .class(pill(category === name))
            .children(name),
        ),
      ),
      h.div
        .class("space-y-2")
        .children(
          components.map((component) =>
            ComponentCard(
              h,
              component,
              expanded === component.name,
              Message.ToggledComponent({ name: component.name }),
            ),
          ),
        ),
    );
  },
});

export const ComponentRegistryView = <M>(h: Html.H<M>) => RegistryView(h, {});
