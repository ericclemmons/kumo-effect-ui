// Port of kumo-docs-astro/src/components/demos/InputDemo.tsx.
import { Input } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

// TODO(field): Field ids come from the label text, so same-label fields in one instance share ids.
export const InputBasicDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "Email",
    placeholder: "you@example.com",
    description: "We'll never share your email",
  });

export const InputWithLabelDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "Username",
    placeholder: "Choose a username",
    description: "3-20 characters, alphanumeric only",
  });

export const InputErrorStringDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "Email",
    placeholder: "you@example.com",
    value: "invalid-email",
    error: "Please enter a valid email address",
  });

export const InputErrorObjectDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "Password",
    type: "password",
    value: "short",
    error: {
      message: "Password must be at least 8 characters",
      match: "tooShort",
    },
    minLength: 8,
  });

export const InputSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    Input(h, {
      size: "xs",
      label: "Extra Small",
      placeholder: "Extra small input",
    }),
    Input(h, { size: "sm", label: "Small", placeholder: "Small input" }),
    Input(h, { label: "Base", placeholder: "Base input (default)" }),
    Input(h, { size: "lg", label: "Large", placeholder: "Large input" }),
  );

export const InputDisabledDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "Disabled field",
    placeholder: "Cannot edit",
    disabled: true,
  });

export const InputBareDemo = <M>(h: Html.H<M>) =>
  Input(h, { placeholder: "Search...", "aria-label": "Search products" });

/** Input without a visible label, showing error and description via `aria-label`. */
export const InputErrorWithoutLabelDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    Input(h, {
      "aria-label": "Hostname",
      placeholder: "example.com",
      value: "not a host",
      error: "Please enter a valid hostname",
    }),
    Input(h, {
      "aria-label": "Path",
      placeholder: "/api/v1/users",
      value: "missing-slash",
      error: { message: "Path must start with /", match: true },
    }),
  );

/** Side-by-side comparison: Keeper shows its icon on the default input but not the ignored one. */
export const InputPasswordManagerIgnoreDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    Input(h, {
      label: "API Key (default)",
      type: "password",
      placeholder: "sk_live_...",
    }),
    Input(h, {
      label: "API Key (passwordManagerIgnore)",
      type: "password",
      placeholder: "sk_live_...",
      passwordManagerIgnore: true,
    }),
  );

export const InputTypesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    Input(h, {
      type: "email",
      label: "Email",
      placeholder: "you@example.com",
    }),
    Input(h, {
      type: "password",
      label: "Password",
      placeholder: "••••••••",
    }),
    Input(h, { type: "number", label: "Age", placeholder: "18" }),
    Input(h, {
      type: "tel",
      label: "Phone",
      placeholder: "+1 (555) 000-0000",
    }),
  );

export const InputOptionalFieldDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "Phone Number",
    required: false,
    placeholder: "+1 (555) 000-0000",
  });

export const InputLabelTooltipDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "API Key",
    labelTooltip: "Find this in your dashboard under Settings > API Keys",
    placeholder: "sk_live_...",
  });

export const InputReactNodeLabelDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: h.span.children("Email for ", h.strong.children("billing")),
    required: true,
    placeholder: "billing@company.com",
    type: "email",
  });

const ValueModel = Schema.Struct({ value: Schema.String });
const ValueMessage = UiSchema.TaggedEnum({ Changed: { value: Schema.String } });

const ControlledOnChange = Html.component({
  name: "InputControlledOnChangeDemo",
  model: ValueModel,
  message: ValueMessage,
}).make({
  init: () => ({ value: "" }),
  update: ($, message) =>
    ValueMessage.match(message, {
      Changed: ({ value }) => $.evolve({ value }),
    }),
  view: (h, { value }) =>
    Input(h, {
      label: "With onChange",
      placeholder: "Type something...",
      description: value ? `Value: ${value}` : "Uses e.target.value",
      value,
      onChange: ({ value }) => ValueMessage.Changed({ value }),
    }),
});

/** Controlled input using `onChange` (native React event). */
export const InputControlledOnChangeDemo = <M>(h: Html.H<M>) =>
  (ControlledOnChange as any)(h, {});

const ControlledOnValueChange = Html.component({
  name: "InputControlledOnValueChangeDemo",
  model: ValueModel,
  message: ValueMessage,
}).make({
  init: () => ({ value: "" }),
  update: ($, message) =>
    ValueMessage.match(message, {
      Changed: ({ value }) => $.evolve({ value }),
    }),
  view: (h, { value }) =>
    Input(h, {
      label: "With onValueChange",
      placeholder: "Type something...",
      description: value ? `Value: ${value}` : "Receives the value directly",
      value,
      onValueChange: (v) => ValueMessage.Changed({ value: v }),
    }),
});

/** Controlled input using `onValueChange` (Base UI convenience — gives you the string directly). */
export const InputControlledOnValueChangeDemo = <M>(h: Html.H<M>) =>
  (ControlledOnValueChange as any)(h, {});
