// Port of kumo-docs-astro/src/components/demos/TagInputDemo.tsx.
import { Button, TagInput } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const RecipientsMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.Array(Schema.String) },
});

const Recipients = Html.component({
  name: "TagInputDemo",
  model: Schema.Struct({ recipients: Schema.Array(Schema.String) }),
  message: RecipientsMessage,
}).make({
  init: () => ({ recipients: ["ava@cloudflare.com"] }),
  update: ($, message) =>
    RecipientsMessage.match(message, {
      Changed: ({ value }) => $.evolve({ recipients: value }),
    }),
  view: (h, { recipients }) =>
    TagInput(h, {
      label: "Recipients",
      description: "Paste comma- or newline-separated email addresses.",
      placeholder: "name@example.com",
      autoComplete: "off",
      value: recipients,
      onValueChange: (value) => RecipientsMessage.Changed({ value }),
      validateValue: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    }),
});

export const TagInputDemo = <M>(h: Html.H<M>) => (Recipients as any)(h, {});

export const TagInputUnrestrictedDemo = <M>(h: Html.H<M>) =>
  TagInput(h, {
    defaultValue: ["frontend", "priority"],
    label: "Labels",
    description: "Accepts any non-empty value.",
    placeholder: "Add a label",
  });

export const TagInputLimitedDemo = <M>(h: Html.H<M>) =>
  TagInput(h, {
    defaultValue: ["alpha"],
    label: "Access groups",
    maxValues: 3,
    description: "A maximum of three groups.",
    placeholder: "Type a group name",
  });

const FormMessage = UiSchema.TaggedEnum({
  Submitted: { topics: Schema.Array(Schema.String) },
});

const Form = Html.component({
  name: "TagInputFormDemo",
  model: Schema.Struct({
    submitted: Schema.NullOr(Schema.Array(Schema.String)),
  }),
  message: FormMessage,
}).make({
  init: () => ({ submitted: null }),
  update: ($, message) =>
    FormMessage.match(message, {
      Submitted: ({ topics }) => $.evolve({ submitted: topics }),
    }),
  view: (h, { submitted }) =>
    h.form
      .class("flex w-full max-w-md flex-col gap-3")
      .on("submit", ({ entries }) =>
        FormMessage.Submitted({
          topics: entries
            .filter(([name]) => name === "topics")
            .map(([, value]) => value),
        }),
      )
      .children(
        TagInput(h, {
          name: "topics",
          required: true,
          label: "Topics",
          description: "Add at least one topic, then submit.",
          placeholder: "Add a topic",
        }),
        h.div.class("flex items-center gap-3").children(
          Button(h, {
            type: "submit",
            variant: "primary",
            children: "Submit",
          }),
          submitted
            ? h.code
                .class("text-sm text-kumo-subtle")
                .children(`topics: ${JSON.stringify(submitted)}`)
            : null,
        ),
      ),
});

/** Each tag is submitted as its own form value, and `required` follows the tags. */
export const TagInputFormDemo = <M>(h: Html.H<M>) => (Form as any)(h, {});

export const TagInputReadOnlyDemo = <M>(h: Html.H<M>) =>
  TagInput(h, {
    readOnly: true,
    defaultValue: ["billing", "dns", "workers"],
    label: "Assigned teams",
    description: "Managed by your organization's administrator.",
  });

export const TagInputLocalizationDemo = <M>(h: Html.H<M>) =>
  TagInput(h, {
    defaultValue: ["uno"],
    label: "Etiquetas",
    labels: {
      input: "Agregar etiqueta",
      removeValue: (value) => `Eliminar ${value}`,
      invalidValue: (value) => `${value} no es valido.`,
      maxValuesReached: (maxValues) => `Maximo de ${maxValues} etiquetas.`,
    },
    maxValues: 3,
    placeholder: "Agregar una etiqueta",
  });
