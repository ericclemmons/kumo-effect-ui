// Port of kumo-docs-astro/src/pages/installation.mdx (drafted by scripts/port-mdx.mjs).
import { Callout } from "../../components/docs/Callout.ts";
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "installation",
  title: "Installation",
  description:
    "Get started with Kumo by installing the package and importing components.",
  content: (d) => {
    const { h } = d;
    return [
      d.h2("NPM Registry"),
      h.p.children(
        "The ",
        h.code("@cloudflare/kumo"),
        " package is published to the public npm registry. No special configuration is required for installation.",
      ),
      d.h2("Install Package"),
      h.p.children(
        "Install Kumo using your preferred package manager. The current version is ",
        h.code.children(`v${__KUMO_VERSION__}`),
        ".",
      ),
      d.h4("npm"),
      d.code(highlight("bash", `npm install @cloudflare/kumo`)),
      d.h4("pnpm"),
      d.code(highlight("bash", `pnpm add @cloudflare/kumo`)),
      d.h4("yarn"),
      d.code(highlight("bash", `yarn add @cloudflare/kumo`)),
      d.h4("Peer Dependencies"),
      h.p.children(
        "Kumo requires the following peer dependencies. Most React projects will already have these installed:",
      ),
      d.code(
        highlight(
          "bash",
          `# Required peer dependencies
pnpm add react react-dom @phosphor-icons/react`,
        ),
      ),
      d.h2("Import Components"),
      h.p.children(
        "Import components from the main package or use granular imports for better tree-shaking:",
      ),
      d.h4("Main Package Import"),
      d.code(
        highlight(
          "tsx",
          `import { Button, Input, LayerCard } from "@cloudflare/kumo";`,
        ),
      ),
      d.h4("Granular Import (Recommended)"),
      d.code(
        highlight(
          "tsx",
          `import { Button } from "@cloudflare/kumo/components/button";
import { Input } from "@cloudflare/kumo/components/input";`,
        ),
      ),
      d.h2("Base UI Primitives"),
      h.p.children(
        "Kumo is built on top of ",
        h.a.attr("href", "https://base-ui.com").children("Base UI"),
        ", a library of unstyled, accessible React components. For advanced use cases where you need access to the underlying primitives, Kumo re-exports all 37 Base UI components with both barrel and granular imports:",
      ),
      d.h4("Barrel Import (Convenient)"),
      d.code(
        highlight(
          "tsx",
          `// Import multiple primitives at once
import { Popover, Slider, Accordion } from "@cloudflare/kumo/primitives";`,
        ),
      ),
      d.h4("Granular Imports (Recommended for Performance)"),
      d.code(
        highlight(
          "tsx",
          `// Import individual primitives for better tree-shaking
import { Popover } from "@cloudflare/kumo/primitives/popover";
import { Slider } from "@cloudflare/kumo/primitives/slider";
import { Accordion } from "@cloudflare/kumo/primitives/accordion";`,
        ),
      ),
      h.p.children(
        "Granular imports result in smaller bundle sizes by only including the primitives you actually use.",
      ),
      Callout(h, {
        type: "info",
        children: [
          h.p.children(
            h.strong.children("Available Primitives (37 total):"),
            " Layout · Accordion, Collapsible,\nSeparator, ScrollArea, Toolbar — Overlays · AlertDialog, Dialog, Popover,\nPreviewCard, Tooltip, Toast — Menus · Menu, Menubar, ContextMenu,\nNavigationMenu — Form Controls · Autocomplete, Button, Checkbox,\nCheckboxGroup, Combobox, Input, NumberField, Radio, RadioGroup, Select,\nSlider, Switch, Toggle, ToggleGroup — Form Structure · Field, Fieldset, Form —\nDisplay · Avatar, Meter, Progress, Tabs",
          ),
        ],
      }),
      Callout(h, {
        type: "warning",
        children: [
          h.p.children(
            h.strong.children("Note:"),
            " Prefer using styled Kumo components when available. Primitives are\nintended for building custom components that aren’t yet available in Kumo, or\nfor cases requiring fine-grained control over styling and behavior.",
          ),
        ],
      }),
      d.h2("Import Styles"),
      h.p.children(
        "Kumo provides two CSS distribution options depending on your setup:",
      ),
      d.h3("For Tailwind CSS Users (Recommended)"),
      h.p.children(
        "If your application uses Tailwind CSS, add Kumo’s source files to your content configuration and import the styles. ",
        h.strong.children("Import order matters"),
        " — Kumo styles must come before ",
        h.code('@import "tailwindcss"'),
        " so that Kumo’s theme tokens are registered first:",
      ),
      Callout(h, {
        type: "warning",
        children: [
          h.p.children(
            h.strong.children("Important:"),
            " Tailwind CSS v4 does not scan ",
            h.code("node_modules/"),
            " by default. You\nmust add a ",
            h.code("@source"),
            " directive so Tailwind can discover the utility classes\nused by Kumo components. Without this, components may render with missing\nstyles (e.g. Dialogs not centered).",
          ),
        ],
      }),
      d.code(
        highlight(
          "css",
          `/* app.css or main.css */
@source "../node_modules/@cloudflare/kumo/dist/**/*.{js,jsx,ts,tsx}";
@import "@cloudflare/kumo/styles/tailwind";
@import "tailwindcss";

/* Your custom styles */`,
        ),
      ),
      Callout(h, {
        type: "info",
        children: [
          h.p.children(
            "The ",
            h.code("@source"),
            " path is relative to your CSS file. Adjust it based on your\nproject structure — e.g. if your CSS is in ",
            h.code("src/styles/"),
            ", you may need\n",
            h.code(
              "../../node_modules/@cloudflare/kumo/dist/**/*.{js,jsx,ts,tsx}",
            ),
            ".",
          ),
        ],
      }),
      h.p.children(
        "Note: You can also use the default export ",
        h.code("@cloudflare/kumo/styles"),
        " which is equivalent to ",
        h.code("styles/tailwind"),
        ".",
      ),
      d.h3("For Non-Tailwind Users (Standalone)"),
      h.p.children(
        "If your application doesn’t use Tailwind CSS, use the standalone build which includes all compiled styles:",
      ),
      d.code(
        highlight(
          "tsx",
          `// In your app entry point (e.g., main.tsx, index.tsx)
import "@cloudflare/kumo/styles/standalone";`,
        ),
      ),
      h.p.children(
        "The standalone build includes all Tailwind utilities and Kumo component styles pre-compiled. No Tailwind configuration needed!",
      ),
      d.h2("Isolate Your App Root"),
      h.p.children(
        "Kumo’s floating components (",
        h.code("Select"),
        ", ",
        h.code("Combobox"),
        ", ",
        h.code("Dropdown"),
        ", ",
        h.code("Popover"),
        ", ",
        h.code("Tooltip"),
        ", ",
        h.code("Dialog"),
        ", and others) render their popups in a portal at the end of ",
        h.code("document.body"),
        ". Because Kumo doesn’t apply a ",
        h.code("z-index"),
        " to these popups, any positive ",
        h.code("z-index"),
        " in your own layout (a sticky header, for example) can paint above an open popup.",
      ),
      h.p.children(
        "To prevent this, add ",
        h.code("isolation: isolate"),
        " to your application’s root element, as ",
        h.a
          .attr(
            "href",
            "https://base-ui.com/react/overview/quick-start#portals",
          )
          .children("Base UI recommends"),
        ":",
      ),
      d.code(
        highlight(
          "css",
          `/* The element that wraps your entire app, e.g. #root or #app */
.root {
  isolation: isolate;
}`,
        ),
      ),
      h.p.children("Or with Tailwind:"),
      d.code(
        highlight(
          "tsx",
          `<div id="root" className="isolate">
  {/* Your app */}
</div>`,
        ),
      ),
      h.p.children(
        "This creates a separate stacking context for your app’s content, so portaled popups always appear on top regardless of the ",
        h.code("z-index"),
        " values used inside your layout. Apply it to the element that wraps your app’s content, not to ",
        h.code("<body>"),
        " — isolating the body would put the portals inside the same stacking context and defeat the purpose.",
      ),
      Callout(h, {
        type: "info",
        children: [
          h.p.children(
            "If you find yourself reaching for ",
            h.code("z-index"),
            " to get a Kumo popup to show above\nyour own UI, that’s a sign something is off. The fix is almost always\nisolating your app root as shown above, not raising the popup’s ",
            h.code("z-index"),
            " or\ntargeting Base UI’s internal data attributes.",
          ),
        ],
      }),
      d.h2("Usage Example"),
      h.p.children(
        "Here’s a complete example of using Kumo components with Tailwind CSS:",
      ),
      d.h4("CSS File (app.css)"),
      d.code(
        highlight(
          "css",
          `@source "../node_modules/@cloudflare/kumo/dist/**/*.{js,jsx,ts,tsx}";
@import "@cloudflare/kumo/styles/tailwind";
@import "tailwindcss";`,
        ),
      ),
      h.p.children(
        "Note: The ",
        h.code("@source"),
        " path is relative to your CSS file. Adjust it based on your project structure.",
      ),
      d.h4("Component File (App.tsx)"),
      d.code(
        highlight(
          "tsx",
          `import { Button, Input, LayerCard } from "@cloudflare/kumo";
import "./app.css";

export default function App() {
  return (
    <LayerCard className="rounded-lg p-6">
      <h1 className="mb-4 text-2xl font-bold">Welcome to Kumo</h1>
      <Input placeholder="Enter your name..." className="mb-4" />
      <Button variant="primary">Submit</Button>
    </LayerCard>
  );
}`,
        ),
      ),
      d.h2("Blocks vs Components"),
      h.p.children(
        "Kumo provides two types of building blocks for your application:",
      ),
      d.h3("Components (NPM Exports)"),
      h.p.children(
        "Components are published as NPM exports and can be imported directly from the package. These are the core UI primitives like ",
        h.code("Button"),
        ", ",
        h.code("Input"),
        ", and ",
        h.code("Dialog"),
        ".",
      ),
      d.code(
        highlight(
          "tsx",
          `import { Button, Input, Dialog } from "@cloudflare/kumo";`,
        ),
      ),
      h.p.children(
        "Use components when you need consistent, pre-styled UI primitives that integrate seamlessly with your application. Components are versioned, tree-shakeable, and receive automatic updates.",
      ),
      d.h3("Blocks (CLI Installation)"),
      h.p.children(
        "Blocks are higher-level compositions (like ",
        h.code("PageHeader"),
        " and ",
        h.code("ResourceListPage"),
        ") that are installed via the Kumo CLI. Blocks give you full ownership of the code, allowing you to customize them to your specific needs.",
      ),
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
      h.p.children("Import your copy from ", h.code("src/App.tsx"), "."),
      d.code(
        highlight(
          "tsx",
          `import { PageHeader } from "./components/kumo/page-header/page-header";`,
        ),
      ),
      Callout(h, {
        type: "info",
        children: [
          h.strong.children("When to use blocks:"),
          h.ul
            .attrs({ class: "mt-2 space-y-1 text-sm" })
            .children(
              h.li.children("You need to customize the component beyond props"),
              h.li.children("You want full control over the implementation"),
              h.li.children("You’re building application-specific layouts"),
              h.li.children(
                "You prefer copy-paste over package dependencies for certain code",
              ),
            ),
        ],
      }),
      d.h2("Utilities"),
      h.p.children("Kumo also exports utility functions for common tasks:"),
      d.code(
        highlight(
          "tsx",
          `import { cn, safeRandomId, LinkProvider } from "@cloudflare/kumo";

// Merge class names with Tailwind
const className = cn("base-class", condition && "conditional-class");

// Generate safe random IDs
const id = safeRandomId();

// Configure link component for your framework (maps href to your router)
<LinkProvider component={YourAppLink}>{/* Your app */}</LinkProvider>;`,
        ),
      ),
    ];
  },
});
