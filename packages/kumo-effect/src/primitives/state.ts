// Controlled-or-uncontrolled state, the way Base UI's `useControlled` does it.
//
// A controlled widget (`checked`, `value`, `open` given) is a plain view
// function: its handlers return the caller's message and need no instance.
// An uncontrolled one (`defaultChecked`, `defaultValue`, …) keeps its value
// in a small headless `KumoState` instance, so it needs a `key` when its
// parent draws more than one.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

const StateMessage = UiSchema.TaggedEnum({ Set: { value: Schema.Unknown } });
const StateEvents = UiSchema.TaggedEnum({ Changed: { value: Schema.Unknown } });

const KumoState = Html.component({
  name: "KumoState",
  props: Schema.Struct({ initial: Schema.Unknown }),
  model: Schema.Struct({ value: Schema.Unknown }),
  message: StateMessage,
  events: StateEvents,
}).make({
  init: ($) => ({ value: $.props.initial }),
  update: ($, { value }) =>
    $.evolve({ value }).emit(StateEvents.Changed({ value })),
  parts: (p, model) => ({
    value: model.value,
    on: p.part(
      (
        b,
        event: string,
        next: (payload: any, current: unknown) => unknown,
        options?: View.EventOptions,
      ) =>
        (b as any).on(
          event,
          (payload: unknown) => {
            const value = next(payload, model.value);
            return value === NoChange ? undefined : StateMessage.Set({ value });
          },
          options,
        ),
    ),
  }),
});

/** Returned by a `next` function to leave the value as it is. */
export const NoChange: unique symbol = Symbol.for(
  "kumo-effect/NoChange",
) as never;

/**
 * Attaches a handler that computes the next value from the event payload and
 * the current value. Return `NoChange` to ignore the event.
 */
export type On = <B>(
  builder: B,
  event: string,
  next: (payload: any, current: any) => unknown,
  options?: View.EventOptions,
) => B;

export interface ControllableOptions<M, T> {
  readonly key?: string | undefined;
  /** The controlled value. `undefined` means uncontrolled. */
  readonly value: T | undefined;
  readonly defaultValue: T;
  /** The caller's message for a new value. */
  readonly onChange?: ((value: T) => M | undefined) | undefined;
  readonly render: (value: T, on: On) => any;
}

/** Renders `render` with the current value, owning it when uncontrolled. */
export const controllable = <M, T>(
  h: Html.H<M>,
  options: ControllableOptions<M, T>,
): any => {
  const { value, onChange, render } = options;
  if (value !== undefined) {
    const on: On = (builder, event, next, eventOptions) =>
      onChange
        ? (builder as any).on(
            event,
            (payload: unknown) => {
              const nextValue = next(payload, value);
              return nextValue === NoChange
                ? undefined
                : onChange(nextValue as T);
            },
            eventOptions,
          )
        : builder;
    return render(value, on);
  }
  return (KumoState as any)(h, {
    ...(options.key !== undefined ? { key: options.key } : {}),
    props: { initial: options.defaultValue },
    onEmit: { Changed: ({ value: next }: { value: T }) => onChange?.(next) },
    view: (state: { value: T; on: On }) => render(state.value, state.on),
  });
};
