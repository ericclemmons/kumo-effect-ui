// Port of kumo-docs-astro/src/components/demos/LabelDemo.tsx.
import { Checkbox, Input, Label } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

// KumoLocaleProvider isn't ported, so the translated labels pass the
// translations through `optionalLabel` and `tooltipAriaLabel` instead.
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

// TODO: LabelFormMixedDemo needs Select (not ported yet)

export const LabelStandaloneDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col gap-3")
    .children(
      Label(h, { children: "Default" }),
      Label(h, { showOptional: true, children: "Optional" }),
      Label(h, { tooltip: "Important field", children: "With Tooltip" }),
    );
