import fs from "node:fs";
import { readDemos, type Demo } from "./demos.ts";
import {
  BASE_TREES,
  IGNORED_ENUMS,
  MATRIX_ROOT_PROPS,
  INTERACTIVE,
  PRIMARY_AXES,
  PSEUDO_STATES,
  SCRIPTS,
  STATE_PROPS,
} from "./recipes.ts";
import {
  FIXTURE_SPEC_VERSION,
  type Fixture,
  type FixtureFile,
  type FixtureNode,
  type PropValue,
} from "./spec.ts";

interface RegistryProp {
  type: string;
  values?: string[];
  default?: string;
}
interface Registry {
  components: Record<
    string,
    { name: string; props?: Record<string, RegistryProp> }
  >;
}

export interface BuildOptions {
  kumoVersion: string;
  /** Path to the published package's `ai/component-registry.json`. */
  registryPath: string;
  demosDir: string;
  /** Export names of the published package. Demos using other components are skipped. */
  kumoExports?: Set<string>;
  /** Export names of `@phosphor-icons/react`. Icon types are normalized to their `…Icon` name. */
  iconExports?: Set<string>;
}

export function buildFixtures({
  kumoVersion,
  registryPath,
  demosDir,
  kumoExports,
  iconExports,
}: BuildOptions): FixtureFile {
  const registry = JSON.parse(
    fs.readFileSync(registryPath, "utf8"),
  ) as Registry;
  const demos = readDemos(demosDir);
  if (kumoExports && iconExports) {
    const knownTypes = new Set([...kumoExports, ...iconExports]);
    for (const demo of demos) {
      if (demo.tree) normalizeIcons(demo.tree, kumoExports, iconExports);
      const unknown = demo.tree && unknownType(demo.tree, knownTypes);
      if (unknown) {
        demo.error = `uses ${unknown}, which is not exported by @cloudflare/kumo`;
        delete demo.tree;
      }
    }
  }
  const fixtures: Fixture[] = [];
  const skipped: FixtureFile["skipped"] = [];

  for (const [name, component] of Object.entries(registry.components)) {
    const base =
      BASE_TREES[name] ??
      demos
        .map((demo) => demo.tree && matrixBase(demo.tree, name))
        .find(Boolean);
    if (!base) continue;
    fixtures.push(...matrix(name, component.props ?? {}, base));
  }

  // Scripts were written against each component's first static demo; a
  // component with no static demo gets them on its first `$demo`.
  const scripted = new Set<string>();
  const ordered = [
    ...demos.filter((demo) => demo.tree),
    ...demos.filter((demo) => !demo.tree),
  ];
  const scriptsFor = new Map<Demo, Fixture["interactions"]>();
  for (const demo of ordered) {
    if (scripted.has(demo.component) || !SCRIPTS[demo.component]) continue;
    scripted.add(demo.component);
    scriptsFor.set(demo, SCRIPTS[demo.component]);
  }
  for (const demo of demos) {
    const scripts = scriptsFor.get(demo);
    fixtures.push({
      id: `${kebab(demo.component)}--demo-${kebab(demo.name.replace(/Demo$/, ""))}`,
      component: demo.component,
      source: "example",
      title: demo.name,
      // Demos the converter can't make static are rendered whole on each side.
      tree: demo.tree ?? {
        type: "$demo",
        props: { file: demo.file.replace(/\.tsx$/, ""), name: demo.name },
      },
      viewports: ["desktop", "mobile"],
      focusOrder: true,
      ...(scripts && { interactions: scripts }),
    });
  }

  const seen = new Set<string>();
  for (const fixture of fixtures) {
    if (seen.has(fixture.id))
      throw new Error(`Duplicate fixture id ${fixture.id}`);
    seen.add(fixture.id);
  }

  return {
    specVersion: FIXTURE_SPEC_VERSION,
    kumoVersion,
    generatedAt: new Date().toISOString(),
    fixtures,
    skipped,
  };
}

