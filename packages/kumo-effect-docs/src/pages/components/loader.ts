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
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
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
          code: effectDemoCode("LoaderBasicDemo"),
          children: [LoaderBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.h3("Barrel"),
        d.code(
          effectCode(
            highlight("ts", `import { Loader } from "@kumo-effect/kumo";`),
          ),
        ),
        d.h3("Granular"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `// @ericclemmons/kumo-effect-ui has one entry point for components.
import { Loader } from "@kumo-effect/kumo";`,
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
              `import { Loader } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) => Loader(h);`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Default Size"),
        ComponentExample(h, {
          code: effectDemoCode("LoaderBasicDemo"),
          key: "LoaderBasicDemo-2",
          children: [LoaderBasicDemo(h)],
        }),
        d.h3("Custom Size"),
        ComponentExample(h, {
          code: effectDemoCode("LoaderCustomSizeDemo"),
          children: [LoaderCustomSizeDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Loader", effect: effectProps("Loader") }),
      ]),
    ];
  },
});
