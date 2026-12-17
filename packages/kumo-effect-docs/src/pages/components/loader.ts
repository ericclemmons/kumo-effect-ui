// Port of kumo-docs-astro/src/pages/components/loader.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  LoaderBasicDemo,
  LoaderCustomSizeDemo,
} from "../../demos/LoaderDemo.ts";
import { demoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "loader",
  title: "Loader",
  description: "A loading spinner to indicate loading state.",
  sourceFile: "components/loader",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: demoCode("LoaderBasicDemo"),
          children: [LoaderBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(highlight("tsx", `import { Loader } from "@cloudflare/kumo";`)),
        d.h3("Granular"),
        d.code(
          highlight(
            "tsx",
            `import { Loader } from "@cloudflare/kumo/components/loader";`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { Loader } from "@cloudflare/kumo";

export default function Example() {
  return <Loader />;
}`,
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Default Size"),
        ComponentExample(h, {
          code: demoCode("LoaderBasicDemo"),
          key: "LoaderBasicDemo-2",
          children: [LoaderBasicDemo(h)],
        }),
        d.h3("Custom Size"),
        ComponentExample(h, {
          code: demoCode("LoaderCustomSizeDemo"),
          children: [LoaderCustomSizeDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Loader" }),
      ]),
    ];
  },
});
