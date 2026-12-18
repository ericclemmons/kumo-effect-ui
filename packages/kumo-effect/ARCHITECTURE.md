# Kumo on Effect UI: architecture

Goal: the same Kumo, pixel for pixel, rendered by `effect/ui` instead of React
and Base UI. The reference is always `@cloudflare/kumo@latest` from npm. The
parity oracle (`packages/kumo-parity`) judges every component state and docs
page; a change lands only if the score doesn't drop.

## Packages

| Package                   | Path                        | What it is                                                                                  |
| ------------------------- | --------------------------- | ------------------------------------------------------------------------------------------- |
| `@kumo-effect/kumo`       | `packages/kumo-effect`      | The component library. Same names, props and variants as `@cloudflare/kumo`.                |
| `@kumo-effect/docs`       | `packages/kumo-effect-docs` | The docs site (kumo-ui.com) as an Effect UI SSR app, plus the oracle's `/fixture/*` routes. |
| `@cloudflare/kumo-parity` | `packages/kumo-parity`      | The oracle: fixtures, reference app, Playwright diff, score (owned by the oracle thread).   |

Upstream packages (`packages/kumo`, `packages/kumo-docs-astro`, …) stay
untouched, so syncing `upstream/main` never conflicts.

## Rule 1: identical classes give identical pixels

Kumo is Tailwind v4 plus semantic tokens. We never restyle anything:

