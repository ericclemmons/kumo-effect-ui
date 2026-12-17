// The Artifacts block's React modules, merged so fixtures can render its
// parts (`ArtifactsEmpty`, `FileTree`, `ArtifactsDiff`…) one at a time. The
// block's entry only exports the browser and its diff and compare views.
import * as Actions from "../../kumo/src/blocks/artifacts/artifacts-actions.tsx";
import * as Artifacts from "../../kumo/src/blocks/artifacts/artifacts.tsx";
import * as Authors from "../../kumo/src/blocks/artifacts/artifacts-authors.tsx";
import * as Code from "../../kumo/src/blocks/artifacts/artifacts-code.tsx";
import * as Commits from "../../kumo/src/blocks/artifacts/artifacts-commits.tsx";
import * as Diff from "../../kumo/src/blocks/artifacts/artifacts-diff.tsx";
import * as FileIcon from "../../kumo/src/blocks/artifacts/artifacts-file-icon.tsx";
import * as FileTree from "../../kumo/src/blocks/artifacts/file-tree.tsx";
import * as Previews from "../../kumo/src/blocks/artifacts/artifacts-previews.tsx";
import * as Shared from "../../kumo/src/blocks/artifacts/artifacts-shared.tsx";
import * as Tokens from "../../kumo/src/blocks/artifacts/artifacts-tokens.tsx";

export const ArtifactsModules = {
  ...Actions,
  ...Authors,
  ...Code,
  ...Commits,
  ...Diff,
  ...FileIcon,
  ...FileTree,
  ...Previews,
  ...Shared,
  ...Tokens,
  ...Artifacts,
} as Record<string, unknown>;
