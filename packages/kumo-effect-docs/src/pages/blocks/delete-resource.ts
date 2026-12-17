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
import { demoCode, highlight } from "../../lib/highlight.ts";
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
          code: demoCode("DeleteResourceBasicDemo"),
          children: [DeleteResourceBasicDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Installation"),
        ...d.jsxP(
          "Import DeleteResource from `@cloudflare/kumo` to use it as-is.\nTo customize the source, follow the steps below to copy the block into your\nproject.",
        ),
        h.div.class("space-y-4").children(
          h.div.children(
            d.p("**1. Initialize Kumo config (first time only)**"),
            d.code(highlight("bash", `npx @cloudflare/kumo init`)),
          ),
          h.div.children(
            d.p("**2. Install the block**"),
            d.code(
              highlight("bash", `npx @cloudflare/kumo add DeleteResource`),
            ),
          ),
          h.div.children(
            d.p("**3. Import from your local path**"),
            d.code(
              highlight(
                "tsx",
                `// The path depends on your kumo.json blocksDir setting
// Default: src/components/kumo/
import { DeleteResource } from "./components/kumo/delete-resource/delete-resource";`,
              ),
            ),
          ),
        ),
        Callout(h, {
          type: "info",
          children: [
            d.p(
              "**Why blocks?** Blocks give you full ownership of the code,\nallowing you to customize deletion flows to fit your specific needs. They’re\nideal for critical actions that often need project-specific modifications.",
            ),
          ],
        }),
      ]),

      ComponentSection(h, [
        d.h2("Usage"),
        d.code(
          highlight(
            "tsx",
            `import { useState } from "react";
import { DeleteResource } from "./components/kumo/delete-resource/delete-resource";
import { Button } from "@cloudflare/kumo";

export default function Example() {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteZone("example.com");
      setOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Delete Zone
      </Button>
      <DeleteResource
        open={open}
        onOpenChange={setOpen}
        resourceType="Zone"
        resourceName="example.com"
        onDelete={handleDelete}
        isDeleting={isDeleting}
      />
    </>
  );
}`,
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
          code: demoCode("DeleteResourceWorkerDemo"),
          children: [DeleteResourceWorkerDemo(h)],
        }),
        d.h3("Error State"),
        ...d.jsxP("Use the errorMessage prop to show an error message."),
        ComponentExample(h, {
          code: demoCode("DeleteResourceErrorDemo"),
          children: [DeleteResourceErrorDemo(h)],
        }),
      ]),

      ComponentSection(h, [
        d.h2("API Reference"),
        PropsTable(h, { component: "DeleteResource" }),
      ]),
    ];
  },
});
