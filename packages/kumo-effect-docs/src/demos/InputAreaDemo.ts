// Port of kumo-docs-astro/src/components/demos/InputAreaDemo.tsx.
import { InputArea } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const InputAreaBasicDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Description",
    placeholder: "Enter a description...",
    description: "Provide details about your project",
  });

export const InputAreaWithLabelDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Bio",
    placeholder: "Tell us about yourself",
    description: "Max 500 characters",
  });

// TODO(input-area): after hydration a textarea with a value loses its text node, which React keeps.
export const InputAreaErrorStringDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Message",
    placeholder: "Enter your message",
    value: "Hi",
    error: "Message must be at least 10 characters",
  });

export const InputAreaErrorObjectDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Feedback",
    value: "Bad",
    error: {
      message: "Feedback must be at least 20 characters",
      match: "tooShort",
    },
    minLength: 20,
  });

export const InputAreaSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    InputArea(h, {
      size: "xs",
      label: "Extra Small",
      placeholder: "Extra small textarea",
    }),
    InputArea(h, {
      size: "sm",
      label: "Small",
      placeholder: "Small textarea",
    }),
    InputArea(h, { label: "Base", placeholder: "Base textarea (default)" }),
    InputArea(h, {
      size: "lg",
      label: "Large",
      placeholder: "Large textarea",
    }),
  );

export const InputAreaDisabledDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Disabled field",
    placeholder: "Cannot edit",
    disabled: true,
  });

export const InputAreaBareDemo = <M>(h: Html.H<M>) =>
  InputArea(h, { placeholder: "Add notes...", "aria-label": "Notes", rows: 3 });

export const InputAreaRowsDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    InputArea(h, { label: "2 rows", placeholder: "Small area", rows: 2 }),
    InputArea(h, {
      label: "4 rows (default)",
      placeholder: "Medium area",
      rows: 4,
    }),
    InputArea(h, { label: "8 rows", placeholder: "Large area", rows: 8 }),
  );

export const InputAreaAutoResizeDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Configuration value",
    defaultValue:
      "Review the configuration changes.\n\nAdd follow-up notes here.\n\n",
    autoResize: true,
    minRows: 2,
    maxRows: 8,
    description: "Resizes vertically with content size, up to 8 rows",
  });

export const InputAreaOptionalFieldDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Additional Notes",
    required: false,
    placeholder: "Any additional information...",
  });

export const InputAreaLabelTooltipDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: "Worker Script",
    labelTooltip: "Enter your Cloudflare Worker script code here",
    placeholder: "export default { async fetch(request) { ... } }",
    rows: 4,
  });

export const InputAreaReactNodeLabelDemo = <M>(h: Html.H<M>) =>
  InputArea(h, {
    label: h.span.children("Notes for ", h.strong.children("review")),
    required: true,
    placeholder: "Add notes for the reviewer...",
    rows: 3,
  });
