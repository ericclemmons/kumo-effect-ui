// Port of kumo-docs-astro/src/components/demos/LabelDemo.tsx.
import { Checkbox, Input, Label, Select } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

// KumoLocaleProvider isn't ported, so the translated labels pass the
// translations through `optionalLabel` and `tooltipAriaLabel` instead.
// TODO(label): every tooltip trigger in one instance gets the same id, h.id("tooltip-trigger").
export const LabelBasicDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    Label(h, { children: "Default Label" }),
    Label(h, { showOptional: true, children: "Optional Label" }),
    Label(h, {
      tooltip: "More information about this field",
      children: "Label with Tooltip",
    }),
    Label(h, {
      showOptional: true,
      optionalLabel: "(opcional)",
      children: "Rótulo traduzido",
    }),
    Label(h, {
      tooltip: "Mais informações sobre este campo",
      tooltipAriaLabel: "Mais informações",
      children: "Rótulo com dica",
    }),
  );

export const LabelOptionalFieldDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "Phone Number",
    required: false,
    placeholder: "+1 555-0000",
  });

export const LabelWithTooltipDemo = <M>(h: Html.H<M>) =>
  Input(h, {
    label: "API Key",
    labelTooltip: "Find this in your dashboard settings under API > Keys",
    placeholder: "sk_live_...",
  });

export const LabelReactNodeDemo = <M>(h: Html.H<M>) =>
  Checkbox(h, {
    key: "label-react-node",
    label: h.span.children(
      "I agree to the ",
      h.strong.children("Terms of Service"),
    ),
  });

export const LabelFormMixedDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex max-w-md flex-col gap-4").children(
    Input(h, { label: "Full Name", placeholder: "John Doe" }),
    Input(h, {
      label: "Email",
      labelTooltip: "We'll send your receipt here",
      placeholder: "john@example.com",
      type: "email",
    }),
    Input(h, { label: "Company", required: false, placeholder: "Acme Inc." }),
    // TODO(select): the value span has a data-select-value attribute that Kumo's doesn't.
    Select(h, {
      key: "label-form-country",
      label: "Country",
      placeholder: "Select a country",
      children: (select) => [
        Select.Option(h, select, { value: "us", children: "United States" }),
        Select.Option(h, select, { value: "uk", children: "United Kingdom" }),
        Select.Option(h, select, { value: "ca", children: "Canada" }),
      ],
    }),
  );

export const LabelStandaloneDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col gap-3")
    .children(
      Label(h, { children: "Default" }),
      Label(h, { showOptional: true, children: "Optional" }),
      Label(h, { tooltip: "Important field", children: "With Tooltip" }),
    );
