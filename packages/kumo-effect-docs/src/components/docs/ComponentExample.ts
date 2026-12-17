import { cn } from "@kumo-effect/kumo";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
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
  { code, vrSection, vrTitle, children }: ComponentExampleProps<M, C>,
) => {
  const demo = "demo" in code ? code.demo : undefined;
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
  return h.div
    .class("not-prose overflow-hidden rounded-lg")
    .children(
      ComponentPreview(h, { attrs, children }),
      h.div.class("component-example-code").children(CodeBlock(h, { code })),
    );
};

/** Port of `ComponentSection.astro`. */
export const ComponentSection = <M, C extends View.Children<M>>(
  h: Html.H<M>,
  children: C,
) => h.section.class("mb-8").children(children);
