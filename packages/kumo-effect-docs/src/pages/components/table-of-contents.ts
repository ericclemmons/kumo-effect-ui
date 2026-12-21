// Port of kumo-docs-astro/src/pages/components/table-of-contents.mdx.
import { Icon } from "@kumo-effect/kumo";
import { LinkSimpleIcon } from "@kumo-effect/kumo/icons/LinkSimple";
import { slug } from "github-slugger";
import type { Html } from "effect/ui/html";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  TableOfContentsBasicDemo,
  TableOfContentsGroupDemo,
  TableOfContentsInteractiveDemo,
  TableOfContentsNoActiveDemo,
  TableOfContentsRenderPropDemo,
  TableOfContentsScrollspyDemo,
  TableOfContentsWithoutTitleDemo,
} from "../../demos/TableOfContentsDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage, type Doc } from "../../lib/page.ts";

/**
 * A `### \`text\`` heading. `d.h3` registers it for the table of contents and
 * gives its id; this renders the text as `<code>`, as MDX does.
 */
const codeH3 = <M>(d: Doc<M>, h: Html.H<M>, text: string) => {
  d.h3(text);
  const id = slug(text);
  return h.h3
    .id(id)
    .class("group relative scroll-mt-24 mb-4 text-xl font-semibold")
    .children(
      h.a
        .attrs({ href: `#${id}`, "aria-label": `Link to section: ${text}` })
        .class("no-underline hover:underline")
        .children(
          h.span
            .class(
              "absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100",
            )
            .attr("aria-hidden", "true")
            .children(
              Icon(h, LinkSimpleIcon, { className: "size-4 text-kumo-subtle" }),
            ),
          h.code(text),
        ),
    );
};

export default definePage({
  slug: "table-of-contents",
  title: "Table of Contents",
  description:
    "Presentational compound component for section navigation with an active indicator bar.",
  sourceFile: "components/table-of-contents",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsBasicDemo"),
          children: [TableOfContentsBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { TableOfContents } from "@kumo-effect/kumo";`,
            ),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { TableOfContents } from "@kumo-effect/kumo";`,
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
              `import { TableOfContents } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  TableOfContents(h, {
    children: [
      TableOfContents.Title(h, { children: "On this page" }),
      TableOfContents.List(h, {
        children: [
          TableOfContents.Item(h, {
            href: "#intro",
            active: true,
            children: "Introduction",
          }),
          TableOfContents.Item(h, { href: "#api", children: "API Reference" }),
        ],
      }),
    ],
  });`,
            ),
          ),
        ),
        ...d.effectJsxP(
          "This component is purely presentational — you control `active` on each item.\nThe `useTableOfContentsActiveId` hook isn’t ported: for automatic scroll\ntracking, keep the active id in your model, as below.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("Scroll tracking"),
        ...d.effectJsxP(
          "`useTableOfContentsActiveId` isn’t ported. Keep the active section id in your\nmodel, and update it from a `Mount` that watches the sections (for example with\nan `IntersectionObserver`) and reports the topmost one in view. To keep short\nsections highlighted after a jump, the Mount can pin a clicked section until\nthe smooth scroll settles, as the demo below does.",
        ),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { TableOfContents } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
  ChangedActiveSection: { id: Schema.String },
});

