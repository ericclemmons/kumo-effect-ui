// Port of kumo-docs-astro/src/pages/blocks/delete-resource.mdx.
import { Callout } from "../../components/docs/Callout.ts";
import {
  ComponentExample,
  ComponentSection,
} from "../../components/docs/ComponentExample.ts";
import { PropsTable } from "../../components/docs/PropsTable.ts";
import {
  DeleteResourceBasicDemo,
  DeleteResourceErrorDemo,
  DeleteResourceWorkerDemo,
} from "../../demos/DeleteResourceDemo.ts";
import { effectProps } from "../../lib/component-registry.ts";
import { effectCode, effectDemoCode, highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "delete-resource",
  title: "Delete Resource",
  description:
    "A confirmation dialog for safely deleting resources, requiring users to type the resource name to confirm.",
  sourceFile: "blocks/delete-resource",
  content: (d) => {
    const { h } = d;
    return [
      ComponentSection(h, [
        ComponentExample(h, {
          code: effectDemoCode("DeleteResourceBasicDemo"),
          children: [DeleteResourceBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        ...d.effectJsxP(
          "Import `DeleteResource` from `@ericclemmons/kumo-effect-ui`. There is no\n`kumo add` CLI for Effect UI: the block ships in the package.",
        ),
        h.div
          .class("space-y-4")
          .children(
            h.div.children(
              d.effectP("**1. Install the package**"),
              d.code(
                effectCode(
                  highlight(
                    "bash",
                    `npm install @ericclemmons/kumo-effect-ui effect`,
                  ),
                ),
              ),
            ),
            h.div.children(
              d.effectP("**2. Import it**"),
              d.code(
                effectCode(
                  highlight(
                    "ts",
                    `import { DeleteResource } from "@kumo-effect/kumo";`,
                  ),
                ),
              ),
            ),
          ),
        Callout(h, {
          type: "info",
          children: [
            d.effectP(
              "**Why blocks?** In Effect UI, blocks ship in the package like\ncomponents. To change the deletion flow, copy `delete-resource.ts` from the\npackage source into your project and edit it.",
            ),
          ],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          effectCode(
            highlight(
              "ts",
              `import { Button, DeleteResource } from "@kumo-effect/kumo";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ClickedDelete: {},
  FinishedDelete: {},
});

const DeleteZone = Command.make(
  "app/DeleteZone",
  { args: { name: Schema.String } },
  ({ name }) =>
    Effect.promise(() => deleteZone(name)).pipe(
      Effect.as(Message.FinishedDelete()),
    ),
);

export const Example = Html.component({
  name: "Example",
  model: Schema.Struct({ open: Schema.Boolean, isDeleting: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false, isDeleting: false }),
  update: {
    ChangedOpen: ($, { open }) => $.evolve({ open }),
    ClickedDelete: ($) =>
      $.evolve({ isDeleting: true }).run(DeleteZone.make({ name: "example.com" })),
    FinishedDelete: ($) => $.evolve({ isDeleting: false, open: false }),
  },
  view: (h, { open, isDeleting }) =>
    h.div.children(
    Button(h, {
      variant: "destructive",
      onClick: Message.ChangedOpen({ open: true }),
      children: "Delete Zone",
    }),
    DeleteResource(h, {
      open,
      onOpenChange: (open) => Message.ChangedOpen({ open }),
      resourceType: "Zone",
      resourceName: "example.com",
      onDelete: Message.ClickedDelete(),
      isDeleting,
    }),
    ),
});`,
            ),
          ),
        ),
      ]),

      ComponentSection(h, [
        d.h2("Examples"),
        d.h3("Worker Deletion"),
        ...d.jsxP(
          "Works with any resource type - just change the resourceType and resourceName\nprops.",
        ),
        ComponentExample(h, {
          code: effectDemoCode("DeleteResourceWorkerDemo"),
          children: [DeleteResourceWorkerDemo(h)],
        }),
        d.h3("Error State"),
        ...d.jsxP("Use the errorMessage prop to show an error message."),
        ComponentExample(h, {
          code: effectDemoCode("DeleteResourceErrorDemo"),
          children: [DeleteResourceErrorDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, {
          component: "DeleteResource",
          effect: effectProps("DeleteResource"),
        }),
      ]),
    ];
  },
});
