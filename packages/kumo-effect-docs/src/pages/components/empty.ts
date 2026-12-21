// Port of kumo-docs-astro/src/pages/components/empty.mdx (drafted by scripts/port-mdx.mjs).
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  EmptyBasicDemo,
  EmptyDemo,
  EmptyMinimalDemo,
  EmptySizesDemo,
  EmptyWithActionsDemo,
  EmptyWithCommandDemo,
} from "../../demos/EmptyDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "empty",
  title: "Empty",
  description:
    "A component to display when there's no content or data to show, with optional command line and actions.",
  sourceFile: "components/empty",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("EmptyDemo"),
          children: [EmptyDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Installation"),
        d.code(
          effectCode(
            highlight("ts", `import { Empty } from "@kumo-effect/kumo";`),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Empty, Icon } from "@kumo-effect/kumo";
import { PackageIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";

export const Example = <M>(h: Html.H<M>) =>
  Empty(h, {
    icon: Icon(h, PackageIcon, { size: 48 }),
    title: "No packages found",
    description: "Get started by installing your first package.",
    commandLine: "npm install @kumo/ui",
  });`,
            ),
          ),
        ),
      ]),
      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Basic"),
        ComponentExample(h, {
          code: effectDemoCode("EmptyBasicDemo"),
          children: [EmptyBasicDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Sizes"),
        h.p.children(
          "Empty states come in three sizes to fit different container contexts.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("EmptySizesDemo"),
          children: [EmptySizesDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("With Command Line"),
        h.p.children("Include a copyable command to help users get started."),
        ComponentExample(h, {
          code: effectDemoCode("EmptyWithCommandDemo"),
          children: [EmptyWithCommandDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("With Actions"),
        h.p.children("Add custom action buttons using the contents prop."),
        ComponentExample(h, {
          code: effectDemoCode("EmptyWithActionsDemo"),
          children: [EmptyWithActionsDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("Minimal"),
        h.p.children("At minimum, only a title is required."),
        ComponentExample(h, {
          code: effectDemoCode("EmptyMinimalDemo"),
          children: [EmptyMinimalDemo(h)],
        }),
      ]),
      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "Empty", effect: effectProps("Empty") }),
      ]),
    ];
  },
});
