import { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** One SVG element of an icon: tag, attributes, children. */
export interface IconNode extends ReadonlyArray<
  string | Readonly<Record<string, string | number>> | IconNode
> {
  readonly 0: string;
  readonly 1: Readonly<Record<string, string | number>>;
}

export type IconWeight =
  | "thin"
  | "light"
  | "regular"
  | "bold"
  | "fill"
  | "duotone";

/** A Phosphor icon as data, generated from `@phosphor-icons/react`. */
export interface IconData {
  readonly name: string;
  readonly weights: Readonly<
    Partial<Record<IconWeight, ReadonlyArray<IconNode>>>
  >;
}

export interface IconOptions {
  /** Width and height. @default "1em" */
  readonly size?: string | number | undefined;
  readonly weight?: IconWeight | undefined;
  /** @default "currentColor" */
  readonly color?: string | undefined;
  readonly mirrored?: boolean | undefined;
  readonly className?: string | undefined;
  readonly alt?: string | undefined;
}

/** Anything a Kumo prop accepts as an icon: icon data, a view function, or rendered view content. */
export type IconProp<M> =
  | IconData
  | ((h: Html.H<M>) => unknown)
  | View.Input<M, any>;

const kebab = (name: string) =>
  name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const renderNode = <M>(h: Html.H<M>, node: IconNode): any => {
  const [tag, attributes] = node;
  const children = node.slice(2) as ReadonlyArray<IconNode>;
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(attributes)) {
    attrs[key === "className" ? "class" : kebab(key)] = String(value);
  }
  return (h.el as any)(tag)
    .attrs(attrs)
    .children(...children.map((child) => renderNode(h, child)));
};

/**
 * Renders a Phosphor icon with the same markup as `@phosphor-icons/react`'s
 * SSR component: `<svg xmlns width height fill viewBox>` then the weight's
 * elements.
 */
export const Icon = <M>(
  h: Html.H<M>,
  icon: IconData,
  options: IconOptions = {},
) => {
  const size = String(options.size ?? "1em");
  const nodes = icon.weights[options.weight ?? "regular"] ?? [];
  return h.svg
    .attrs({
      xmlns: "http://www.w3.org/2000/svg",
      width: size,
      height: size,
      fill: options.color ?? "currentColor",
      viewBox: "0 0 256 256",
      transform: options.mirrored ? "scale(-1, 1)" : undefined,
    })
    .class(options.className)
    .children(
      options.alt ? h.el("title", options.alt) : null,
      ...nodes.map((node) => renderNode(h, node)),
    );
};

export const isIconData = (value: unknown): value is IconData =>
  typeof value === "object" &&
  value !== null &&
  "weights" in value &&
  "name" in value;

/** Renders a Kumo `icon` prop. */
export const renderIconProp = <M>(
  h: Html.H<M>,
  icon: IconProp<M> | null | undefined,
): any => {
  if (icon == null) return null;
  if (isIconData(icon)) return Icon(h, icon);
  if (typeof icon === "function" && !View.isElementBuilder(icon))
    return (icon as (h: Html.H<M>) => unknown)(h);
  return icon;
};
