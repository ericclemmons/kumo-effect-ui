// Auto-cleanup entry: unmounts everything before each test. Use ./pure to opt out.
import { beforeEach } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { cleanup, render } from "./pure.ts";

page.extend({
  renderEffect: render,
  [Symbol.for("vitest:component-cleanup")]: cleanup,
});
beforeEach(async () => {
  await cleanup();
});

declare module "vitest/browser" {
  interface BrowserPage {
    /** `render` from vitest-browser-effect-ui (`page.render` is taken by vitest-browser-react). */
    renderEffect: typeof render;
  }
}

export { cleanup, render } from "./pure.ts";
export type { RenderOptions, RenderResult, RootComponent } from "./pure.ts";
