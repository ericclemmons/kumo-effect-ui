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
          highlight(
            "tsx",
            `import { TableOfContents } from "@cloudflare/kumo";

export default function Example() {
  return (
    <TableOfContents>
      <TableOfContents.Title>On this page</TableOfContents.Title>
      <TableOfContents.List>
        <TableOfContents.Item href="#intro" active>
          Introduction
        </TableOfContents.Item>
        <TableOfContents.Item href="#api">API Reference</TableOfContents.Item>
      </TableOfContents.List>
    </TableOfContents>
  );
}`,
          ),
        ),
        ...d.jsxP(
          "This component is purely presentational — you control `active` on each item.\nFor automatic scroll tracking, pair it with the `useTableOfContentsActiveId`\nhook below.",
        ),
      ]),

      ComponentSection(h, [
        d.h2("Scroll tracking"),
        ...d.jsxP(
          "`useTableOfContentsActiveId` derives the active section from scroll position:\npass the section ids in document order and it returns the id of the topmost\nsection in view, plus a `selectSection` action that pins a clicked section\nuntil the smooth scroll settles (so short sections stay highlighted after a\njump). Hash deep-links (`#usage`) are handled automatically. The hook is\nSSR-safe — all DOM access happens in effects.",
        ),
        d.code(
          highlight(
            "tsx",
            `import { TableOfContents, useTableOfContentsActiveId } from "@cloudflare/kumo";

export default function Example({ headings }) {
  const { activeId, selectSection } = useTableOfContentsActiveId({
    ids: headings.map((h) => h.slug),
    offset: 64, // fixed header height in px
  });

  return (
    <TableOfContents>
      <TableOfContents.Title>On this page</TableOfContents.Title>
      <TableOfContents.List>
        {headings.map((h) => (
          <TableOfContents.Item
            key={h.slug}
            href={\`#\${h.slug}\`}
            active={activeId === h.slug}
            onClick={() => selectSection(h.slug)}
          >
            {h.text}
          </TableOfContents.Item>
        ))}
      </TableOfContents.List>
    </TableOfContents>
  );
}`,
          ),
        ),
        ...d.jsxP(
          "Pass a `root` element to track a custom scroll container instead of the\nviewport (and `trackHash: false` when hash navigation doesn’t apply):",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsScrollspyDemo"),
          children: [TableOfContentsScrollspyDemo(h)],
        }),
        d.h3("Options"),
        ...d.jsxP(
          "`ids` — section anchor ids, in document order (required). `offset` — px from\nthe top of the viewport/root to the activation line, typically your fixed\nheader height (default `0`). `root` — custom scroll container (default:\nviewport). `trackHash` — select the section from `location.hash` on load and\n`hashchange` (default `true`).",
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Interactive"),
        ...d.jsxP(
          "Click an item to set it as active. The consumer controls state via `active`\nand `onClick`.",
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
        ...d.jsxP(
          "Use the `render` prop to swap the default anchor for a button, router link, or\nany element.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("TableOfContentsRenderPropDemo"),
          children: [TableOfContentsRenderPropDemo(h)],
        }),
        d.h4("React Router"),
        d.code(
          highlight(
            "tsx",
            `<TableOfContents.Item render={<Link to="/intro" />} active>
  Introduction
</TableOfContents.Item>`,
          ),
        ),
        d.h4("Next.js"),
        d.code(
          highlight(
            "tsx",
            `import Link from "next/link";

<TableOfContents.Item render={<Link href="/intro" />} active>
  Introduction
</TableOfContents.Item>;`,
          ),
        ),
        d.h4("Button (no navigation)"),
        d.code(
          highlight(
            "tsx",
            `<TableOfContents.Item render={<button type="button" />} onClick={handleClick}>
  Introduction
</TableOfContents.Item>`,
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
        ...d.jsxP(
          "Individual navigation link. Set `active` for the current section. Use the\n`render` prop to swap the anchor for a router link or button.",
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
