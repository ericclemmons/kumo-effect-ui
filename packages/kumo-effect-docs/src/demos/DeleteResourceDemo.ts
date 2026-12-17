// Port of kumo-docs-astro/src/components/demos/DeleteResourceDemo.tsx.
import { Button, DeleteResource } from "@kumo-effect/kumo";
import { Duration, Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  ClickedDelete: {},
  FinishedDelete: {},
});

const Sleep = Command.make(
  "kumo-docs/DeleteResourceDemoSleep",
  { args: { ms: Schema.Number } },
  ({ ms }) => Effect.sleep(Duration.millis(ms)),
);

interface DemoOptions {
  readonly name: string;
  readonly resourceType: string;
  readonly resourceName: string;
  /** The delete fails with "Something went wrong" and the dialog stays open. */
  readonly fails?: boolean;
}

const demo = ({ name, resourceType, resourceName, fails }: DemoOptions) =>
  Html.component({
    name,
    model: Schema.Struct({
      open: Schema.Boolean,
      isDeleting: Schema.Boolean,
      errorMsg: Schema.String,
    }),
    message: Message,
  }).make({
    init: () => ({ open: false, isDeleting: false, errorMsg: "" }),
    update: {
      ChangedOpen: ($, { open }) => $.evolve({ open }),
      ClickedDelete: ($) =>
        $.evolve({ errorMsg: "", isDeleting: true }).run(
          Command.map(Sleep.make({ ms: 2000 }), () => Message.FinishedDelete()),
        ),
      FinishedDelete: ($) =>
        fails
          ? $.evolve({ isDeleting: false, errorMsg: "Something went wrong" })
          : $.evolve({ isDeleting: false, open: false }),
    },
    view: (h, { open, isDeleting, errorMsg }) =>
      // React's fragment: page-parity unwraps `data-kumo-fragment`.
      h.span
        .attr("data-kumo-fragment", "")
        .style({ display: "contents" })
        .children(
          Button(h, {
            variant: "destructive",
            onClick: Message.ChangedOpen({ open: true }),
            children: `Delete ${resourceType}`,
          }),
          DeleteResource(h, {
            open,
            onOpenChange: (open) => Message.ChangedOpen({ open }),
            resourceType,
            resourceName,
            onDelete: Message.ClickedDelete(),
            isDeleting,
            ...(fails ? { errorMessage: errorMsg } : {}),
          }),
        ),
  });

const Basic = demo({
  name: "DeleteResourceBasicDemo",
  resourceType: "Zone",
  resourceName: "example.com",
});

export const DeleteResourceBasicDemo = <M>(h: Html.H<M>) => Basic(h, {});

const Worker = demo({
  name: "DeleteResourceWorkerDemo",
  resourceType: "Worker",
  resourceName: "api-gateway-worker",
});

export const DeleteResourceWorkerDemo = <M>(h: Html.H<M>) => Worker(h, {});

const ErrorDemo = demo({
  name: "DeleteResourceErrorDemo",
  resourceType: "Zone",
  resourceName: "example.com",
  fails: true,
});

export const DeleteResourceErrorDemo = <M>(h: Html.H<M>) => ErrorDemo(h, {});
