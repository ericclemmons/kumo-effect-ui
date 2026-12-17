// Port of kumo-docs-astro/src/components/demos/FieldDemo.tsx.
import { Field, Switch } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

/** Wraps a switch with a visible label and helper text. */
export const FieldSwitchDemo = <M>(h: Html.H<M>) => {
  const id = h.id("field-switch", "email-notifications");
  return Field(h, {
    label: "Email notifications",
    description: "Get an email when someone joins your team.",
    controlFirst: true,
    // An uncontrolled Switch draws inside a state instance, where Field can't
    // find it, so the label is pointed at it through an explicit id.
    controlId: id,
    // TODO(switch): Base UI also sets the Field's aria-describedby on the hidden checkbox.
    children: (aria) => Switch(h, { id, name: "emailNotifications", ...aria }),
  });
};
