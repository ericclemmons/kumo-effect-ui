// Port of kumo-docs-astro/src/pages/components-vs-blocks.mdx (drafted by scripts/port-mdx.mjs).
import { Callout } from "../../components/docs/Callout.ts";
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "components-vs-blocks",
  title: "Components vs Blocks",
  description:
    "Understanding how Kumo delivers different types of building blocks: versioned components you import, and copy-paste blocks you own.",
  content: (d) => {
    const { h } = d;
    return [
      d.h2("The Building Block Spectrum"),
      h.p.children(
        "Not everything belongs in a design system library. Kumo distinguishes between ",
        h.strong.children("components"),
        " (shared, versioned primitives) and ",
        h.strong.children("blocks"),
        " (patterns you copy and own). Understanding this distinction helps you build applications faster while maintaining the right level of ownership.",
      ),
      h.p.children(
        "This isn’t just organizational preference — it’s about responsibility. Components are primitives we maintain, test, and version. Blocks are helpful starting points that you extend and adapt to your needs.",
      ),
      d.h2("Components"),
      h.p.children(
        "Components are the atomic, reusable UI elements that form the foundation of your application. Button, Input, Dialog, Badge — these are content-agnostic, context-agnostic building blocks designed for maximum reuse across any product.",
      ),
      d.h4("Characteristics"),
      h.ul.children(
        h.li.children(
          h.strong.children("Versioned & maintained"),
          " — We own the API, fix bugs, and ship updates",
        ),
        h.li.children(
          h.strong.children("Tree-shakeable"),
          " — Import only what you use, no bloat",
        ),
        h.li.children(
          h.strong.children("Accessible by default"),
          " — Built on Base UI primitives with proper ARIA support",
        ),
        h.li.children(
          h.strong.children("Design-system compliant"),
          " — Semantic tokens, consistent variants, predictable APIs",
        ),
        h.li.children(
          h.strong.children("Agnostic"),
          " — No business logic, no product-specific assumptions",
        ),
      ),
      d.h3("How to Use"),
      h.p.children("Import directly from the package:"),
      d.code(
        highlight(
          "tsx",
          `import { Button, Input, Dialog, Badge } from "@cloudflare/kumo";

// Or use granular imports for better tree-shaking
import { Button } from "@cloudflare/kumo/components/button";`,
        ),
      ),
      h.p.children(
        "When Kumo ships a new version, you get bug fixes and improvements automatically. Your code doesn’t change — just bump the version.",
      ),
      d.h2("Blocks"),
      h.p.children(
        "Blocks are compositions of components that solve common patterns, but aren’t agnostic enough to live in the core library. ",
        h.code("PageHeader"),
        ", ",
        h.code("ResourceList"),
        " — these are valuable, reusable patterns, but they may only apply to certain products or need product-specific customization.",
      ),
      d.h4("Characteristics"),
      h.ul.children(
        h.li.children(
          h.strong.children("You own it"),
          " — Code lives in your project, you control the implementation",
        ),
        h.li.children(
          h.strong.children("Fully customizable"),
          " — Modify anything beyond what props allow",
        ),
        h.li.children(
          h.strong.children("Composition-first"),
          " — Built from Kumo components, not raw HTML",
        ),
        h.li.children(
          h.strong.children("Starting points"),
          " — Patterns to extend, not constraints to work around",
        ),
        h.li.children(
          h.strong.children("Product-aware"),
          " — Can include business logic, layout assumptions, specific compositions",
        ),
      ),
      d.h3("How to Use"),
      h.p.children("Install a block from your project root."),
      d.code(highlight("bash", `npx @cloudflare/kumo add PageHeader`)),
      h.p.children(
        "The default directory is ",
        h.code("src/components/kumo"),
        ". To choose another directory, run ",
        h.code("npx @cloudflare/kumo init"),
        " before adding a block. The CLI saves your choice in ",
        h.code("kumo.json"),
        ". Use ",
        h.code("npx @cloudflare/kumo blocks"),
        " to list available blocks.",
      ),
      h.p.children(
        "Import the block from your local path in ",
        h.code("src/App.tsx"),
        ".",
      ),
      d.code(
        highlight(
          "tsx",
          `// Path depends on your kumo.json blocksDir setting
// Default: src/components/kumo/
import { PageHeader } from "./components/kumo/page-header/page-header";`,
        ),
      ),
      h.p.children(
        "The block code is now yours. Customize it, extend it, break it apart — whatever your product needs.",
      ),
      d.h2("A Practical Example"),
      h.p.children(
        "Consider a ",
        h.code("ProductCard"),
        ". It’s a specific arrangement of components for a specific use case:",
      ),
      d.code(
        highlight(
          "tsx",
          `// This is a "block" or "recipe" - a specific composition
// of design system components for a particular pattern

<Surface className="rounded-lg p-4">
  <img src={imgSrc} alt={imgAlt} className="rounded-md" />
  <div className="mt-3">
    <Text size="lg" weight="semibold">
      {title}
    </Text>
    <Text className="text-kumo-subtle">{description}</Text>
    <StarRating rating={rating} />
  </div>
  <div className="mt-4">
    <Button variant="primary">Add to cart</Button>
  </div>
</Surface>`,
        ),
      ),
      h.p.children(
        "All those components (",
        h.code("Surface"),
        ", ",
        h.code("Text"),
        ", ",
        h.code("Button"),
        ") come from Kumo. But the specific arrangement? That’s a pattern you own and customize.",
      ),
      d.h2("Decision Framework"),
      h.p.children(
        "Asking “is this a component or a block?” really means asking about ownership and reuse:",
      ),
      d.h4("Use a Component when…"),
      h.ul.children(
        h.li.children("It’s content-agnostic (works with any data)"),
        h.li.children("It’s context-agnostic (works in any layout)"),
        h.li.children("Multiple products need the exact same thing"),
        h.li.children("Accessibility and consistency matter most"),
        h.li.children("You want automatic updates and maintenance"),
      ),
      d.h4("Use a Block when…"),
      h.ul.children(
        h.li.children("You need to customize beyond props"),
        h.li.children("The pattern is product-specific"),
        h.li.children("It includes business logic or layout assumptions"),
        h.li.children("You want full control over implementation"),
        h.li.children("You prefer copy-paste over package dependency"),
      ),
      Callout(h, {
        type: "info",
        children: [
          h.p.children(
            h.strong.children("Default to thinking “component first.”"),
            " Even when building something\nspecific, ask yourself: “Can I build this from existing components?” The\nanswer is usually yes. Components compose into blocks, and blocks can always\nbe broken apart again.",
          ),
        ],
      }),
      d.h2("Movement Between Levels"),
      h.p.children(
        "Things can move between these categories. A pattern that starts as a one-off in your application might become widely used enough to warrant extraction into a block. A block that proves universally useful might graduate to a full component.",
      ),
      h.p.children(
        h.strong.children("The key principle:"),
        " Things should move ",
        h.em.children("down"),
        " into the design system rather than cluttering it with too-specific patterns that need to be weeded out later. Wait for reuse to prove itself before promoting something to a shared component.",
      ),
      h.p.children(
        "This is why blocks exist as a middle ground. They’re patterns worth sharing, but without the commitment of maintaining a versioned API. You get the starting point; you own the evolution.",
      ),
      d.h2("Summary"),
      h.table.children(
        h.thead.children(
          h.tr.children(
            h.th.children(),
            h.th.children("Components"),
            h.th.children("Blocks"),
          ),
        ),
        h.tbody.children(
          h.tr.children(
            h.td.children(h.strong.children("Delivery")),
            h.td.children("NPM package import"),
            h.td.children("CLI copy to your project"),
          ),
          h.tr.children(
            h.td.children(h.strong.children("Ownership")),
            h.td.children("Kumo maintains"),
            h.td.children("You own & customize"),
          ),
          h.tr.children(
            h.td.children(h.strong.children("Updates")),
            h.td.children("Automatic via version bump"),
            h.td.children("Manual (re-install or merge)"),
          ),
          h.tr.children(
            h.td.children(h.strong.children("Customization")),
            h.td.children("Props & className only"),
            h.td.children("Full source code access"),
          ),
          h.tr.children(
            h.td.children(h.strong.children("Examples")),
            h.td.children("Button, Input, Dialog, Badge"),
            h.td.children("PageHeader, ResourceList"),
          ),
        ),
      ),
      d.h2("Related"),
      h.ul.children(
        h.li.children(
          h.a.attr("href", "/installation").children("Installation"),
          " — Get started with Kumo",
        ),
        h.li.children(
          h.a.attr("href", "/cli").children("CLI"),
          " — Install blocks and access documentation",
        ),
        h.li.children(
          h.a.attr("href", "/contributing").children("Contributing"),
          " — Add new components and blocks",
        ),
      ),
    ];
  },
});
