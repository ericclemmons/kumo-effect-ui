# Kumo on Effect UI: scoreboard

Reference: `@cloudflare/kumo@latest` (2.21.0). Score = fixture states identical / total.
"DOM" = `pnpm --filter @kumo-effect/kumo dom-parity` (React vs Effect UI SSR, canonical DOM).
"Pixels" = the parity oracle (`pnpm parity`). Updated by the lead when a group PR merges.

**Overall (pixels): not measured yet** (oracle not on main). Components ported: 4 / ~50.

| Group      | Component                                                                                                                                                               | DOM     | Pixels | Docs page | Owner thread / PR                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ | --------- | ----------------------------------------------------------------- |
| action     | Button                                                                                                                                                                  | 108/108 | –      | –         | lead, [#1](https://github.com/ericclemmons/kumo-effect-ui/pull/1) |
| action     | LinkButton                                                                                                                                                              | (incl.) | –      | –         | lead, #1                                                          |
| action     | RefreshButton                                                                                                                                                           | (incl.) | –      | –         | lead, #1                                                          |
| display    | Loader                                                                                                                                                                  | (incl.) | –      | –         | lead, #1                                                          |
| docs-shell | layouts, header, sidebar, Button page                                                                                                                                   | –       | –      | –         | docs-shell                                                        |
| overlays   | Tooltip, Popover, Dialog, LayerDialog, DropdownMenu, Menubar, Toast                                                                                                     | 0       | –      | –         | overlays                                                          |
| forms      | Label, Field, Input, InputGroup, SensitiveInput, Checkbox, Radio, Switch, Select, Combobox, Autocomplete, TagInput, Slider, DatePicker, DateRangePicker                 | 0       | –      | –         | forms                                                             |
| display    | Badge, Banner, Text, Meter, Empty, Surface, LayerCard, Link, Code, ClipboardText, InlineCopyText, CloudflareLogo, Collapsible, SkeletonLine, Flow, ButtonGroup, Toolbar | 0       | –      | –         | display                                                           |
| data       | Table, Pagination, Grid, charts                                                                                                                                         | 0       | –      | –         | queued                                                            |
| navigation | Tabs, Sidebar, Breadcrumbs, TableOfContents, CommandPalette                                                                                                             | 0       | –      | –         | queued                                                            |
| blocks     | DeleteResource, …                                                                                                                                                       | 0       | –      | –         | queued                                                            |

Button title tooltips: static trigger attributes only until the overlays group lands Tooltip.
