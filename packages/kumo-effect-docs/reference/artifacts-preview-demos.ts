// Fixture-only React wrappers for the Artifacts previews, which read the
// block's context or take functions. kumo-effect's
// src/fixtures/artifacts-previews-demo.ts has the same names. React comes in
// as an argument: this package doesn't depend on React.
import { ArtifactsProvider } from "../../kumo/src/blocks/artifacts/artifacts-context.tsx";
import {
  ArtifactsMarkdown,
  builtins,
  PreviewSlot,
} from "../../kumo/src/blocks/artifacts/artifacts-previews.tsx";

type ReactLike = {
  createElement: (type: any, props?: any, ...children: any[]) => unknown;
};

export interface ArtifactsPreviewDemoProps {
  /** A built-in preview's id, or `"broken"` for one that throws. */
  readonly preview?: string;
  readonly path: string;
  readonly text?: string;
  readonly url?: string;
  /** Bytes; the text's length by default. */
  readonly size?: number;
  readonly isBinary?: boolean;
  /** Offer Show code in the failure note. */
  readonly showCode?: boolean;
}

const broken = {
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
}: ArtifactsPreviewDemoProps) => ({
  path,
  file: { contents: text },
  isBinary: Boolean(isBinary),
  ...(url !== undefined && { url }),
  ...(size !== undefined && { size }),
});

export const makeArtifactsPreviewDemos = (React: ReactLike) => {
  const inBlock = (child: unknown) =>
    React.createElement(ArtifactsProvider, { props: {} }, child);

  /** `ArtifactsMarkdown` inside a block with no repository open. */
  const ArtifactsMarkdownDemo = (props: {
    source: string;
    path: string;
    plain?: boolean;
  }) => inBlock(React.createElement(ArtifactsMarkdown, props));

  /** A built-in preview's `render`, as the file view calls it. */
  const ArtifactsPreviewDemo = (props: ArtifactsPreviewDemoProps) => {
    const file = fileOf(props);
    const preview = (builtins as Record<string, any>)[props.preview ?? ""];
    const Render = () =>
      preview.render({
        path: file.path,
        text: file.file.contents,
        url: file.url,
        size: props.size ?? file.file.contents.length,
        file,
        linkTo: () => null,
      });
    return inBlock(React.createElement(Render));
  };

  /** `PreviewSlot`: its size gate and its failure note. */
  const ArtifactsPreviewSlotDemo = (props: ArtifactsPreviewDemoProps) => {
    const preview =
      props.preview === "broken"
        ? broken
        : (builtins as Record<string, any>)[props.preview ?? ""];
    return inBlock(
      React.createElement(PreviewSlot, {
        preview,
        file: fileOf(props),
        size: props.size,
        onShowCode: props.showCode ? () => undefined : undefined,
      }),
    );
  };

  return {
    ArtifactsMarkdownDemo,
    ArtifactsPreviewDemo,
    ArtifactsPreviewSlotDemo,
  };
};
