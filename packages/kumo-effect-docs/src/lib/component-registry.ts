/**
 * Port of kumo-docs-astro's `lib/component-registry.ts`, reading
 * `packages/kumo/ai/component-registry.json` through `virtual:kumo-registry`.
 */
import registry from "virtual:kumo-registry";

export interface PropSchema {
  readonly type: string;
  readonly required?: boolean;
  readonly optional?: boolean;
  readonly default?: unknown;
  readonly description?: string;
  readonly values?: ReadonlyArray<string>;
  readonly descriptions?: Readonly<Record<string, string>>;
}

interface ComponentSchema {
  readonly name: string;
  readonly description: string;
  readonly props: Readonly<Record<string, PropSchema>>;
  readonly subComponents?: Readonly<
    Record<
      string,
      {
        readonly description: string;
        readonly props: Readonly<Record<string, PropSchema>>;
      }
    >
  >;
}

interface ComponentRegistry {
  readonly components: Readonly<Record<string, ComponentSchema>>;
  readonly blocks?: Readonly<Record<string, ComponentSchema>>;
}

const typedRegistry = registry as unknown as ComponentRegistry;

/** A component or `Parent.Sub` sub-component, or `null`. */
export const getComponentData = (
  componentName: string,
): {
  readonly name: string;
  readonly props: Readonly<Record<string, PropSchema>>;
} | null => {
  if (componentName.includes(".")) {
    const [parentName = "", subName = ""] = componentName.split(".");
    const sub = typedRegistry.components[parentName]?.subComponents?.[subName];
    return sub ? { name: `${parentName}.${subName}`, props: sub.props } : null;
  }
  const component =
    typedRegistry.components[componentName] ??
    typedRegistry.blocks?.[componentName];
  return component ? { name: component.name, props: component.props } : null;
};

/** Enums as `"a" | "b"`, anything else as its type. */
export const formatPropType = (prop: PropSchema): string =>
  prop.type === "enum" && prop.values
    ? prop.values.map((v) => `"${v}"`).join(" | ")
    : prop.type;

/** The default for display, or `"-"`. */
export const formatDefault = (prop: PropSchema): string => {
  if (prop.default === undefined) return "-";
  // Same output as kumo-docs-astro, including `String()` of an object default.
  const value = String(prop.default as string);
  if (prop.type === "enum" || prop.type === "string") return `"${value}"`;
  return value;
};

const missingProps = (component: string): never => {
  throw new Error(
    `kumo-effect-docs: effectProps("${component}") wasn't read at build time. Pass a string literal so plugins/highlight.ts can rewrite the call.`,
  );
};

/**
 * The props of an `@kumo-effect/kumo` component (`"Autocomplete"`) or part
 * (`"Autocomplete.Item"`), read from its source at build time by
 * `plugins/effect-props.ts`. Pass it to `PropsTable`'s `effect`.
 */
export const effectProps = (
  component: string,
  rows?: Readonly<Record<string, PropSchema>>,
): Readonly<Record<string, PropSchema>> => rows ?? missingProps(component);
