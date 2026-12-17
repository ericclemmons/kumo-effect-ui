// render() for Effect UI in Vitest Browser Mode, mirroring vitest-browser-react:
// it mounts a root component into a container, returns locators for it, and
// rerenders (new props), unmounts and cleans up.
import { Effect, Exit, Scope } from "effect";
import { BrowserHost } from "effect/ui/html";
import {
  page,
  server,
  utils,
  type Locator,
  type LocatorSelectors,
} from "vite-plus/test/browser";

const debug: typeof utils.debug = (...args) => utils.debug(...args);

/** Any Effect UI root component `BrowserHost.mountEffect` accepts. */
export type RootComponent = Parameters<typeof BrowserHost.mountEffect>[0];

export interface RenderOptions<Props = unknown> {
  props?: Props;
  /** Where to mount. Default: a new `<div>` appended to `baseElement`. */
  container?: HTMLElement;
  /** Root for the returned queries. Default: `document.body`. */
  baseElement?: HTMLElement;
  /** Passed to `BrowserHost.mountEffect` (for example a distinct `key` for repeated mounts). */
  mountOptions?: Parameters<typeof BrowserHost.mountEffect>[3];
}

export interface RenderResult<Props = unknown> extends LocatorSelectors {
  container: HTMLElement;
  baseElement: HTMLElement;
  locator: Locator;
  /** The mounted root: read its Model, send it messages. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  root: any;
  debug: typeof debug;
  /** Re-render with new props (`root.setProps`), then wait for the DOM to update. */
  rerender: (props: Props) => Promise<void>;
  unmount: () => Promise<void>;
  asFragment: () => DocumentFragment;
}

let idx = 0;
const ensureTestId = (element: HTMLElement) => {
  const attribute = server.config.browser.locators.testIdAttribute;
  if (!element.hasAttribute(attribute))
    element.setAttribute(attribute, `__vitest_effect_${idx++}__`);
};

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const mounted = new Set<() => Promise<void>>();

const mark = (locator: Locator, name: string) =>
  (locator as Locator & { mark?: (name: string) => Promise<void> }).mark?.(
    name,
  );

export async function render<Props = unknown>(
  component: RootComponent,
  { props, container, baseElement, mountOptions }: RenderOptions<Props> = {},
): Promise<RenderResult<Props>> {
  baseElement ??= document.body;
  container ??= baseElement.appendChild(document.createElement("div"));
  ensureTestId(baseElement);
  ensureTestId(container);
  const scope = Effect.runSync(Scope.make());
  const root = await Effect.runPromise(
    BrowserHost.mountEffect(
      component,
      (props ?? {}) as never,
      container,
      mountOptions as never,
    ).pipe(Scope.provide(scope)) as Effect.Effect<unknown>,
  );
  await frame();
  const locator = page.elementLocator(container);
  await mark(locator, "effect-ui.render");
  let open = true;
  const unmount = async () => {
    if (!open) return;
    open = false;
    mounted.delete(unmount);
    await Effect.runPromise(Scope.close(scope, Exit.void));
    await mark(locator, "effect-ui.unmount");
  };
  mounted.add(unmount);
  return {
    container,
    baseElement,
    locator,
    root,
    debug,
    rerender: async (next) => {
      (root as { setProps: (p: Props) => void }).setProps(next);
      await frame();
      await mark(locator, "effect-ui.rerender");
    },
    unmount,
    asFragment: () =>
      document.createRange().createContextualFragment(container.innerHTML),
    ...utils.getElementLocatorSelectors(baseElement),
  };
}

/** Unmount everything `render` mounted and remove containers it created. */
export async function cleanup() {
  for (const unmount of [...mounted]) await unmount();
}
