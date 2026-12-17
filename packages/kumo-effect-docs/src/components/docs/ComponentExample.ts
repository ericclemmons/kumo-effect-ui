import { cn } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Highlighted, HighlightedDemo } from "../../lib/highlight.ts";
import { CodeBlock } from "./CodeBlock.ts";

export interface ComponentPreviewProps<M, C extends View.Children<M>> {
  readonly className?: string | undefined;
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined;
  readonly children: C;
}

/** Port of `ComponentPreview.astro`: the bordered demo stage. */
export const ComponentPreview = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  { className, attrs = {}, children }: ComponentPreviewProps<M, C>,
) =>
  h.div
    .class(
      cn(
        "flex min-h-[120px] items-center justify-center rounded-t-lg border border-kumo-hairline bg-kumo-canvas p-6",
        className,
      ),
    )
    .attrs(attrs)
    .children(children);

// A component path for the demo, so a page can show two demos that each hold
// an unkeyed component of the same name.
const DemoScope = Html.component({
  name: "Demo",
  model: Schema.Struct({}),
  message: UiSchema.TaggedEnum({}),
  slots: ["demo"],
}).make({
  init: () => ({}),
  update: {},
  view: (h) => h.slots.demo ?? null,
});

// "ButtonLoadingDemo" → "button-loading"
const toKebabCase = (str: string) =>
  str
    .replace(/Demo$/, "")
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .toLowerCase();

// "ButtonLoadingDemo" → "Button Loading"
const toTitleCase = (str: string) =>
  str.replace(/Demo$/, "").replace(/([a-z])([A-Z])/g, "$1 $2");

export interface ComponentExampleProps<M, C extends View.Children<M>> {
  /** `demoCode("ButtonBasicDemo")`, or `highlight("tsx", `…`)` for a raw snippet. */
  readonly code: HighlightedDemo | Highlighted;
  readonly vrSection?: string | undefined;
  readonly vrTitle?: string | undefined;
  /**
   * Scopes the demo's components. Defaults to the demo name; a page that
   * shows one demo twice gives the repeat its own key.
   */
  readonly key?: string | undefined;
  /** The live demo. */
  readonly children: C;
}

/**
 * Port of `ComponentExample.astro`: a live demo above its React source.
 *
 * ```ts
 * ComponentExample(h, { code: demoCode("ButtonBasicDemo"), vrSection: "basic", vrTitle: "Basic", children: [ButtonBasicDemo(h)] })
 * ```
 */
export const ComponentExample = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  { code, vrSection, vrTitle, key, children }: ComponentExampleProps<M, C>,
) => {
  const demo = "demo" in code ? code.demo : undefined;
  const scope = key ?? demo;
  const section = vrSection ?? (demo ? toKebabCase(demo) : undefined);
  const title = vrTitle ?? (demo ? toTitleCase(demo) : undefined);
  const attrs = section
    ? {
        "data-vr-demo": "",
        "data-vr-section": section,
        "data-vr-title":
          title ||
          section.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      }
    : {};
  return h.div.class("not-prose overflow-hidden rounded-lg").children(
    ComponentPreview(h, {
      attrs,
      children: scope
        ? [DemoScope(h, { key: scope, slots: { demo: children } })]
        : children,
    }),
    h.div.class("component-example-code").children(CodeBlock(h, { code })),
  );
};

/** Port of `ComponentSection.astro`. */
export const ComponentSection = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  children: C,
) => h.section.class("mb-8").children(children);
