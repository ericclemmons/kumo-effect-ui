// Port of kumo-docs-astro/src/components/demos/SliderDemo.tsx.
import { Slider } from "@kumo-effect/kumo";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

export const SliderBasicDemo = <M>(h: Html.H<M>) =>
  Slider(h, { label: "Volume", defaultValue: 40, className: "w-72" });

// TODO(slider): the instance key defaults to the label, so the page's two range sliders need distinct keys.
export const SliderRangeDemo = <M>(h: Html.H<M>, key?: string) =>
  Slider(h, {
    key,
    label: "Price range",
    defaultValue: [25, 75],
    getAriaLabel: (index) => (index === 0 ? "Minimum price" : "Maximum price"),
    className: "w-72",
  });

export const SliderStepDemo = <M>(h: Html.H<M>) =>
  Slider(h, {
    label: "Match count",
    defaultValue: 2,
    max: 5,
    className: "w-72",
  });

export const SliderFormatDemo = <M>(h: Html.H<M>) =>
  Slider(h, {
    label: "Sampling rate",
    defaultValue: 0.25,
    min: 0,
    max: 1,
    step: 0.05,
    format: { style: "percent" },
    className: "w-72",
  });

export const SliderSizesDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex w-72 flex-col gap-6")
    .children(
      Slider(h, { key: "small", label: "Small", size: "sm", defaultValue: 30 }),
      Slider(h, { key: "base", label: "Base", defaultValue: 30 }),
    );

const ControlledMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.Number },
});

const SliderControlled = Html.component({
  name: "SliderControlledDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({ value: Schema.Number }),
  message: ControlledMessage,
}).make({
  init: () => ({ value: 50 }),
  update: ($, message) =>
    ControlledMessage.match(message, {
      Changed: ({ value }) => $.evolve({ value }),
    }),
  view: (h, model) =>
    h.div.class("flex w-72 flex-col gap-3").children(
      Slider(h, {
        label: "Brightness",
        value: model.value,
        onValueChange: (next) =>
          ControlledMessage.Changed({ value: next as number }),
      }),
      h.p
        .class("text-sm text-kumo-subtle")
        .children(`Brightness: ${model.value}%`),
    ),
});

export const SliderControlledDemo = <M>(h: Html.H<M>) =>
  (SliderControlled as any)(h, {});

export const SliderDisabledDemo = <M>(h: Html.H<M>) =>
  Slider(h, {
    label: "Locked",
    defaultValue: 70,
    disabled: true,
    className: "w-72",
  });