function matrix(
  name: string,
  props: Record<string, RegistryProp>,
  base: FixtureNode,
): Fixture[] {
  const enums = Object.entries(props).filter(
    ([key, prop]) =>
      prop.type === "enum" && prop.values?.length && !IGNORED_ENUMS.has(key),
  );
  const primary = enums.filter(([key]) => PRIMARY_AXES.includes(key));
  const secondary = enums.filter(([key]) => !PRIMARY_AXES.includes(key));
  const states = STATE_PROPS.filter((key) => props[key]?.type === "boolean");
  const out: Fixture[] = [];
  const add = (
    set: Record<string, PropValue>,
    extra: Partial<Fixture> = {},
  ) => {
    const suffix = Object.entries(set).map(([key, value]) =>
      value === true
        ? kebab(key)
        : `${kebab(key)}-${JSON.stringify(value).replace(/"/g, "")}`,
    );
    out.push({
      id: [kebab(name), ...suffix].join("--") || kebab(name),
      component: name,
      source: "matrix",
      title: `${name} ${suffix.join(" ") || "default"}`.trim(),
      tree: withProps(base, name, set),
      ...extra,
    });
  };

  const combos = primary.reduce<Array<Record<string, PropValue>>>(
    (acc, [key, prop]) =>
      acc.flatMap((combo) =>
        prop.values!.map((value) => ({ ...combo, [key]: value })),
      ),
    [{}],
  );
  for (const combo of combos) {
    add(
      combo,
      INTERACTIVE.has(name)
        ? {
            interactions: PSEUDO_STATES,
            focusOrder: Object.keys(combo).length === 0,
          }
        : {},
    );
    for (const state of states) add({ ...combo, [state]: true });
  }
  for (const [key, prop] of secondary) {
    for (const value of prop.values!)
      if (value !== prop.default) add({ [key]: value });
  }
  return out;
}

/**
 * The smallest subtree that renders `type` on its own: the node plus any
 * enclosing compound parts (`Dialog.Root`) and providers.
 */
function matrixBase(tree: FixtureNode, type: string): FixtureNode | undefined {
  const path = findPath(tree, type);
  if (!path) return undefined;
  let index = path.length - 1;
  const [family] = type.split(".");
  while (
    index > 0 &&
    (path[index - 1]!.type.startsWith(`${family}.`) ||
      /Provider$/.test(path[index - 1]!.type))
  )
    index--;
  const base = structuredClone(path[index]!);
  const rootProps = MATRIX_ROOT_PROPS[type];
  if (rootProps) {
    const root = findNode(base, rootProps.type);
    if (root) root.props = { ...root.props, ...rootProps.props };
  }
  return base;
}

function findPath(node: FixtureNode, type: string): FixtureNode[] | undefined {
  if (node.type === type) return [node];
  for (const child of node.children ?? []) {
    if (typeof child === "string") continue;
    const found = findPath(child, type);
    if (found) return [node, ...found];
  }
  return undefined;
}

/**
 * Rename icons to their `…Icon` export (`X` → `XIcon`) so a type is never
 * ambiguous: Phosphor also exports names like `Empty` and `Table`.
 */
function normalizeIcons(
  node: FixtureNode,
  kumo: Set<string>,
  icons: Set<string>,
) {
  const rename = (name: string) =>
    !kumo.has(name) && !name.endsWith("Icon") && icons.has(`${name}Icon`)
      ? `${name}Icon`
      : name;
  node.type = rename(node.type);
  for (const child of node.children ?? [])
    if (typeof child !== "string") normalizeIcons(child, kumo, icons);
  for (const value of Object.values(node.props ?? {})) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    if ("$element" in value)
      normalizeIcons(value.$element as FixtureNode, kumo, icons);
    else if ("$icon" in value && typeof value.$icon === "string")
      value.$icon = rename(value.$icon);
  }
}

function unknownType(
  node: FixtureNode,
  known: Set<string>,
): string | undefined {
  const [head] = node.type.split(".");
  if (node.type !== "Fragment" && /^[A-Z]/.test(node.type) && !known.has(head!))
    return node.type;
  for (const child of node.children ?? []) {
    if (typeof child === "string") continue;
    const found = unknownType(child, known);
    if (found) return found;
  }
  for (const value of Object.values(node.props ?? {})) {
    if (value && typeof value === "object" && "$element" in value) {
      const found = unknownType(value.$element as FixtureNode, known);
      if (found) return found;
    }
  }
  return undefined;
}

/** Depth-first search for the first node of `type`, including `$element` props. */
function findNode(node: FixtureNode, type: string): FixtureNode | undefined {
  if (node.type === type) return node;
  for (const child of node.children ?? []) {
    if (typeof child === "string") continue;
    const found = findNode(child, type);
    if (found) return found;
  }
  for (const value of Object.values(node.props ?? {})) {
    if (value && typeof value === "object" && "$element" in value) {
      const found = findNode(value.$element as FixtureNode, type);
      if (found) return found;
    }
  }
  return undefined;
}

function withProps(
  node: FixtureNode,
  type: string,
  set: Record<string, PropValue>,
): FixtureNode {
  const clone = structuredClone(node);
  const target = findNode(clone, type) ?? clone;
  const props = { ...target.props };
  for (const key of [...PRIMARY_AXES, ...STATE_PROPS]) delete props[key];
  target.props = { ...props, ...set };
  return clone;
}

export function kebab(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}
