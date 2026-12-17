# vitest-browser-effect-ui

`render()` for Effect UI components in [Vitest Browser Mode](https://vitest.dev/guide/browser/), modelled on [`vitest-browser-react`](https://github.com/vitest-dev/vitest-browser-react).

```ts
import { render } from "vitest-browser-effect-ui";

test("counts", async () => {
  const screen = await render(Counter, { props: { start: 1 } });
  await screen.getByRole("button", { name: "+" }).click();
  await expect.element(screen.getByText("2")).toBeVisible();
  await screen.rerender({ start: 5 });
});
```

- `render(component, { props, container, baseElement, mountOptions })` mounts with `BrowserHost.mountEffect` in its own Scope and returns locators (`getByRole`, …), `locator`, `root`, `rerender(props)`, `unmount()` and `asFragment()`.
- The main entry unmounts everything before each test; `vitest-browser-effect-ui/pure` does not.
