// Port of kumo-docs-astro/src/pages/components/pagination.mdx.
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  PaginationBasicDemo,
  PaginationCompoundCustomInfoDemo,
  PaginationCustomPageSizeOptionsDemo,
  PaginationCustomTextDemo,
  PaginationDropdownSelectorDemo,
  PaginationEmptyDemo,
  PaginationFullDemo,
  PaginationI18nDemo,
  PaginationLargeDatasetDemo,
  PaginationMidPageDemo,
  PaginationPageSizeRightDemo,
  PaginationPageSizeSelectorDemo,
  PaginationSimpleDemo,
  PaginationUnknownTotalDemo,
} from "../../demos/PaginationDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "pagination",
  title: "Pagination",
  description:
    "A page navigation component for navigating through paginated content.",
  sourceFile: "components/pagination",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("PaginationBasicDemo"),
          children: [PaginationBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Pagination } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Pagination } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Pagination } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } });

export const Example = Html.component({
  name: "Example",
  model: Schema.Struct({ page: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ page: 1 }),
  update: { ChangedPage: ($, { page }) => $.evolve({ page }) },
  view: (h, { page }) =>
    Pagination(h, {
      page,
      setPage: (page) => Message.ChangedPage({ page }),
      perPage: 10,
      totalCount: 100,
    }),
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Full Controls (Default)"),
        ...d.jsxP(
          "The default pagination includes first, previous, page input, next, and last\nbuttons.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationFullDemo"),
          children: [PaginationFullDemo(h)],
        }),

        d.h3("Simple Controls"),
        ...d.jsxP(
          'Use `controls="simple"` for a minimal pagination with only previous and next\nbuttons.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationSimpleDemo"),
          children: [PaginationSimpleDemo(h)],
        }),

        d.h3("Unknown Totals"),
        ...d.jsxP(
          "Use `hasNextPage` when the data source does not return a total count. This is\ncommon for cursor-based APIs, where calculating the total can be expensive or\nunavailable. Set it from the response’s next-page signal to keep Next enabled\nonly while another result set exists.",
        ),
        ...d.jsxP(
          "Without a total, users can only move sequentially, so Pagination hides the\nfirst, last, and page-selector controls. The `page` value remains useful for\nthe UI, but your application is responsible for storing and sending the\ncursor or continuation token for each request.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// The model keeps the page and the last response's \`hasMore\`;
// update fetches each page with its cursor and stores the result.
Pagination(h, {
  page: model.page,
  setPage: (page) => Message.ChangedPage({ page }),
  hasNextPage: model.hasMore,
  text: () => \`Page \${model.page}\`,
});`,
            ),
          ),
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationUnknownTotalDemo"),
          children: [PaginationUnknownTotalDemo(h)],
        }),

        d.h3("Mid-Page State"),
        d.p(
          "Pagination in the middle of a dataset with all navigation enabled.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationMidPageDemo"),
          children: [PaginationMidPageDemo(h)],
        }),

        d.h3("Empty Results"),
        ...d.effectJsxP(
          "With `totalCount: 0`, Pagination shows a single empty page and `setPage` is\nnever called with page 0. On page 1, every navigation button is disabled. If\nresults can become empty while on a later page (for example, after filtering),\nreset `page` to 1.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationEmptyDemo"),
          children: [PaginationEmptyDemo(h)],
        }),

        d.h3("Page Input"),
        ...d.jsxP(
          "The page input accepts whole page numbers. Press Enter or move focus away to\ngo to that page. Numbers outside the range go to the first or last page.\nAnything else, such as `abc`, `2.5` or `1e1`, puts back the current page\nwithout calling `setPage`.",
        ),

        d.h3("Large Dataset"),
        d.p("Pagination handles large datasets with many pages."),
        ComponentExample(h, {
          code: effectDemoCode("PaginationLargeDatasetDemo"),
          children: [PaginationLargeDatasetDemo(h)],
        }),

        d.h3("Custom Text"),
        d.p("You can set custom pagination text."),
        ComponentExample(h, {
          code: effectDemoCode("PaginationCustomTextDemo"),
          children: [PaginationCustomTextDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Compound Components"),
        ...d.jsxP(
          "For more control over layout and features, use the compound component API. This allows you to compose `Pagination.Info`, `Pagination.PageSize`, `Pagination.Controls`, and `Pagination.Separator` in any order.",
        ),

        d.h3("Page Size Selector"),
        d.p("Add a dropdown to let users select the number of items per page."),
        ComponentExample(h, {
          code: effectDemoCode("PaginationPageSizeSelectorDemo"),
          children: [PaginationPageSizeSelectorDemo(h)],
        }),

        d.h3("Custom Page Size Options"),
        ...d.jsxP(
          "Customize the available page size options with the `options` prop. Defaults to\n`[25, 50, 100, 250]`.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationCustomPageSizeOptionsDemo"),
          children: [PaginationCustomPageSizeOptionsDemo(h)],
        }),

        d.h3("Custom Info Text"),
        d.p("Use a render function to customize the info text."),
        ComponentExample(h, {
          code: effectDemoCode("PaginationCompoundCustomInfoDemo"),
          children: [PaginationCompoundCustomInfoDemo(h)],
        }),

        d.h3("Custom Layout"),
        ...d.jsxP(
          "Arrange components in any order. Here the page size selector is on the right.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationPageSizeRightDemo"),
          children: [PaginationPageSizeRightDemo(h)],
        }),

        d.h3("Dropdown Page Selector"),
        ...d.jsxP(
          'Use `pageSelector="dropdown"` on `Pagination.Controls` to render a dropdown\nselect instead of a text input for page navigation. This is useful when you\nwant users to pick from a list of available pages rather than typing a number.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationDropdownSelectorDemo"),
          children: [PaginationDropdownSelectorDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Internationalization"),
        ...d.jsxP(
          "Use the `labels` prop to customize all UI strings for different locales. All labels default to English.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("PaginationI18nDemo"),
          children: [PaginationI18nDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "Pagination",
          effect: effectProps("Pagination"),
        }),
      ]),
    ];
  },
});
