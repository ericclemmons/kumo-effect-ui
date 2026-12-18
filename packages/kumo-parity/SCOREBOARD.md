# Kumo on Effect UI: scoreboard

Reference: `@cloudflare/kumo@latest` (2.22.0). Score = fixture states identical / total.
"DOM" = `pnpm --filter @kumo-effect/kumo dom-parity` (React vs Effect UI SSR, canonical DOM).
"Pixels" = the parity oracle (`pnpm parity`). Updated by the lead when a group PR merges.

**Overall (pixels): 76.14%** (3042/3995 states; components 79.44%, docs pages 0% until the docs site is compared; 2026-12-17, kumo 2.22.0). Ported: 57 of 71 (48/48 components, 6/6 charts, 3/4 blocks, 0/13 Artifacts parts). Live dashboard: `pnpm --filter @kumo-effect/parity dashboard`.

| Group      | Component                                                                                                                                                               | DOM                                           | Pixels            | Docs page                                      | Owner thread / PR                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------- | ---------------------------------------------- | --------------------------------------------------------------------- |
| action     | Button                                                                                                                                                                  | 108/108                                       | –                 | –                                              | lead, [#1](https://github.com/ericclemmons/kumo-effect-ui/pull/1)     |
| action     | LinkButton                                                                                                                                                              | (incl.)                                       | –                 | –                                              | lead, #1                                                              |
| action     | RefreshButton                                                                                                                                                           | (incl.)                                       | –                 | –                                              | lead, #1                                                              |
| display    | Loader                                                                                                                                                                  | (incl.)                                       | –                 | –                                              | lead, #1                                                              |
| docs-shell | layouts, header, sidebar, Button page                                                                                                                                   | –                                             | –                 | –                                              | docs-shell                                                            |
| overlays   | Tooltip                                                                                                                                                                 | 12/12                                         | –                 | –                                              | overlays, [#4](https://github.com/ericclemmons/kumo-effect-ui/pull/4) |
| overlays   | Popover                                                                                                                                                                 | 11/11                                         | –                 | –                                              | overlays, #4                                                          |
| overlays   | Dialog                                                                                                                                                                  | 8/8                                           | –                 | –                                              | overlays, #4                                                          |
| overlays   | DropdownMenu                                                                                                                                                            | 9/9                                           | –                 | –                                              | overlays, #4                                                          |
| overlays   | MenuBar                                                                                                                                                                 | 5/5                                           | –                 | –                                              | overlays, #4                                                          |
| overlays   | Toast                                                                                                                                                                   | 9/9                                           | –                 | –                                              | overlays, #4                                                          |
| overlays   | LayerDialog                                                                                                                                                             | 20/20                                         | –                 | –                                              | overlays, #14                                                         |
| forms      | Label                                                                                                                                                                   | 6/6                                           | –                 | –                                              | forms, [#5](https://github.com/ericclemmons/kumo-effect-ui/pull/5)    |
| forms      | Field                                                                                                                                                                   | 7/7                                           | –                 | –                                              | forms, #5                                                             |
| forms      | Input, InputArea                                                                                                                                                        | 21/22                                         | –                 | –                                              | forms, #5                                                             |
| forms      | InputGroup                                                                                                                                                              | 15/15                                         | –                 | –                                              | forms, #5                                                             |
| forms      | SensitiveInput                                                                                                                                                          | 12/12                                         | –                 | –                                              | forms, #5                                                             |
| forms      | Checkbox                                                                                                                                                                | 20/25                                         | –                 | –                                              | forms, #5                                                             |
| forms      | Radio                                                                                                                                                                   | 15/15                                         | –                 | –                                              | forms, #5                                                             |
| forms      | Switch                                                                                                                                                                  | 25/27                                         | –                 | –                                              | forms, #5                                                             |
| forms      | Slider                                                                                                                                                                  | 9/9 (`DOM_PARITY_IGNORE=style`)               | –                 | –                                              | forms, #5                                                             |
| forms      | TagInput                                                                                                                                                                | 11/11                                         | –                 | –                                              | forms, #5                                                             |
| forms      | DatePicker                                                                                                                                                              | 8/8                                           | –                 | –                                              | forms, #5                                                             |
| forms      | DateRangePicker                                                                                                                                                         | 4/4                                           | –                 | –                                              | forms, #5                                                             |
| forms      | Select                                                                                                                                                                  | 13/16                                         | –                 | –                                              | forms, #5                                                             |
| forms      | Combobox                                                                                                                                                                | 7/11                                          | –                 | –                                              | forms, #5                                                             |
| forms      | Autocomplete                                                                                                                                                            | 5/9                                           | –                 | –                                              | forms, #5                                                             |
| display    | Badge, Banner, Text, Meter, Empty, Surface, LayerCard, Link, Code, ClipboardText, InlineCopyText, CloudflareLogo, Collapsible, SkeletonLine, Flow, ButtonGroup, Toolbar | 0                                             | –                 | –                                              | display                                                               |
| data       | Table, Pagination, Grid, charts                                                                                                                                         | 0                                             | –                 | –                                              | queued                                                                |
| navigation | Tabs, Sidebar, Breadcrumbs, TableOfContents, CommandPalette                                                                                                             | 0                                             | –                 | –                                              | queued                                                                |
| blocks     | DeleteResource                                                                                                                                                          | 10/10 (dialog content checked in the browser) | 20/20 within 6 px | `/blocks/delete-resource` identical            | blocks                                                                |
| blocks     | ResourceListPage                                                                                                                                                        | 6/6                                           | 12/12             | `/blocks/resource-list` identical              | blocks                                                                |
| blocks     | PageHeader                                                                                                                                                              | 10/10                                         | 20/20             | `/blocks/page-header` within 0.01% (see below) | blocks                                                                |

Forms same-label id fixtures (`*/same-label`, `switch/group-same-label`, `label/same-tooltip`, `input-group/same-unlabelled`, `radio/same-values`, `checkbox/item-same-label`): 13/13. Full DOM run: 758/784, no new failures.

Known gaps (fix when `effect/ui/kit` allows it, not with local focus hacks):

- Popover: Tab past the end of the document. Base UI moves focus back to the trigger; the kit doesn't.
- Dialog `role: "alertdialog"`: after a backdrop press, the kit keeps focus on the popup; Base UI blurs to body.
- Toast: F6 after Escape closes the focused toast. Base UI returns to the viewport; the kit goes to the page.
- Toast: the kit adds a visually hidden `aria-live="assertive"` region inside the viewport, and `data-toast-root` plus `touch-action: none` on each root. The viewport is an ordinary element drawn in place (the kit's `topLayer: false`, 0f4ac62b), not a `<body>` portal (kit gap 12). Classes, ids and every other attribute match.
- Toast: the kit's toast data holds strings only, so `content`, `actions` and the update bump aren't supported.
- Tooltip / MenuBar: the kit's `Positioning.popupSize()` uses integer `offsetWidth`, so a popup with a fractional width can sit 1px off.
- `/` light 1440 (DOM): kit gaps only. The home Tooltip tile's open "Add" popup is drawn in place instead of at the end of `<body>` (kit 12), so every later id shifts by 2; its positioner writes `inset`/`margin`/`width` instead of floating-ui's `transform: translate(804px, …)`, at x 803 px (kit 5); the range Slider's thumb and indicator style variables are `calc()`s plus the kit's own (kit 3), and its hidden inputs use the kit's hiding style (kit 4).

Known pixel gaps, data:

- Pagination `pagination--demo-pagination-i18n`: the French "Affichage de 1-10 sur 100" text is 0.03px narrower in Effect (399.406px vs 399.438px), so about 20 px differ around "10 sur". Same markup, text nodes split as JSX does; subpixel text shaping. Parked.

Known DOM diffs, forms (no pixel difference unless noted):

- Select, Combobox, Autocomplete open popups (also `toolbar/select-open`, `toolbar/combobox-open` and `combobox/custom-trigger-open`): Base UI's Dismiss spans, focus guards, `aria-owns` span and outside `aria-hidden` / `data-base-ui-inert` aren't drawn. The kit blocks the page and returns focus without them, as in DropdownMenu.
- Select `loading`: SkeletonLine's inline width and shimmer timing are random on both sides.
- Select `defaultOpen`: Base UI highlights the selected option on first open; the kit doesn't (432 px; 488 px in `toolbar/select-open`). Opening by click matches.
- Combobox `multiple` (DOM, 0 px): the kit's `chips` part always appends a visually hidden `role="status"` span (`removedStatus` in `kit/internal/combobox.ts`) that announces a removed chip, so the chips element has one child more than Base UI's, which has no such region. The kit also puts `aria-keyshortcuts` on each chip. Port fix not possible without dropping `chips` and its keyboard tracking. Kit change: a `removedStatus` part the consumer places (or `announceRemoved: false`), instead of appending it inside `chips`.
- Checkbox, Switch uncontrolled without a label: the hidden input sits inside the root, because a headless view returns one node.
- InputArea `autoResize`: React writes a measured inline height; the port uses `field-sizing-content`.
- Slider: thumb `--position` and the indicator's `--start-position`/`--relative-size`/`--end-position` are CSS `calc()`s, where Base UI measures after mount and writes percentages; the kit also appends `--slider-thumb-position` and `--slider-indicator-*`. Same layout, different style attributes. The range inputs' hiding style also differs: the kit appends `clip:rect(0,0,0,0)` and `margin:-1px` where Base UI writes `clip-path:inset(50%)` and `margin:0`, so the port pins `position`/`margin` with `!important`. Kit gap: the kit appends its style after the consumer's, with no opt-out.
- Merged text: React writes one text node per JSX expression (`{x}/{y} days`), and Chromium doesn't kern across text nodes. `View.children` (`pushChild`) merges adjacent text into one node, with no opt-out, so the merged text kerns and comes out narrower. Fixed in the port with `textRuns(h, key, ...runs)` (`utils/text-runs.ts`): each run is a tiny child component, whose text node lands in the parent on its own, and hydration splits server text to match. Used in Select `custom-rendering`, SelectStressTest, DatePicker `disabled-with-footer`, Pagination i18n and Sidebar `full-screen-mobile`, all at parity on 66157dda. Kit change that would make it unnecessary: a `View.text(s, { split: true })` node that `pushChild` doesn't merge into its neighbours, drawn as its own DOM text node.
- Floating popups (Tooltip, Popover…), up to 1 px horizontal: the kit's `Positioning` sizes the popup with `node.offsetWidth`/`offsetHeight` (`kit/Positioning.js`, `width: node.offsetWidth - …`), which round to whole pixels; floating-ui (Base UI) reads the fractional computed CSS width (`getCssDimensions`). A centered popup's x is `anchorCenter − width / 2`, so a popup 41.5px wide is placed 0.25 px further left in the kit before both sides snap to device pixels (the kit `Math.round(origin + x)`, floating-ui `roundByDPR(x)` in `translate()`), which can tip it 1 px. Seen on `/` (home Tooltip tile, "Add" at left 803px vs React's `translate(804px, …)`), where b29e08c8 fixed the main cause (in-place portals lacked html's −0.01em tracking, so the popup was wider). Kit change: measure the floating element's fractional size, as floating-ui does.

Known diffs, blocks:

- DeleteResource `worker`: React writes `{resourceType.toLowerCase()}` and `.` as two text nodes, so Chromium doesn't kern "r." across them (6 px). Effect UI merges adjacent text into one node by design (`View.children`), so the pair kerns.
- DeleteResource `deleting`: the Loader spinner's phase at screenshot time (3–4 px).
- `/blocks/page-header`: Astro hydrates these demos `client:visible`, so its full-page screenshot shows the off-screen demos' server markup (Tabs indicator `hidden`, `tabindex="-1"`); ours are hydrated. In the hero, whose tabs overflow, React's Tabs indicator measures the first tab 1.9 px narrower than its laid-out width (Tabs, navigation group).
- `/components/empty` 1440 (about 1,050–1,250 px, DOM equal): each `commandLine` box draws 1 px further right on Effect, at both edges, with its text. The box is the page's only `transform-gpu` (composited) layer, so a sub-pixel offset that the rest of the page's text hides shows up when the layer snaps to whole pixels. The command and the button label are one text node on both sides, the markup and classes are verbatim, the fonts are loaded on both sides (every other glyph on the page matches), and Empty's own component tests pass on the same run (c5bdbfe7). It flips between runs and themes (66157dda: light identical, dark different). Accepted.
- `/skill` 1440 (212 px light, 204 px dark; DOM equal): in both sticky-border example cards, only the header's "API tokens" text draws 0.1–0.3 px further left on Effect, as a uniform translation (per-glyph centroid deltas 0.08–0.33 px, same ink, same baseline: not tracking, weight or a merged text node). The "Create" button in the same header, the token rows below (same `px-3` inset) and the card edges are pixel-identical. The source is `<Text bold>API tokens</Text>` with no sibling text or expression. The header is `sticky top-0` inside the card's `overflow-auto` scroller, so Chromium rasterizes it in its own composited layer, snapped by a fraction of a pixel: the same class as `/components/empty`. Accepted.
- `/blocks/artifacts` light 1440 (6 px, DOM equal): the underline Tabs indicator under "Files" anti-aliases its right edge 1 px further right, in three places. `--active-tab-width`/`-left` match to 4 decimals and the classes are verbatim, so it's sub-pixel rasterization in Tabs. Accepted.

## Kit changes needed (effect/ui)

Everything the port can't reach without changing `effect` (4.2.1). Paths are in `effect/src/ui/`, lines as of 4.2.1. Not filed upstream; that's Eric's call. "States" are parity fixtures or docs states that differ today, or that pass only through a port workaround.

### 1. A text node that doesn't merge (`View.text(s, { split: true })`)

- Where: `View.ts:558` `pushChild` folds each string or `Text` node into the previous `Text` node (lines 563–577), with no opt-out.
- Why: React writes one DOM text node per JSX expression, and Chromium doesn't kern across text nodes. Merged text kerns and comes out narrower (0.03–1 px).
- States: today, DeleteResource `worker` (6 px). Through the `textRuns` workaround (`utils/text-runs.ts`, one child component per run): Select `custom-rendering`, SelectStressTest `render-value-placeholder` and `multiple`, DatePicker `disabled-with-footer`, Pagination `i18n`, Sidebar `full-screen-mobile`, KumoPress, and `/skill`. The workaround costs a component instance per run and needs unique keys (the `/skill` render break, 822e8e84).
- API: `View.text("r", { split: true })`, a `Text` node that `pushChild` keeps as its own DOM node.
- Patch sketch:
  ```ts
  // View.ts, in pushChild, before merging
  if (last !== undefined && last._tag === "Text" && !last.split && !node.split)
    out[out.length - 1] = text(last.text + node.text);
  else out.push(node);
  ```
  The renderer and hydration then treat a split `Text` as a boundary: on hydration, split the server's text node at its length.

### 2. A Combobox `removedStatus` part (or `announceRemoved: false`)

- Where: `kit/internal/combobox.ts:927` defines `removedStatus` (`role="status"`, visually hidden). `:1863` appends it inside every `chips` element.
- Why: Base UI has no such region, so the chips element has one child more (DOM diff, 0 px). The kit also puts `aria-keyshortcuts` on each chip.
- States: `combobox--demo-combobox-multiple…` (all 4), and Combobox on `/components/combobox` light 1440 DOM.
- API: a `removedStatus` part the consumer places, or `announceRemoved: false` on the root props.
- Patch sketch:
  ```ts
  // combobox.ts:1861
  .forward((node) => props.announceRemoved === false ? node
    : node.children(removedStatus.children(/* as today */)))
  ```

### 3. Slider style variables the consumer can replace

- Where: `kit/Slider.ts:1006` (thumb `--slider-thumb-position`) and `:1037–1038` (indicator `--slider-indicator-start`/`-size`), each appended with `withStyle(node.elementAttrs.style, …)`, after the consumer's style. Hidden inputs use `:848` (`clip:rect(0,0,0,0)`).
- Why: Base UI measures after mount and writes `--position` and `--start-position`/`--relative-size`/`--end-position` as percentages, with the hidden input styled `clip-path:inset(50%)`. The port has to write `calc()`s, and the kit's variables are appended as well, so the style attributes differ (0 px).
- States: `/components/slider` light 1440 DOM (62 lines), and the Slider DOM checks for range and single-thumb demos.
- API: `styleVars: false` on the root (the kit writes no variables; the consumer reads `positionOf` from the part's state), or a `thumbStyle(position)` and `indicatorStyle(start, size)` callback.
- Patch sketch:
  ```ts
  // Slider.ts:1003
  node.attr(
    "style",
    p.props.styleVars === false
      ? node.elementAttrs.style
      : withStyle(
          node.elementAttrs.style,
          "--slider-thumb-position:" + cssPercent(pos),
        ),
  );
  ```

### 4. Visually hidden style matching Base UI

- Where: `kit/internal/attributes.ts:46–47` `visuallyHidden` (`position:absolute;…;margin:-1px;clip:rect(0,0,0,0)`), and `kit/Slider.ts:848`.
- Why: Base UI's `visuallyHidden` is `clip-path:inset(50%);position:fixed;top:0;left:0;…;margin:0`. Every hidden input or status span differs in `style` (0 px).
- States: the Slider, Checkbox, Switch and Radio hidden inputs on `/components/slider`, and the `/` light 1440 DOM line 678.
- API: none; change the constant (or export it so a consumer can override it).
- Patch sketch:
  ```ts
  export const visuallyHidden =
    "border:0;clip-path:inset(50%);height:1px;margin:0;overflow:hidden;padding:0;position:fixed;top:0;left:0;white-space:nowrap;width:1px";
  ```

### 5. Positioning: size the popup with its fractional width

- Where: `kit/Positioning.ts:1605–1607` `popupSize()` returns `node.offsetWidth`/`offsetHeight`, which round to whole pixels (also `:1653` for the arrow).
- Why: floating-ui (Base UI) reads the fractional computed CSS size (`getCssDimensions`). A centered popup's x is `anchorCenter − width / 2`, so a 41.5px popup sits 0.25 px further left before both sides snap to device pixels (the kit `Math.round(origin + x)`, floating-ui `roundByDPR(x)`), which can tip it 1 px: `/` home "Add" tooltip at left 803px vs React's `translate(804px, …)`. b29e08c8 fixed that page's main cause (letter-spacing); the rounding stays for any fractional-width popup.
- States: `/` (all 4) while the popup is fractional; any Tooltip, Popover or MenuBar popup with fractional text width.
- API: none.
- Patch sketch:
  ```ts
  const popupSize = (): Size => {
    const { width, height } = node.getBoundingClientRect() // ÷ origin.scale
    return { width: Math.max(0, width - bridged("left") - bridged("right")), height: … }
  }
  ```

### 6. Textarea auto-resize (InputArea `autoResize`)

- Where: `kit/Input.ts` has no textarea sizing; there is no Mount for it.
- Why: Kumo measures `scrollHeight` and writes an inline `height`; the port uses `field-sizing-content`, so the style attribute differs and older engines don't resize.
- States: `input-area--demo-input-area-auto-resize…` DOM, and `/components/input-area` light 1440 DOM.
- API: `Input.autoResize({ minRows, maxRows })`, a Mount for a `<textarea>` that sets `style.height` from `scrollHeight` on input and on resize.
- Patch sketch:
  ```ts
  export const AutoResize = Mount.make(
    "AutoResize",
    {},
    (node: HTMLTextAreaElement) => {
      const fit = () => {
        node.style.height = "auto";
        node.style.height = node.scrollHeight + "px";
      };
      fit();
      node.addEventListener("input", fit); // released with the mount
    },
  );
  ```

### 7. Select highlights the selected option when it opens from `defaultOpen`

- Where: `kit/Select.ts:1412` starts the model with `active: null`. Only the open-by-press path (`:612`) sets `active` to the selected item.
- States: `select--demo-…default-open` (432 px), `toolbar/select-open` (488 px).
- API: none; match Base UI.
- Patch sketch:
  ```ts
  // Select.ts:1412
  active: props.defaultOpen ? (selectedValues[0] ?? null) : null,
  ```

### 8. Popups: Base UI's dismiss spans, focus guards and outside `aria-hidden`

- Where: `kit/internal/blocker.ts` (`dismissSpan`, `blockers`), used by `kit/Select.ts:231`, Combobox and Autocomplete. The kit blocks the page with its own layer instead of Base UI's focus-guard spans, `aria-owns` span and `aria-hidden`/`data-base-ui-inert` on outside elements.
- States: Select, Combobox and Autocomplete open states (also `toolbar/select-open`, `toolbar/combobox-open`, `combobox/custom-trigger-open`), DOM only.
- API: a `baseUiMarkup: true` (or `inertOutside: "aria-hidden"`) option on the popup that draws the same markers.
- Patch sketch: in the open path, `for (const el of outsideSiblings(popup)) el.setAttribute("aria-hidden", "true")`, restored on close, plus two `data-base-ui-focus-guard` spans around the popup.

### 9. Focus return on close (Popover, Dialog `alertdialog`, Toast)

- Where: `kit/Popover.ts`, `kit/Dialog.ts` (backdrop press), `kit/Toast.ts` (F6).
- Why: Base UI moves focus back to the trigger on Tab past the end (Popover), blurs to `<body>` after a backdrop press (`alertdialog`), and returns to the viewport on F6 after Escape (Toast). The kit stays on the popup or goes to the page.
- States: focus-order checks for `popover--…`, `dialog--demo-alert…`, `toasty--…` (0 px).
- API: none; match Base UI's focus rules.
- Patch sketch: on `Tab` from the last tabbable with no next one, `trigger.focus()`; on backdrop press with `role: "alertdialog"`, `document.activeElement.blur()`.

### 10. Toast data: views, actions and update bump

- Where: `kit/Toast.ts` toast data schema (strings only).
- States: Toasty demos with `content`/`actions` (port shows title and description only).
- API: `content?: View.Content`, `actions?: ReadonlyArray<{ label; onPress }>` in the toast data, kept out of the serialized model (an id into a consumer-held map).

### 11. Views with several roots and unkeyed sibling instances

- Where: a component view returns one node (`Component.ts`), and two unkeyed instances of one component under the same parent share the instance path `/<name>` (`Renderer.ts:823`) and fail the whole view.
- Why: React fragments and repeated unkeyed components just work. The port works around it: `scopedKey` on Collapsible, Toolbar, DropdownMenu, Tooltip, Popover, Tabs and Button (d245d8d1, d6bbaf8c); array-returning demos in the parity loader (KumoPress); Checkbox and Switch put their hidden input inside the root.
- States: fixed through the workaround (KumoPress was an empty root before d6bbaf8c); Checkbox and Switch uncontrolled without a label still differ in DOM.
- API: `View.fragment(...nodes)` as a view root, and a default key from sibling position (React's index key) when none is given.
- Patch sketch: in the renderer's child reconciliation, `key ?? \`#${indexAmongSameType}\``; allow a `Fragment` node at a component root that mounts its children in place.

### 12. Popups portaled to the end of `<body>`

- Where: `kit/internal/topLayer.ts:69` (`layered`: a top-layer popover or, with `topLayer: false`, an ordinary element where the view draws it) and `kit/Tooltip.ts:889` (the positioner, likewise in Popover, Menu, Select, Combobox, Dialog and Toast). The renderer mounts every node where its view puts it, and has no way to place one under `<body>`.
- Why: Base UI's `Portal` appends the popup to `<body>` (or a `container`), after the page. That sets its reading order in the accessibility tree and its stacking context. The port draws it in place, inside a `data-base-ui-portal` div next to the trigger, so the canonical DOM and AT reading order differ. Moving the node from a Mount would fight the renderer's reconciliation.
- States: docs `/` (the home grid's open "Add" tooltip: the DOM diff and every later id shifted by 2); any open popup on a docs page with content after it.
- API: `portal: "body" | Element` on popup roots (or a `View.portal(target, node)` node), mounting the subtree at the end of the target while keeping it in the owning component's instance tree. Combines with `topLayer: false` for Base UI's exact layering.
- Patch sketch: in the DOM host, a `Portal` node kind whose children render into a host-owned container appended to the target (removed on unmount); hydration matches containers at the end of `<body>` by portal id; events still dispatch through the owning component.

Port-side, done: Toast's top-layer viewport (`popover="manual"`, popover resets) is gone, using the kit's existing `topLayer: false` on the provider (`kit/Toast.ts:134`, 0f4ac62b). Toasty 9/9 and docs `/components/toast` still pass.
