# Showing Effect UI code on a docs page

Samples name the port by its npm name, `@ericclemmons/kumo-effect-ui`
(published from github.com/ericclemmons/kumo-effect-ui; not published yet).
The workspace package stays `@kumo-effect/kumo`: demos import that, and the
sample loader shows it as the npm name, in one place (`published` /
`publishedIn` and `PUBLISHED_PACKAGE` in `plugins/effect-demo-snippet.ts`):
`effectDemoCode` rewrites the demo's import specifiers, and
`effectCode(highlight(…))` rewrites any quoted `@kumo-effect/kumo` specifier.
So a hand-written snippet may use either name.
Install commands use it too: `pnpm add @ericclemmons/kumo-effect-ui effect`,
`npm install @ericclemmons/kumo-effect-ui effect`,
`yarn add @ericclemmons/kumo-effect-ui effect` (`effect` because samples
import it directly). Don't rename the workspace package or add an alias: the
code shown is the code that runs, except for the package name.

A ported page draws Effect UI demos, but by default its code is still
kumo-ui.com's React code: `demoCode("…")` shows the `.tsx` demo, `PropsTable`
reads the React registry, and inline snippets import `@cloudflare/kumo`. This
note converts a page so that everything a reader copies is the Effect UI API.
`src/pages/components/autocomplete.ts` is the worked example.

## 1. Demo samples: `effectDemoCode`

```ts
// before: the React demo from kumo-docs-astro
ComponentExample(h, {
  code: demoCode("AutocompleteDemo"),
  children: [AutocompleteDemo(h)],
});
// after: the source of the demo drawn above it
ComponentExample(h, {
  code: effectDemoCode("AutocompleteDemo"),
  children: [AutocompleteDemo(h)],
});
```

`plugins/effect-demo-snippet.ts` extracts `export const AutocompleteDemo` from
`src/demos/**` at build time, with the top-level helpers, components and
messages it uses, and the imports they need. Like kumo-ui.com, it leaves out
data literals (`fruits`) and types. The sample is the demo's own code, so it
can't drift.

The demo file is now documentation, so keep it readable: no comments a reader
doesn't need inside the exported view, and keep parity workarounds (fixed
`id`s, `key`s) short.

## 2. Props tables: `effectProps`

```ts
PropsTable(h, {
  component: "Autocomplete",
  effect: effectProps("Autocomplete"),
});
PropsTable(h, {
  component: "Autocomplete.Item",
  effect: effectProps("Autocomplete.Item"),
});
```

`plugins/effect-props.ts` reads the props parameter of the view in
`@kumo-effect/kumo` (`src/components/<kebab>/<kebab>.ts`): the root, or a part
of `Object.assign(Root, { … })`. It follows interfaces, `extends` and relative
imports, turns `keyof typeof X.size` and string-literal unions into enums, and
takes defaults from `@default` or the file's `KUMO_*_DEFAULT_VARIANTS`. A prop
without a doc comment borrows the React registry's description of the same
name, so add a doc comment when the Effect prop means something else.

`key` is shown: in Effect UI it names the instance.

## 3. Snippets and prose

- Inline code: wrap it, `effectCode(highlight("ts", \`…\`))`, and write Effect
  UI (`Autocomplete(h, { … })`, messages instead of callbacks,
  `@ericclemmons/kumo-effect-ui`). They're strings, so nothing type-checks
  them: copy shapes from the demo or the component source.
- Prose that names a React API (`useFilter`, render props, `onX` handlers that
  set state): `d.effectP` / `d.effectJsxP` instead of `d.p` / `d.jsxP`.
- Any other element: `effectOnly(h.ul…)`.
- Say plainly what isn't ported (Autocomplete's custom `filter`) instead of
  documenting the React API.

Keep the page's structure: same headings, same number and kind of blocks in
the same place. Change content only. Headings stay identical, so the table of
contents and anchors still match.

## 4. Parity

Everything above is marked `data-parity-skip`. Before comparing DOM and
pixels, `blankEffectOnlyPages` (`scripts/page-parity-lib.ts`) finds each marked
element on the Effect page by the nearest heading before it, its tag and
class, and its index among such elements after that heading. It empties that
element on both sites. The empty boxes still compare, so a layout change around
them still shows, while the text inside them doesn't count. Both
`pnpm page-parity` and the Vitest docs suite (`packages/kumo-parity/src/docs-parity.ts`)
do this. If a marked element has no counterpart on kumo-ui.com, it stays as it
is (and so differs). `page-parity` prints it, and the docs JSON row counts it
in `effectOnlyUnmatched`.

Demos are not marked: they must stay pixel-identical.

## Remaining (2026-12-21)

| What                                   | Count                                            |
| -------------------------------------- | ------------------------------------------------ |
| Pages with React demo samples or props | 55 (46 components, 4 blocks, 5 charts)           |
| `demoCode` samples                     | 434                                              |
| `PropsTable`s                          | 119                                              |
| Inline `highlight()` snippets on those | about 250 (200 components, 28 blocks, 23 charts) |
| Guides with `highlight()` snippets     | 8 pages, 61 snippets: check each one             |

The demo samples and props tables are mechanical (search and replace, then read
the result). Snippets and prose need a reader who knows the Effect port: most
of the time goes there.
