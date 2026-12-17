// Port of kumo-docs-astro/src/pages/components/table-of-contents.mdx (drafted by scripts/port-mdx.mjs).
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
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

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
          code: demoCode("TableOfContentsBasicDemo"),
          children: [TableOfContentsBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          highlight(
            "tsx",
            `import { TableOfContents } from "@cloudflare/kumo";`,
          ),
        ),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { TableOfContents } from "@cloudflare/kumo/components/table-of-contents";`,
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
        h.p,
        h.p.children(
          "This component is purely presentational — you control ",
          h.code("active"),
          " on each item.\nFor automatic scroll tracking, pair it with the ",
          h.code("useTableOfContentsActiveId"),
          "\nhook below.",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Scroll tracking"),
        h.p,
        h.p.children(
          h.code("useTableOfContentsActiveId"),
          " derives the active section from scroll position:\npass the section ids in document order and it returns the id of the topmost\nsection in view, plus a ",
          h.code("selectSection"),
          " action that pins a clicked section\nuntil the smooth scroll settles (so short sections stay highlighted after a\njump). Hash deep-links (",
          h.code("#usage"),
          ") are handled automatically. The hook is\nSSR-safe — all DOM access happens in effects.",
        ),
        h.p,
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
        h.p,
        h.p.children(
          "Pass a ",
          h.code("root"),
          " element to track a custom scroll container instead of the\nviewport (and ",
          h.code("trackHash: false"),
          " when hash navigation doesn’t apply):",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("TableOfContentsScrollspyDemo"),
          children: [TableOfContentsScrollspyDemo(h)],
        }),
        d.h3("Options"),
        h.p,
        h.p.children(
          h.code("ids"),
          " — section anchor ids, in document order (required). ",
          h.code("offset"),
          " — px from\nthe top of the viewport/root to the activation line, typically your fixed\nheader height (default ",
          h.code("0"),
          "). ",
          h.code("root"),
          " — custom scroll container (default:\nviewport). ",
          h.code("trackHash"),
          " — select the section from ",
          h.code("location.hash"),
          " on load and\n",
          h.code("hashchange"),
          " (default ",
          h.code("true"),
          ").",
        ),
        h.p,
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Interactive"),
        h.p,
        h.p.children(
          "Click an item to set it as active. The consumer controls state via ",
          h.code("active"),
          "\nand ",
          h.code("onClick"),
          ".",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("TableOfContentsInteractiveDemo"),
          children: [TableOfContentsInteractiveDemo(h)],
        }),
        d.h3("No active item"),
        h.p,
        h.p.children(
          "When no item has ",
          h.code("active"),
          " set, all items show the default subtle text style\nwith a hover indicator.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("TableOfContentsNoActiveDemo"),
          children: [TableOfContentsNoActiveDemo(h)],
        }),
        d.h3("Groups"),
        h.p,
        h.p.children(
          "Use ",
          h.code("TableOfContents.Group"),
          " to organize items into labeled sections with\nindented children. Groups support two modes: pass an ",
          h.code("href"),
          " to make the group\nlabel a clickable link (like “Examples” and “API” below), or omit it for a\nplain non-interactive title (like “Getting Started”).",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("TableOfContentsGroupDemo"),
          children: [TableOfContentsGroupDemo(h)],
        }),
        d.h3("Without title"),
        h.p,
        h.p.children(
          "The title sub-component is optional — use ",
          h.code("TableOfContents.List"),
          " directly if\nyou don’t need a heading.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("TableOfContentsWithoutTitleDemo"),
          children: [TableOfContentsWithoutTitleDemo(h)],
        }),
        d.h3("Custom element"),
        h.p,
        h.p.children(
          "Use the ",
          h.code("render"),
          " prop to swap the default anchor for a button, router link, or\nany element.",
        ),
        h.p,
        ComponentExample(h, {
          code: demoCode("TableOfContentsRenderPropDemo"),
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
        d.h3("`TableOfContents`"),
        h.p.children(
          "Root nav container with a default ",
          h.code("aria-label"),
          " of “Table of contents”.",
        ),
        PropsTable(h, { component: "TableOfContents" }),
        d.h3("`TableOfContents.Title`"),
        h.p.children(
          "Optional uppercase heading displayed above the list (renders a ",
          h.code("<p>"),
          ").",
        ),
        PropsTable(h, { component: "TableOfContents.Title" }),
        d.h3("`TableOfContents.List`"),
        h.p.children("List container with a left border rail."),
        PropsTable(h, { component: "TableOfContents.List" }),
        d.h3("`TableOfContents.Item`"),
        h.p,
        h.p.children(
          "Individual navigation link. Set ",
          h.code("active"),
          " for the current section. Use the\n",
          h.code("render"),
          " prop to swap the anchor for a router link or button.",
        ),
        h.p,
        PropsTable(h, { component: "TableOfContents.Item" }),
        d.h3("`TableOfContents.Group`"),
        h.p.children(
          "Groups items under a labeled section with indented children. Pass ",
          h.code("href"),
          " to make the label a clickable link, or omit for a plain title.",
        ),
        PropsTable(h, { component: "TableOfContents.Group" }),
      ]),
    ];
  },
});
