// Port of kumo-docs-astro/src/components/demos/SensitiveInputDemo.tsx.
import { Button, SensitiveInput } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

export const SensitiveInputDemo = <M>(h: Html.H<M>) =>
  h.div.class("w-80").children(
    SensitiveInput(h, {
      label: "API Key",
      defaultValue: "sk_live_abc123xyz789",
    }),
  );

export const SensitiveInputSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    ...(["xs", "sm", "base", "lg"] as const).map((size) =>
      h.div.class("flex items-center gap-2").children(
        h.span.class("w-12 text-sm text-kumo-subtle").children(size),
        SensitiveInput(h, {
          label: `${size} size`,
          size,
          defaultValue: "secret-api-key-123",
        }),
      ),
    ),
  );

const ControlledMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  ClickedChange: {},
  ClickedClear: {},
});

const Controlled = Html.component({
  name: "SensitiveInputControlledDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: ControlledMessage,
}).make({
  init: () => ({ value: "my-secret-value" }),
  update: ($, message) =>
    ControlledMessage.match(message, {
      Changed: ({ value }) => $.evolve({ value }),
      ClickedChange: () => $.evolve({ value: "new-secret-" + Date.now() }),
      ClickedClear: () => $.evolve({ value: "" }),
    }),
  view: (h, { value }) =>
    h.div.class("flex w-80 flex-col gap-4").children(
      SensitiveInput(h, {
        label: "Controlled Secret",
        value,
        onValueChange: (next) => ControlledMessage.Changed({ value: next }),
      }),
      h.div
        .class("text-sm text-kumo-subtle")
        .children(
          "Current value: ",
          h.code.class("text-kumo-default").children(value),
        ),
      h.div.class("flex gap-2").children(
        Button(h, {
          onClick: ControlledMessage.ClickedChange(),
          variant: "primary",
          size: "sm",
          children: "Change value",
        }),
        Button(h, {
          onClick: ControlledMessage.ClickedClear(),
          variant: "secondary",
          size: "sm",
          children: "Clear",
        }),
      ),
    ),
});

export const SensitiveInputControlledDemo = <M>(h: Html.H<M>) =>
  (Controlled as any)(h, {});

export const SensitiveInputStatesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex w-80 flex-col gap-4").children(
    SensitiveInput(h, {
      label: "Error State",
      variant: "error",
      defaultValue: "invalid-key",
      error: "This API key is not valid",
    }),
    SensitiveInput(h, {
      label: "Disabled",
      defaultValue: "cannot-edit",
      disabled: true,
    }),
    SensitiveInput(h, {
      label: "Read-only",
      defaultValue: "view-only-secret-key",
      readOnly: true,
    }),
    SensitiveInput(h, {
      label: "With Description",
      defaultValue: "my-secret-value",
      description: "Keep this value secure and don't share it",
    }),
  );
