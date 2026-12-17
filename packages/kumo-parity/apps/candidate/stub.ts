import type { FixtureNode } from "../../fixtures/spec.ts";
import { MissingComponentError } from "../shared/harness.ts";

export function mount(_root: HTMLElement, tree: FixtureNode): void {
  throw new MissingComponentError(
    `No candidate module found (needed ${tree.type})`,
  );
}