export const Example = Html.component({
  name: "Example",
  model: Schema.Struct({ activeId: Schema.NullOr(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ activeId: null }),
  update: {
    ChangedActiveSection: ($, { id }) => $.evolve({ activeId: id }),
  },
  view: (h, { activeId }) =>
    h.div
      // TrackSections: your Mount.makeStream that emits the id of the
      // topmost section in view (see the demo below).
      .onMount(
        TrackSections({ ids: headings.map((heading) => heading.slug) }).pipe(
          Mount.map((id) => Message.ChangedActiveSection({ id })),
        ),
      )
      .children(
        TableOfContents(h, {
          children: [
            TableOfContents.Title(h, { children: "On this page" }),
            TableOfContents.List(h, {
              children: headings.map((heading) =>
                TableOfContents.Item(h, {
                  href: \`#\${heading.slug}\`,
                  active: activeId === heading.slug,
                  children: heading.text,
                }).key(heading.slug),
              ),
            }),
          ],
        }),
      ),
});`,
            ),
          ),
        ),
        ...d.effectJsxP(
          "To track a custom scroll container instead of the viewport, observe the\nsections inside it. The demo’s Mount does that, and ignores `location.hash`:",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsScrollspyDemo"),
          children: [TableOfContentsScrollspyDemo(h)],
        }),
        d.h3("Options"),
        ...d.effectJsxP(
          "There are no options, as the hook isn’t ported. Your Mount decides which ids it\nwatches, where the activation line is (such as your fixed header height), which\nscroll container it observes, and whether it reads `location.hash`.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Interactive"),
        ...d.effectJsxP(
          "Click an item to set it as active. Keep the active item in your model: `active`\nreads it, and `onClick` sends a message that updates it.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsInteractiveDemo"),
          children: [TableOfContentsInteractiveDemo(h)],
        }),
        d.h3("No active item"),
        ...d.jsxP(
          "When no item has `active` set, all items show the default subtle text style\nwith a hover indicator.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsNoActiveDemo"),
          children: [TableOfContentsNoActiveDemo(h)],
        }),
        d.h3("Groups"),
        ...d.jsxP(
          "Use `TableOfContents.Group` to organize items into labeled sections with\nindented children. Groups support two modes: pass an `href` to make the group\nlabel a clickable link (like “Examples” and “API” below), or omit it for a\nplain non-interactive title (like “Getting Started”).",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsGroupDemo"),
          children: [TableOfContentsGroupDemo(h)],
        }),
        d.h3("Without title"),
        ...d.jsxP(
          "The title sub-component is optional — use `TableOfContents.List` directly if\nyou don’t need a heading.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsWithoutTitleDemo"),
          children: [TableOfContentsWithoutTitleDemo(h)],
        }),
        d.h3("Custom element"),
        ...d.effectJsxP(
          'Use the `render` prop to draw the item with another `<a>` or `<button>` builder,\nsuch as `h.button.attr("type", "button")`.',
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsRenderPropDemo"),
          children: [TableOfContentsRenderPropDemo(h)],
        }),
        d.h4("React Router"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// React Router's <Link> doesn't apply to Effect UI. Render an anchor,
// and let your router handle the navigation.
TableOfContents.Item(h, {
  render: h.a.attr("href", "/intro"),
  active: true,
  children: "Introduction",
});`,
            ),
          ),
        ),
        d.h4("Next.js"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// next/link doesn't apply to Effect UI. Render a plain anchor.
TableOfContents.Item(h, {
  render: h.a.attr("href", "/intro"),
  active: true,
  children: "Introduction",
});`,
            ),
          ),
        ),
        d.h4("Button (no navigation)"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `TableOfContents.Item(h, {
  render: h.button.attr("type", "button"),
  onClick: Message.ClickedItem({ text: "Introduction" }),
  children: "Introduction",
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        codeH3(d, h, "TableOfContents"),
        d.p(
          "Root nav container with a default `aria-label` of “Table of contents”.",
        ),
        PropsTable(h, {
          component: "TableOfContents",
          effect: effectProps("TableOfContents"),
        }),
        codeH3(d, h, "TableOfContents.Title"),
        d.p(
          "Optional uppercase heading displayed above the list (renders a `<p>`).",
        ),
        PropsTable(h, {
          component: "TableOfContents.Title",
          effect: effectProps("TableOfContents.Title"),
        }),
        codeH3(d, h, "TableOfContents.List"),
        d.p("List container with a left border rail."),
        PropsTable(h, {
          component: "TableOfContents.List",
          effect: effectProps("TableOfContents.List"),
        }),
        codeH3(d, h, "TableOfContents.Item"),
        ...d.effectJsxP(
          "Individual navigation link. Set `active` for the current section. Use the\n`render` prop to draw it with another `<a>` or `<button>` builder.",
        ),
        PropsTable(h, {
          component: "TableOfContents.Item",
          effect: effectProps("TableOfContents.Item"),
        }),
        codeH3(d, h, "TableOfContents.Group"),
        d.p(
          "Groups items under a labeled section with indented children. Pass `href` to make the label a clickable link, or omit for a plain title.",
        ),
        PropsTable(h, {
          component: "TableOfContents.Group",
          effect: effectProps("TableOfContents.Group"),
        }),
      ]),
    ];
  },
});
