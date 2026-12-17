import type { Html } from "effect/ui/html";
import type { IconNode } from "../../icons/icon.ts";
import { Icon } from "../../icons/icon.ts";
import { FileIcon } from "../../icons/phosphor/File.ts";
import { cn } from "../../utils/cn.ts";
import {
  fileExtensions,
  fileGlyphs,
  fileNames,
  GLYPH_ID,
} from "./artifacts-file-glyphs.ts";
import { findPreviewIcon } from "./artifacts-previews.ts";
import type {
  ArtifactsNode,
  ArtifactsPreview,
  ArtifactsRender,
} from "./artifacts-types.ts";
import { baseName } from "./artifacts-utils.ts";

function hasIcon(icon: ArtifactsNode): boolean {
  return icon !== null && icon !== undefined && icon !== false;
}

// A named file (vite.config.ts) wins over a compound suffix (test.ts),
// which in turn wins over a single extension (ts).
export function fileKind(path: string) {
  const name = baseName(path).toLowerCase();
  const exact = fileNames.get(name);
  if (exact) return exact;
  for (
    let dot = name.indexOf(".");
    dot >= 0;
    dot = name.indexOf(".", dot + 1)
  ) {
    const kind = fileExtensions.get(name.slice(dot + 1));
    if (kind) return kind;
  }
  return undefined;
}

// The glyphs' attributes are already DOM names (`gradientUnits`,
// `stop-color`), so they're written as they are, unlike Phosphor's.
const glyphNode = <M>(h: Html.H<M>, node: IconNode, id: string): any => {
  const [tag, attributes] = node;
  const children = node.slice(2) as ReadonlyArray<IconNode>;
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(attributes))
    attrs[key] = String(value).replace(GLYPH_ID, id);
  return (h.el as any)(tag)
    .attrs(attrs)
    .children(...children.map((child) => glyphNode(h, child, id)));
};

export interface ArtifactsFileIconProps {
  path: string;
  className?: string | undefined;
  /**
   * Overrides file icons across the block (React's `FileIconView`). Returning
   * `null`, `undefined` or `false` falls back to the preview's or built-in icon.
   */
  renderFileIcon?: ArtifactsRender<string> | undefined;
  /** The previews whose `icon` applies to matching files. */
  previews?: readonly ArtifactsPreview[] | undefined;
}

export function ArtifactsFileIcon<M>(
  h: Html.H<M>,
  { path, className, renderFileIcon, previews = [] }: ArtifactsFileIconProps,
) {
  const override = renderFileIcon?.(h, path);
  const custom = hasIcon(override)
    ? override
    : findPreviewIcon(h, previews, path);
  if (hasIcon(custom)) {
    return h.span
      .attrs({ "aria-hidden": "true", "data-artifacts-file-icon": "custom" })
      .class(
        cn(
          "inline-flex size-4 shrink-0 items-center justify-center text-kumo-subtle [&>svg]:size-full",
          className,
        ),
      )
      .children(custom as any);
  }
  const kind = fileKind(path);
  if (!kind) {
    return Icon(h, FileIcon, {
      className: cn("shrink-0 text-kumo-subtle", className),
    }).attr("aria-hidden", "true");
  }
  const glyph = fileGlyphs[kind];
  const id = h.id("artifacts-glyph", path);
  return (h.svg as any)
    .attrs({
      "aria-hidden": "true",
      focusable: "false",
      "data-artifacts-file-icon": kind,
      viewBox: glyph.viewBox,
      width: "16",
      height: "16",
    })
    .class(cn("shrink-0 text-kumo-subtle", className))
    .children(...glyph.paths.map((node) => glyphNode(h, node, id)));
}