- Each port copies the component's `KUMO_<NAME>_VARIANTS` table and base class
  strings verbatim and merges them with the same `cn` package (`cn@0.4.0`,
  shadcn's clsx + tailwind-merge replacement) in the same order, so the
  `class` attribute is byte-identical to React's.
- `src/styles/kumo.css` imports Kumo's own token and binding CSS
  (`packages/kumo/src/styles/kumo-binding.css`, which upstream keeps in sync with
  the published `dist/styles`) and `@source`s our `.ts` files. Tailwind sorts
  utilities by property, not by source, so the same class set produces the same
  cascade.
  - Not the npm package's CSS: pnpm's `minimumReleaseAge` (3 days) blocks a
    fresh `@cloudflare/kumo@latest` install. The oracle installs @latest itself.
- Markup is ported element for element: same tags, attributes, ARIA, `data-*`
  (`data-kumo-component`, Base UI's `data-open`, `data-checked`,
  `data-starting-style`, …) and inline styles, because Kumo's CSS selects on
  them.
- Icons: `@kumo-effect/kumo/icons` is generated from `@phosphor-icons/react`
  (`scripts/gen-icons.mjs`, runs on `pnpm install`) and renders the same
  `<svg width="1em" height="1em" fill="currentColor" viewBox="0 0 256 256">`.

## Rule 2: the component shape

`effect/ui` has two kinds of building blocks, and each Kumo component maps to
one of them:

| Kumo component kind                 | Effect UI shape                                                                   | Examples                                                                                                                           |
| ----------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Stateless, presentational           | **View function** `Name(h, props)` returning a builder                            | Button, LinkButton, Badge, Text, Loader, Surface, Empty, Label, Link, Meter, Banner, Code                                          |
| Stateful widget the parent controls | **View function over a kit headless component** (`effect/ui/kit`), keyed          | Checkbox, Switch, Radio, Tabs, Collapsible, Slider                                                                                 |
| Stateful widget with internal state | **`Html.component`** with Model/Messages/`update`/`view`, events out via `onEmit` | Dialog, Popover, Tooltip, DropdownMenu, Select, Combobox, Toast, CommandPalette, DatePicker, Pagination, Table (sorting/selection) |

### Props and children

- Props mirror the React props one for one: `variant`, `size`, `shape`,
  `disabled`, `loading`, `icon`, `title`, `className`, `aria-*`, `data-*`, `id`,
  `style`. `children` is a prop too (Effect UI view children), because Kumo
  wraps them (`<span class="contents">`), so `.children()` on the returned
  builder would land in the wrong place.
- React callbacks become messages: `onClick: Msg.ClickedSave()` or
  `onClick: (pointer) => Msg.ClickedSave()`. Controlled props
  (`open`/`onOpenChange`, `checked`/`onCheckedChange`, `value`/`onValueChange`)
  keep their names: the prop is a Model value, the callback returns a message.
  Uncontrolled defaults (`defaultOpen`, `defaultValue`) become the component's
  own Model through `init`.
- Compound components (`Dialog.Root`, `Dialog.Trigger`, …) become one keyed
  component with **slots** when Kumo owns the frame (Dialog, LayerCard,
  Banner), or a **headless** `parts` closure when the caller draws the markup.
  The namespace object stays (`Dialog.Root`, `Select.Option`) so docs examples
  read the same.
  - Slots are built with `tagCompound` (`utils/compound.ts`). A view
    function's children are built before the parent runs, so the parent can't
    hand them context as React does. Instead a slot (`Checkbox.Item`,
    `Radio.Item`, `InputGroup.Addon`) returns its builder tagged with its kind
    and props, and the parent finds it with `compoundOf` and draws it again
    with the context it owns (group name, size, focus mode).
  - Parts closures are for kit-backed widgets (Popover, Dialog, DropdownMenu,
    Select, Combobox, Autocomplete): `children` is a function of the root's
    parts, and fixtures draw them through `compounds` in `src/fixtures/render.ts`.
- The returned value is the root element's builder, so callers can still chain
  `.attr()`, `.on()`, `.key()`.
- `className` is merged with `cn`; `.class()` on the builder only appends.

### Base UI → `effect/ui/kit`

| Base UI primitive (used by)                                             | `effect/ui/kit` module                                 |
| ----------------------------------------------------------------------- | ------------------------------------------------------ |
| Button (`focusableWhenDisabled`)                                        | `Button` (we keep Kumo's own markup; see Button notes) |
| Dialog, AlertDialog (Dialog, LayerDialog)                               | `Dialog`, `AlertDialog`                                |
| Popover (Popover, DatePicker trigger)                                   | `Popover`                                              |
| Tooltip                                                                 | `Tooltip`                                              |
| Menu, ContextMenu (DropdownMenu)                                        | `Menu`, `ContextMenu`                                  |
| Menubar                                                                 | `Menubar`                                              |
| Toast (Toast)                                                           | `Toast`, `Toaster`                                     |
| Select                                                                  | `Select`                                               |
| Combobox (Combobox, TagInput)                                           | `Combobox`                                             |
| Autocomplete (Autocomplete, CommandPalette)                             | `Autocomplete`, `Typeahead`, `ListNavigation`          |
| Checkbox, CheckboxGroup                                                 | `Checkbox`, `CheckboxGroup`                            |
| Radio, RadioGroup                                                       | `RadioGroup`                                           |
| Switch                                                                  | `Switch`                                               |
| Slider                                                                  | `Slider`                                               |
| Field, Fieldset, Input, Form (Field, Input, InputGroup, SensitiveInput) | `Field`, `Fieldset`, `Input`, `Form`                   |
| Tabs                                                                    | `Tabs`                                                 |
| Collapsible                                                             | `Collapsible`                                          |
| Meter, Progress                                                         | `Meter`, `Progress`                                    |
| Toolbar, Toggle, ToggleGroup (Toolbar, ButtonGroup)                     | `Toolbar`, `Toggle`, `ToggleGroup`                     |
| ScrollArea (Sidebar, CommandPalette)                                    | `ScrollArea`                                           |
| Separator                                                               | `Separator`                                            |
| Floating UI positioning                                                 | `Positioning`                                          |
| Outside press / Escape                                                  | `Dismissal`                                            |
| react-day-picker (DatePicker)                                           | `Calendar`, `RangeCalendar`, `DatePicker`              |
| Portals (`KumoPortalProvider`)                                          | kit `portal` parts, drawn in place (see Portals)       |

When a kit module writes different `data-*` attributes or DOM than Base UI,
the port renames them in its `parts` decorators (`p.part(base, b => …)`) so the
DOM matches Base UI. If the kit can't produce Base UI's DOM, write the
behavior in our own headless component under `src/primitives/` and note it in
the component's file header.

### Portals

Effect UI has no body portals. A Base UI portal becomes a manual popover in
the top layer, drawn in place next to its trigger. It keeps Base UI's `id` and
`data-base-ui-portal`. A positioned overlay's portal gets `PORTAL_STYLE`
(`components/tooltip/tooltip.ts`), an empty box at the document origin. The
kit gives a popover the browser's own box, so reset `padding`, `border`,
`background`, `color` and `overflow` on parts that are popovers themselves.
Don't use `z-index`: the top layer already stacks them. Drawn in place, a
popup would inherit its container's font (such as ClipboardText's
`font-mono`), so every portal sets `font-family` to `PORTAL_FONT`, the page's
default font, as a `<body>` portal gets.

The kit's toasts can't be anchored to an element. ClipboardText draws Base
UI's anchored "Copied" toast itself (viewport, positioner, root) and places it
with `Positioning.TrackPosition`.

Effect UI views return one node, while React renders the trigger and its
portal as siblings. Wrap them in
`span[data-kumo-fragment][style=display:contents]` with `fragment(h, …)`
(`utils/overlay.ts`). `scripts/dom-parity.ts` unwraps the span, and skips
`data-base-ui-portal` subtrees; check those in the browser instead.

### Ids

`h.id(name)` is the same for every call with one name in one instance. When
a component can appear more than once under one parent, use
`autoId(h, name, ...hints)` (`utils/id.ts`): the first non-empty string or
number hint (an explicit `id`, a label, text children) keys the id. Key a
child component the same way. Button's title description and its tooltip
trigger use the explicit `id`, else the title and text joined, passed through
`scopedKey(h, scope, key)` (`utils/scoped-key.ts`). That suffixes `~2`, `~3`…
when an earlier call in the same render took the key, so repeated buttons
(several "Copy" icon buttons) never collide, as React's `useId`. Call
`scopedKey` once per instance; `autoId` stays idempotent for ids that must
match across calls. Form controls take their hint with `scopedHint(h, scope,
...hints)`, which runs the hint `autoId` would pick through `scopedKey`, and
key their kit instance with `hintKey(hint)`, so two Switches labelled
"Switch" or two unlabelled Selects get distinct ids and keys. Take the hint in
the view function, not in a render closure that runs again on its own, and
hand it to compound children drawn again by their parent (`Checkbox.Item`).

### Not React-only concerns

- `LinkProvider` → `Link` uses a plain `<a href>`; the docs app's router
  intercepts same-origin clicks (`BrowserRouter`).
- `KumoPortalProvider`, `TooltipProvider` → kit portals and providers.
- `useId` → `h.id(name, key)` (see Ids).
- Charts (ECharts) → a `Mount` that hands the element to ECharts, same options.
- Shiki (`@cloudflare/kumo/code`) → Shiki runs on the server at render time
  (SSR), so the highlighted HTML is identical.
- Caller-supplied async loaders (React's `useLoader`, as in the Artifacts
  block) → the root `Html.component` keeps every result in its Model, keyed by
  the loader's name, the JSON of its args and a generation (never by the
  function, which a caller may pass anew each render). Each wanted result is a
  Subscription keyed the same way, so leaving a place aborts the loader's
  `AbortSignal`. Parts are view functions that read one shared view value
  built from the Model (`artifacts-data.ts`, `artifacts-context.ts`).

