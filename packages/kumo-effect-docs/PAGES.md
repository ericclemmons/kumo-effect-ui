# Adding a docs page

Each page under `kumo-docs-astro/src/pages/components/<slug>.mdx` becomes one
file here: `src/pages/components/<slug>.ts`. Adding that file adds the
`/components/<slug>` route, its prerendered HTML, its title and its table of
contents. You don't edit `App.ts`, `routes.ts` or `entry.server.ts`.

`src/pages/components/button.ts` is the worked example. Copy it.

## 1. Port the demos

Port `kumo-docs-astro/src/components/demos/<Name>Demo.tsx` to
`src/demos/<Name>Demo.ts`. Keep every export name, since `demoCode("…")` finds
the React snippet by that name.

```ts
// src/demos/SwitchDemo.ts
import { Switch } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const SwitchBasicDemo = <M>(h: Html.H<M>) =>
  Switch(h, { key: "basic", props: { label: "Wi-Fi" } });
```

A demo that holds state (an open dialog, a controlled input) is an
`Html.component`. Give each instance a distinct `key`.

## 2. Write the page

```ts
// src/pages/components/switch.ts
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { CodeBlock } from "../../components/docs/CodeBlock.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import { SwitchBasicDemo } from "../../demos/SwitchDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "switch",
  title: "Switch", // frontmatter
  description: "…", // frontmatter
  sourceFile: "components/switch", // frontmatter
  baseUIComponent: "switch", // frontmatter, if any
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("SwitchBasicDemo"),
          vrSection: "basic", // the MDX's data-vr-section, if any
          vrTitle: "Basic",
          children: [SwitchBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        CodeBlock(h, {
          code: highlight("tsx", `import { Switch } from "@cloudflare/kumo";`),
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Switch" }),
      ]),
    ];
  },
});
```

How MDX maps to the helpers on `d`:

| MDX                               | Here                                           |
| --------------------------------- | ---------------------------------------------- |
| `## Title` / `###` / `####`       | `d.h2("Title")` / `d.h3` / `d.h4`              |
| Markdown paragraph                | `d.p("Text with \`code\` and **bold**")`       |
| `<p>` + Markdown paragraph inside | `...d.jsxP("…")` (see below)                   |
| ` ```tsx ` fenced block           | `d.code(highlight("tsx", \`…\`))`              |
| `<CodeBlock code={…} lang="tsx">` | `CodeBlock(h, { code: highlight("tsx", …) })`  |
| `<ComponentExample demo="X">`     | `ComponentExample(h, { code: demoCode("X") })` |
| `<ComponentSection>`              | `ComponentSection(h, [...])`                   |
| `<PropsTable component="X">`      | `PropsTable(h, { component: "X" })`            |
| `<Callout>` / `<Heading>`         | `Callout(...)` / `Heading(...)`                |

Rules that keep the page pixel-identical:

- Copy prose from the rendered page (`curl localhost:4321/components/<slug>`),
  not the `.mdx`: MDX turns `'` into `’` and keeps the source line breaks.
- Headings get github-slugger ids in order, as Astro does, so add them in
  page order and only through `d.h2/h3/h4`.
- MDX renders `<p>` wrapping a Markdown paragraph as `<p><p>…</p></p>`. The
  browser turns that into an empty `<p>`, the paragraph, then an empty `<p>`,
  and their margins show. `d.jsxP` renders exactly that.

## 3. Highlighting

`highlight(lang, code)` and `demoCode(name)` run Shiki at build time
(`plugins/highlight.ts`, same themes and options as Astro). Pass **string
literals**: the plugin rewrites the call. A computed argument throws at
runtime with a message saying so.

`demoCode` extracts the snippet from the `.tsx` demo in kumo-docs-astro, the
same way kumo-ui.com does, so the code shown is the React source. To show the
Effect UI source and props instead, see [EFFECT_DOCS.md](./EFFECT_DOCS.md).

## 4. The home tile

Add `demo` to your component's tile in `src/home/HomeGrid.ts`, copied from
`HomeGrid.tsx`. Tiles without one render the name only.

## 5. Check parity

```sh
pnpm --filter @cloudflare/kumo-docs-astro dev          # :4321
pnpm --filter @kumo-effect/docs dev                     # :4400
pnpm --filter @kumo-effect/docs page-parity /components/<slug>
```

It compares the canonical DOM after hydration and full-page screenshots in
light and dark at 1440 and 390 px. Diffs go to `.parity/`. Add
`--effect http://localhost:<port>` if your docs server uses another port, and
`--dom-only` for a fast loop.

`PropsTable` reads `packages/kumo/ai/component-registry.json`, which is
generated. Run `pnpm --filter @cloudflare/kumo-docs-astro codegen:demos` and
then `pnpm --filter @cloudflare/kumo codegen:registry` once per checkout.
