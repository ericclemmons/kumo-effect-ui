// Fixture-only: a Toasty with a button that adds `toasts`, oldest first.
// Matches ToastDemo in kumo-effect-docs/reference/demos.tsx.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import { Button } from "../components/button/button.ts";
import { kumoToast, Toasty } from "../components/toast/toast.ts";

const ToastOptions = Schema.Struct({
  id: Schema.optional(Schema.String),
  title: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  variant: Schema.optional(
    Schema.Literals(["default", "success", "error", "warning", "info"]),
  ),
  timeout: Schema.optional(Schema.Number),
});

const ToastDemoMessage = UiSchema.TaggedEnum({ ClickedShow: {} });

const ToastButton = Html.component({
  name: "KumoToastDemoButton",
  props: Schema.Struct({
    label: Schema.optional(Schema.String),
    toasts: Schema.Array(ToastOptions),
  }),
  model: Schema.Null,
  message: ToastDemoMessage,
}).make({
  init: () => null,
  update: {
    ClickedShow: ($) => {
      const [first, ...rest] = $.props.toasts;
      if (first === undefined) return $.model;
      return rest.reduce(
        (step, toast) => step.send(ToastProvider, kumoToast.add(toast)),
        $.send(ToastProvider, kumoToast.add(first)),
      );
    },
  },
  view: (h) =>
    Button(h, {
      onClick: ToastDemoMessage.ClickedShow(),
      children: h.props.label ?? "Show toast",
    }),
});

export const ToastDemo = <M>(
  h: Html.H<M>,
  props: {
    readonly label?: string;
    readonly toasts: ReadonlyArray<typeof ToastOptions.Type>;
  },
) => Toasty(h, { children: ToastButton(h, { props }) });
