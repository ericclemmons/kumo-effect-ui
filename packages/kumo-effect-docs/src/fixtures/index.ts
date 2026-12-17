import type { Fixture } from "@kumo-effect/kumo/fixtures";
import { badgeFixtures } from "./badge.ts";
import { bannerFixtures } from "./banner.ts";
import { breadcrumbsFixtures } from "./breadcrumbs.ts";
import { buttonGroupFixtures } from "./button-group.ts";
import { buttonFixtures } from "./button.ts";
import { artifactsDiffFixtures } from "./artifacts-diff.ts";
import { artifactsFixtures } from "./artifacts.ts";
import { artifactsFileTreeFixtures } from "./artifacts-file-tree.ts";
import { artifactsPreviewsFixtures } from "./artifacts-previews.ts";
import { artifactsSharedFixtures } from "./artifacts-shared.ts";
import { autocompleteFixtures } from "./autocomplete.ts";
import { chartLegendFixtures } from "./chart-legend.ts";
import { chartFixtures } from "./chart.ts";
import { checkboxFixtures } from "./checkbox.ts";
import { clipboardTextFixtures } from "./clipboard-text.ts";
import { cloudflareLogoFixtures } from "./cloudflare-logo.ts";
import { codeFixtures } from "./code.ts";
import { collapsibleFixtures } from "./collapsible.ts";
import { comboboxFixtures } from "./combobox.ts";
import { commandPaletteFixtures } from "./command-palette.ts";
import { datePickerFixtures } from "./date-picker.ts";
import { dateRangePickerFixtures } from "./date-range-picker.ts";
import { deleteResourceFixtures } from "./delete-resource.ts";
import { dialogFixtures } from "./dialog.ts";
import { dropdownMenuFixtures } from "./dropdown-menu.ts";
import { emptyFixtures } from "./empty.ts";
import { fieldFixtures } from "./field.ts";
import { flowFixtures } from "./flow.ts";
import { globeMapFixtures } from "./globe-map.ts";
import { gridFixtures } from "./grid.ts";
import { inlineCopyTextFixtures } from "./inline-copy-text.ts";
import { inputFixtures } from "./input.ts";
import { inputGroupFixtures } from "./input-group.ts";
import { labelFixtures } from "./label.ts";
import { layerCardFixtures } from "./layer-card.ts";
import { layerDialogFixtures } from "./layer-dialog.ts";
import { linkFixtures } from "./link.ts";
import { mapFixtures } from "./maps.ts";
import { menuBarFixtures } from "./menubar.ts";
import { meterFixtures } from "./meter.ts";
import { pageHeaderFixtures } from "./page-header.ts";
import { paginationFixtures } from "./pagination.ts";
import { popoverFixtures } from "./popover.ts";
import { radioFixtures } from "./radio.ts";
import { resourceListFixtures } from "./resource-list.ts";
import { sankeyChartFixtures } from "./sankey-chart.ts";
import { selectFixtures } from "./select.ts";
import { sensitiveInputFixtures } from "./sensitive-input.ts";
import { sidebarFixtures } from "./sidebar.ts";
import { skeletonLineFixtures } from "./skeleton-line.ts";
import { sliderFixtures } from "./slider.ts";
import { switchFixtures } from "./switch.ts";
import { tableFixtures } from "./table.ts";
import { tableOfContentsFixtures } from "./table-of-contents.ts";
import { tabsFixtures } from "./tabs.ts";
import { tagInputFixtures } from "./tag-input.ts";
import { textFixtures } from "./text.ts";
import { timeseriesChartFixtures } from "./timeseries-chart.ts";
import { toastFixtures } from "./toast.ts";
import { toolbarFixtures } from "./toolbar.ts";
import { tooltipFixtures } from "./tooltip.ts";

// Until packages/kumo-parity/fixtures lands, the fixture ids live here.
export const fixtures: ReadonlyArray<Fixture> = [
  ...artifactsFixtures,
  ...artifactsDiffFixtures,
  ...artifactsFileTreeFixtures,
  ...artifactsPreviewsFixtures,
  ...artifactsSharedFixtures,
  ...autocompleteFixtures,
  ...badgeFixtures,
  ...bannerFixtures,
  ...breadcrumbsFixtures,
  ...buttonFixtures,
  ...buttonGroupFixtures,
  ...chartFixtures,
  ...chartLegendFixtures,
  ...checkboxFixtures,
  ...clipboardTextFixtures,
  ...cloudflareLogoFixtures,
  ...codeFixtures,
  ...collapsibleFixtures,
  ...comboboxFixtures,
  ...commandPaletteFixtures,
  ...datePickerFixtures,
  ...dateRangePickerFixtures,
  ...deleteResourceFixtures,
  ...dialogFixtures,
  ...dropdownMenuFixtures,
  ...emptyFixtures,
  ...fieldFixtures,
  ...flowFixtures,
  ...globeMapFixtures,
  ...gridFixtures,
  ...inlineCopyTextFixtures,
  ...inputFixtures,
  ...inputGroupFixtures,
  ...labelFixtures,
  ...layerCardFixtures,
  ...layerDialogFixtures,
  ...linkFixtures,
  ...mapFixtures,
  ...menuBarFixtures,
  ...meterFixtures,
  ...pageHeaderFixtures,
  ...paginationFixtures,
  ...popoverFixtures,
  ...radioFixtures,
  ...resourceListFixtures,
  ...sankeyChartFixtures,
  ...selectFixtures,
  ...sensitiveInputFixtures,
  ...sidebarFixtures,
  ...skeletonLineFixtures,
  ...sliderFixtures,
  ...switchFixtures,
  ...tableFixtures,
  ...tableOfContentsFixtures,
  ...tabsFixtures,
  ...tagInputFixtures,
  ...textFixtures,
  ...timeseriesChartFixtures,
  ...toastFixtures,
  ...toolbarFixtures,
  ...tooltipFixtures,
];

export const fixtureById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture]),
);
