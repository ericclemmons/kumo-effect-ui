import { Meter } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

export const MeterBasicDemo = <M>(h: Html.H<M>) =>
  Meter(h, { label: "Storage used", value: 65 });

export const MeterCustomValueDemo = <M>(h: Html.H<M>) =>
  Meter(h, { label: "API requests", value: 75, customValue: "750 / 1,000" });

export const MeterHiddenValueDemo = <M>(h: Html.H<M>) =>
  Meter(h, { label: "Progress", value: 40, showValue: false });

export const MeterFullDemo = <M>(h: Html.H<M>) =>
  Meter(h, { label: "Quota reached", value: 100 });

export const MeterLowDemo = <M>(h: Html.H<M>) =>
  Meter(h, { label: "Memory usage", value: 15 });

export const MeterCustomStyleDemo = <M>(h: Html.H<M>) =>
  Meter(h, {
    label: "Upload progress",
    value: 80,
    indicatorClassName: "from-kumo-success via-kumo-success to-kumo-success",
  });
