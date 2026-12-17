import type { ParityWindowState } from "./spec.ts";

declare global {
  interface Window {
    __parity?: ParityWindowState;
    /** Resolves when the DOM has been quiet for `quietMs` and two frames have painted. */
    __parityMutations?: number;
    __parityIdle?: (quietMs?: number) => Promise<void>;
  }
}
