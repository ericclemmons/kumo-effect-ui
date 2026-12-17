// Fixture-only: the whole Artifacts block on the docs demos' made-up data.
// Matches ArtifactsFixture in kumo-effect-docs/reference/artifacts-fixture.ts.
import type { Html } from "effect/ui/html";
import { Artifacts } from "../blocks/artifacts/artifacts.ts";
import type { ArtifactsLocation } from "../blocks/artifacts/artifacts-types.ts";
import {
  createDemoApi,
  DEMO_NAMESPACES,
  demoProps,
  type DemoMode,
} from "./artifacts-mock.ts";

export interface ArtifactsFixtureProps {
  readonly namespace?: string | ReadonlyArray<string> | undefined;
  /** The mock's mode. Default `"instant"`. */
  readonly mode?: DemoMode | undefined;
  readonly defaultLocation?: ArtifactsLocation | null | undefined;
  /** Leave out the write callbacks. */
  readonly readOnly?: boolean | undefined;
  /** Leave out these loaders, such as `["commitDiff", "compare", "tokens"]`. */
  readonly without?: ReadonlyArray<string> | undefined;
  readonly className?: string | undefined;
}

/** The loader and action props a fixture passes, on both sides. */
export const artifactsFixtureProps = (props: ArtifactsFixtureProps) => {
  const namespace = props.namespace ?? DEMO_NAMESPACES[0];
  const all = demoProps(
    createDemoApi({
      namespace: typeof namespace === "string" ? namespace : namespace[0]!,
      mode: props.mode ?? "instant",
    }),
  ) as Record<string, unknown>;
  const writes = new Set([
    "onCreateRepo",
    "onForkRepo",
    "onDeleteRepo",
    "onCreateToken",
    "onRevokeToken",
    "onImportRepo",
  ]);
  const without = new Set(props.without ?? []);
  return {
    ...Object.fromEntries(
      Object.entries(all).filter(
        ([key]) => !without.has(key) && !(props.readOnly && writes.has(key)),
      ),
    ),
    namespace,
    ...(props.defaultLocation !== undefined && {
      defaultLocation: props.defaultLocation,
    }),
    ...(props.className !== undefined && { className: props.className }),
  };
};

export const ArtifactsFixture = <M>(
  h: Html.H<M>,
  props: ArtifactsFixtureProps,
) => Artifacts(h, artifactsFixtureProps(props) as never);
