/**
 * Kumo parity fixture contract (v2: adds `$demo` nodes).
 *
 * Shared by the reference app (React + @cloudflare/kumo@latest from npm) and
 * the candidate app (the Effect UI port in packages/kumo-effect). Both render
 * the same `fixtures.json`; the oracle compares them in headless Chromium.
 *
 * Keep this file framework-neutral and JSON-only: no functions, no React, no Effect.
 */

export const FIXTURE_SPEC_VERSION = 2;

/** A JSON value allowed as a prop. Special objects are tagged with a `$` key. */
export type PropValue =
  | string
  | number
  | boolean
  | null
  | PropValue[]
  | { [key: string]: PropValue }
  | IconRef
  | ElementRef
  | ModuleRef;

/** A Phosphor icon component, by its `…Icon` export name (for example `PlusIcon`). */
export interface IconRef {
  $icon: string;
}

/** A module the consumer imports and passes in, such as `echarts={echarts}`. */
export interface ModuleRef {
  $module: "echarts";
}

/** A prop whose value is an element, for example `icon={<PlusIcon />}`. */
export interface ElementRef {
  $element: FixtureNode;
}

/**
 * A framework-neutral element tree.
 *
 * - `type` is an intrinsic tag (`div`, `span`) when it starts with a lowercase
 *   letter, otherwise a Kumo export path such as `Button`, `Select.Option` or
 *   `Dialog.Root`. Phosphor icons always use their `…Icon` export name (`PlusIcon`).
 * - `type: "$demo"` (see `DemoNode`) renders a whole docs demo by name instead
 *   of a static tree. It is always the root of a fixture tree.
 * - Props use React names (`className`, `htmlFor`, `aria-*`). The candidate maps
 *   them to its own names. Event handlers are never included: fixtures are
 *   uncontrolled, so state lives inside the components.
 */
export interface FixtureNode {
  type: string;
  props?: Record<string, PropValue>;
  children?: Array<FixtureNode | string>;
}

/**
 * A docs demo the static converter can't turn into a tree (render props,
 * runtime code, local helpers). Each side renders its own copy of the demo:
 *
 * - reference: export `name` of
 *   `packages/kumo-docs-astro/src/components/demos/<file>.tsx`
 * - candidate: export `name` of `packages/kumo-effect-docs/src/demos/<file>.ts`
 *   (a candidate that has no such export throws `MissingComponentError`)
 *
 * `file` is the path under the demos directory without its extension, for
 * example `ComboboxDemo` or `Chart/ChartDemo`.
 */
export interface DemoNode extends FixtureNode {
  type: "$demo";
  props: { file: string; name: string };
}

/** An element to act on. Resolved inside the whole page (portals included). */
export type Target =
  | { role: string; name?: string; nth?: number }
  | { text: string; nth?: number }
  | { label: string; nth?: number }
  | { css: string; nth?: number };

/** One scripted interaction. A snapshot (screenshot + ARIA tree) follows each step. */
export type Step =
  | { kind: "hover"; target: Target }
  | { kind: "click"; target: Target }
  | { kind: "mousedown"; target: Target }
  | { kind: "focus"; target: Target }
  | { kind: "press"; key: string; times?: number }
  | { kind: "type"; text: string };

export interface Interaction {
  /** Stable state name, for example `hover`, `open`, `arrow-down-2`, `escape`. */
  name: string;
  steps: Step[];
}

export type FixtureSource = "matrix" | "example" | "script";

export interface Fixture {
  /** Stable, URL-safe ID, for example `button--variant-primary--size-sm`. */
  id: string;
  /** Registry component name, for example `Button`. */
  component: string;
  source: FixtureSource;
  /** Human label for reports. */
  title: string;
  tree: FixtureNode;
  /** Scripted states. Each interaction starts from a fresh render. */
  interactions?: Interaction[];
  /** Viewport names from `VIEWPORTS`. Defaults to `["desktop"]`. */
  viewports?: ViewportName[];
  /** Record the Tab focus order of the fixture. */
  focusOrder?: boolean;
}

export type Theme = "light" | "dark";
export const THEMES: Theme[] = ["light", "dark"];

export type ViewportName = "desktop" | "mobile";
export const VIEWPORTS: Record<
  ViewportName,
  { width: number; height: number }
> = {
  desktop: { width: 1024, height: 768 },
  mobile: { width: 390, height: 844 },
};

export interface FixtureFile {
  specVersion: typeof FIXTURE_SPEC_VERSION;
  /** Exact @cloudflare/kumo version the inventory was built from. */
  kumoVersion: string;
  generatedAt: string;
  fixtures: Fixture[];
  /** Registry examples that could not be turned into fixtures, with the reason. */
  skipped: Array<{ component: string; index: number; reason: string }>;
}

/**
 * Page contract, implemented by both apps:
 *
 * - URL: `/?fixture=<id>&theme=<light|dark>`
 * - The app sets `data-mode` on `<html>` and renders the tree into `#root`.
 * - When rendering is done (fonts loaded, two frames painted) it sets
 *   `window.__parity = { status: "ready" }`. On failure it sets
 *   `{ status: "missing" | "error", message }`. `missing` means the candidate
 *   does not implement a component used by the tree.
 *
 * Candidate module contract (`@cloudflare/kumo-effect/parity`):
 *
 * ```ts
 * export function mount(root: HTMLElement, tree: FixtureNode): void | Promise<void>;
 * ```
 *
 * Throw `new MissingComponentError(type)` (any error with
 * `name === "MissingComponentError"`) when a node type is not implemented.
 * The module also imports its own CSS.
 */
export interface ParityWindowState {
  status: "ready" | "missing" | "error";
  message?: string;
}
