# Kumo on Effect UI: scoreboard

Reference: `@cloudflare/kumo@latest` (2.21.0). Score = fixture states identical / total.
"DOM" = `pnpm --filter @kumo-effect/kumo dom-parity` (React vs Effect UI SSR, canonical DOM).
"Pixels" = the parity oracle (`pnpm parity`). Updated by the lead when a group PR merges.

**Overall (pixels): not measured yet** (oracle not on main). Components ported: 4 / ~50.

| Group      | Component                                                                                                                                                               | DOM     | Pixels | Docs page | Owner thread / PR                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ | --------- | --------------------------------------------------------------------- |
| action     | Button                                                                                                                                                                  | 108/108 | –      | –         | lead, [#1](https://github.com/ericclemmons/kumo-effect-ui/pull/1)     |
| action     | LinkButton                                                                                                                                                              | (incl.) | –      | –         | lead, #1                                                              |
| action     | RefreshButton                                                                                                                                                           | (incl.) | –      | –         | lead, #1                                                              |
| display    | Loader                                                                                                                                                                  | (incl.) | –      | –         | lead, #1                                                              |
| docs-shell | layouts, header, sidebar, Button page                                                                                                                                   | –       | –      | –         | docs-shell                                                            |
| overlays   | Tooltip                                                                                                                                                                 | 12/12   | –      | –         | overlays, [#4](https://github.com/ericclemmons/kumo-effect-ui/pull/4) |
| overlays   | Popover                                                                                                                                                                 | 11/11   | –      | –         | overlays, #4                                                          |
| overlays   | Dialog                                                                                                                                                                  | 8/8     | –      | –         | overlays, #4                                                          |
| overlays   | DropdownMenu                                                                                                                                                            | 9/9     | –      | –         | overlays, #4                                                          |
| overlays   | MenuBar                                                                                                                                                                 | 5/5     | –      | –         | overlays, #4                                                          |
| overlays   | Toast                                                                                                                                                                   | 9/9     | –      | –         | overlays, #4                                                          |
| overlays   | LayerDialog                                                                                                                                                             | 20/20   | –      | –         | overlays, LayerDialog follow-up                                       |
| forms      | Label, Field, Input, InputGroup, SensitiveInput, Checkbox, Radio, Switch, Select, Combobox, Autocomplete, TagInput, Slider, DatePicker, DateRangePicker                 | 0       | –      | –         | forms                                                                 |
| display    | Badge, Banner, Text, Meter, Empty, Surface, LayerCard, Link, Code, ClipboardText, InlineCopyText, CloudflareLogo, Collapsible, SkeletonLine, Flow, ButtonGroup, Toolbar | 0       | –      | –         | display                                                               |
| data       | Table, Pagination, Grid, charts                                                                                                                                         | 0       | –      | –         | queued                                                                |
| navigation | Tabs, Sidebar, Breadcrumbs, TableOfContents, CommandPalette                                                                                                             | 0       | –      | –         | queued                                                                |
| blocks     | DeleteResource, …                                                                                                                                                       | 0       | –      | –         | queued                                                                |

Known gaps (fix when `effect/ui/kit` allows it, not with local focus hacks):

- Popover: Tab past the end of the document. Base UI moves focus back to the trigger; the kit doesn't.
- Dialog `role: "alertdialog"`: after a backdrop press, the kit keeps focus on the popup; Base UI blurs to body.
- Toast: F6 after Escape closes the focused toast. Base UI returns to the viewport; the kit goes to the page.
- Toast: the kit's toast data holds strings only, so `content`, `actions` and the update bump aren't supported.
- Tooltip / MenuBar: the kit's `Positioning.popupSize()` uses integer `offsetWidth`, so a popup with a fractional width can sit 1px off.
