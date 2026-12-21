import type { Html } from "effect/ui/html";
import { effectOnly } from "../../lib/highlight.ts";
import {
  formatDefault,
  formatPropType,
  getComponentData,
  type PropSchema,
} from "../../lib/component-registry.ts";

export type PropsTableProps = (
  | {
      readonly component: string;
      readonly documentedProps?: never;
      /**
       * `effectProps("<component>")`: the Effect UI component's props, read
       * from its source. Rows without a doc comment take the React prop's
       * description from the registry. The table is marked `effectOnly`.
       */
      readonly effect?: Readonly<Record<string, PropSchema>> | undefined;
    }
  // Local rows when the registry doesn't capture this part of the API.
  | {
      readonly component?: never;
      readonly documentedProps: Readonly<Record<string, PropSchema>>;
      readonly effect?: never;
    }
) & {
  /** Hide the description column. @default false */
  readonly hideDescription?: boolean | undefined;
  /** Additional prop names to hide from this table. */
  readonly hiddenProps?: ReadonlyArray<string> | undefined;
};

const CELL = "px-4 py-3";

/** Port of `PropsTable.astro`: a props table from the kumo component registry. */
export const PropsTable = <M>(h: Html.H<M>, options: PropsTableProps) => {
  const {
    component,
    documentedProps,
    effect,
    hideDescription = false,
    hiddenProps = [],
  } = options;
  const registryProps = component
    ? getComponentData(component)?.props
    : undefined;
  const propSchema = effect
    ? Object.fromEntries(
        Object.entries(effect).map(([name, prop]) => {
          const description =
            prop.description ?? registryProps?.[name]?.description;
          return [name, description ? { ...prop, description } : prop];
        }),
      )
    : (registryProps ?? documentedProps);

  if (!propSchema) {
    return h.div
      .class("rounded-lg border border-kumo-danger/20 bg-kumo-danger/5 p-4")
      .children(
        h.p
          .class("text-sm text-kumo-danger")
          .children(
            `Component "${component}" not found in registry. Run `,
            h.code("pnpm build:ai-metadata"),
            " to regenerate.",
          ),
      );
  }

  // An Effect UI view's `key` is a real prop: it names the instance.
  const hidden = new Set([...(effect ? [] : ["ref", "key"]), ...hiddenProps]);
  const props = Object.entries(propSchema).filter(
    ([name]) => !hidden.has(name),
  );
  const hasDescriptions =
    !hideDescription &&
    props.some(
      ([, prop]) =>
        prop.description || (prop.type === "enum" && prop.descriptions),
    );

  const table = h.div.class("not-prose overflow-x-auto").children(
    h.table.class("w-full text-sm").children(
      h.thead.children(
        h.tr
          .class("border-b border-kumo-hairline text-kumo-strong")
          .children(
            h.th.class(`${CELL} text-left font-semibold`).children("Prop"),
            h.th.class(`${CELL} text-left font-semibold`).children("Type"),
            h.th.class(`${CELL} text-left font-semibold`).children("Default"),
            hasDescriptions &&
              h.th
                .class(`${CELL} text-left font-semibold`)
                .children("Description"),
          ),
      ),
      h.tbody.class("text-kumo-strong").children(
        ...props.map(([propName, prop]) => {
          const isRequired = prop.required === true || prop.optional === false;
          const defaultDisplay = formatDefault(prop);
          return h.tr
            .class("border-b border-kumo-hairline")
            .children(
              h.td
                .class(`${CELL} font-mono text-xs`)
                .children(
                  propName,
                  isRequired &&
                    h.span.class("text-kumo-danger ml-0.5").children("*"),
                ),
              h.td
                .class(`${CELL} font-mono text-xs max-w-xs`)
                .children(
                  h.code
                    .class("text-wrap break-words")
                    .children(formatPropType(prop)),
                ),
              h.td
                .class(`${CELL} font-mono text-xs`)
                .children(
                  defaultDisplay !== "-" ? h.code(defaultDisplay) : "-",
                ),
              hasDescriptions &&
                h.td
                  .class(`${CELL} text-xs max-w-md`)
                  .children(prop.description || "-"),
            );
        }),
      ),
    ),
    props.length === 0 &&
      h.p
        .class("px-4 py-3 text-sm text-kumo-subtle")
        .children(
          "No component-specific props. Accepts standard HTML attributes.",
        ),
  );
  return effect ? effectOnly(table) : table;
};
