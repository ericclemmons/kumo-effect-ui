// Fixture-only: the Artifacts previews outside a block. Matches the demos in
// kumo-effect-docs/reference/artifacts-preview-demos.ts.
import type { Html } from "effect/ui/html";
import type { ArtifactsView } from "../blocks/artifacts/artifacts-context.ts";
import { ARTIFACTS_DEFAULT_LABELS } from "../blocks/artifacts/artifacts-labels.ts";
import {
  ArtifactsMarkdown,
  builtins,
  previews,
  PreviewSlot,
  type ArtifactsPreviewRenderInput,
} from "../blocks/artifacts/artifacts-previews.ts";
import type {
  ArtifactsFile,
  ArtifactsPreview,
} from "../blocks/artifacts/artifacts-types.ts";

interface PreviewDemoProps {
  /** A built-in preview's id, or `"broken"` for one that throws. */
  readonly preview?: string;
  readonly path: string;
  readonly text?: string;
  readonly url?: string;
  readonly size?: number;
  readonly isBinary?: boolean;
  readonly showCode?: boolean;
}

const broken: ArtifactsPreview = {
  id: "broken",
  match: { extensions: ["broken"] },
  render: () => {
    throw new Error("Broken preview");
  },
};

const fileOf = ({
  path,
  text = "",
  url,
  size,
  isBinary,
}: PreviewDemoProps): ArtifactsFile =>
  ({
    path,
    file: { contents: text },
    isBinary: Boolean(isBinary),
    ...(url !== undefined && { url }),
    ...(size !== undefined && { size }),
  }) as ArtifactsFile;

// A block with no repository open, as React's `<ArtifactsProvider props={{}}>`.
const emptyView = {
  props: {},
  labels: ARTIFACTS_DEFAULT_LABELS,
  queries: {},
  location: null,
  previews,
  renderFileIcon: undefined,
  renderDiff: undefined,
  ui: <T>(_key: string, initial: T) => initial,
  setUi: () => undefined,
} as unknown as ArtifactsView<never>;

const builtin = (id: string | undefined) =>
  (builtins as Record<string, ArtifactsPreview>)[id ?? ""];

export const ArtifactsMarkdownDemo = <M>(
  h: Html.H<M>,
  props: { source: string; path: string; plain?: boolean },
) => ArtifactsMarkdown(h, undefined, props);

export const ArtifactsPreviewDemo = <M>(
  h: Html.H<M>,
  props: PreviewDemoProps,
) => {
  const file = fileOf(props);
  const input: ArtifactsPreviewRenderInput = {
    path: file.path,
    text: file.file.contents,
    url: file.url,
    size: props.size ?? file.file.contents.length,
    file,
    linkTo: () => null,
    view: emptyView,
  };
  return builtin(props.preview)!.render(h, input) as never;
};

export const ArtifactsPreviewSlotDemo = <M>(
  h: Html.H<M>,
  props: PreviewDemoProps,
) =>
  PreviewSlot(h as Html.H<never>, emptyView, {
    preview: props.preview === "broken" ? broken : builtin(props.preview),
    file: fileOf(props),
    size: props.size,
    onShowCode: props.showCode ? ("showCode" as never) : undefined,
  }) as never;
