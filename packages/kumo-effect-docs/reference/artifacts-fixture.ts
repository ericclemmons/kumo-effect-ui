// React side of the ArtifactsFixture fixture component: the whole Artifacts
// block on the same made-up data as kumo-effect's src/fixtures/artifacts-fixture.ts.
import {
  artifactsFixtureProps,
  type ArtifactsFixtureProps,
} from "../../kumo-effect/src/fixtures/artifacts-fixture.ts";
import { Artifacts } from "../../kumo/src/blocks/artifacts/artifacts.tsx";

type ReactLike = {
  createElement: (type: any, props?: any, ...children: any[]) => unknown;
};

export const makeArtifactsFixture = (React: ReactLike) => ({
  ArtifactsFixture: (props: ArtifactsFixtureProps) =>
    React.createElement(Artifacts, artifactsFixtureProps(props)),
});
