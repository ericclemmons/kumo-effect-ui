// Mirror of the oracle's fixture contract (packages/kumo-parity/fixtures).
// Replace with an import from there once it lands on main.

/** A node of fixture content: text, a Phosphor icon by name, or a component. */
export type FixtureNode =
  | string
  | number
  | { readonly icon: string }
  | {
      readonly component: string;
      readonly props?: Readonly<Record<string, unknown>>;
      readonly children?: FixtureNode | ReadonlyArray<FixtureNode>;
    };

export type FixtureStep = (
  | { readonly press: string }
  | { readonly click: string }
  | { readonly focus: string }
  | { readonly hover: string }
  /** Hovers the first element with this exact text. */
  | { readonly hoverText: string }
  /** Moves the mouse to viewport coordinates. */
  | { readonly mouse: readonly [number, number] }
  | { readonly type: string }
) & { readonly wait?: number };

export interface Fixture {
  readonly id: string;
  readonly component: string;
  readonly props?: Readonly<Record<string, unknown>>;
  readonly children?: FixtureNode | ReadonlyArray<FixtureNode>;
  readonly state?: string;
  readonly themes?: ReadonlyArray<"light" | "dark">;
  readonly viewport?: { readonly width: number; readonly height: number };
  readonly steps?: ReadonlyArray<FixtureStep>;
}