## Rule 3: the docs site

`packages/kumo-effect-docs` is the Effect UI version of
`packages/kumo-docs-astro`:

- Vite + `effect/ui/html/HtmlServerVite` plugin: `vite dev` server-renders,
  `vite build` prerenders every route to static HTML, `HtmlHydrate.hydrate`
  makes the demos interactive. Same routes as kumo-docs-astro
  (`/`, `/components/button`, …).
- Tailwind v4 via `@tailwindcss/vite`, with the docs' `global.css` copied
  from kumo-docs-astro and `@source`s pointed at our packages.
- Astro layouts (`BaseLayout`, `DocLayout`, `MdxDocLayout`), `Header`,
  `SidebarNav`, `TableOfContents`, `ComponentExample`, `CodeBlock`,
  `PropsTable` become view functions/components with the same markup.
- Each docs page is a component in `src/pages/components/<name>.ts` that
  mirrors the `.mdx` section for section. Demos live in
  `src/demos/<Name>Demo.ts`, ported one for one from kumo-docs-astro's
  `src/components/demos/<Name>Demo.tsx`. Code samples on the page stay the
  React source from upstream (that's what kumo-ui.com shows).
- `/fixture/<id>?theme=light|dark` renders one oracle fixture (see
  `packages/kumo-parity/fixtures`) through `renderFixture` in
  `@kumo-effect/kumo/fixtures`.

## Rule 4: how a port is judged

1. Copy the variant tables and markup from `packages/kumo/src/components/<name>`.
2. Add the component to `src/fixtures/render.ts` so every oracle fixture id
   for it renders.
3. Port its docs page and demos.
4. Before each push, run `pnpm parity:test <Name>` from the repo root, for
   example `pnpm parity:test Button` (comma-separate several; no name runs every
   component). It runs in Vitest Browser Mode with real Chromium. For each
   fixture state it renders @cloudflare/kumo@latest (React) and the port side by side.
   It passes when the cropped CDP screenshots are pixel-identical and the DOM
   (tags, roles, `aria-*`, text) and computed styles match. A state whose
   component isn't ported is skipped. Results go to
   `packages/kumo-parity/.vitest-parity/`, and the dashboard
   (`pnpm --filter @kumo-effect/parity dashboard`, http://localhost:4520) shows
   them on each row, next to the live renders.
5. `pnpm parity --component <Name>` is the full oracle. On top of the above,
   it scripts interactions (hover, press, keyboard, open), compares the ARIA
   tree and Tab order, and produces the official score. Run it until 100%, then
   update `packages/kumo-parity/SCOREBOARD.md`.

## Tooling

- `effect@4.2.x`, TypeScript `strict` + `exactOptionalPropertyTypes` (required
  by Effect UI).
- Source is shipped as `.ts` (workspace-internal, no build step).
- Tests: `effect/ui/testing` Stories/Scenes and `effect/ui/html/testing`
  through `vp test`.
