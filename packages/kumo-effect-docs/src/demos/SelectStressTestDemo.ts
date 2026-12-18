// Port of kumo-docs-astro/src/components/demos/SelectStressTestDemo.tsx: the
// demos that need `renderValue` (the others are scored from static fixtures).
// TODO(select): values are strings, so object-valued demos select an id and
// look the object up, and the status line shows the initial (empty) state.
import { Select, textRuns } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

interface User {
  id: string;
  name: string;
  email: string;
}

const users: User[] = [
  { id: "1", name: "Alice Johnson", email: "alice@example.com" },
  { id: "2", name: "Bob Smith", email: "bob@example.com" },
  { id: "3", name: "Charlie Brown", email: "charlie@example.com" },
];

// With `key`, each label part, the space and the text are separate text
// nodes, as React's `{" "}{text}`.
const status = <M>(
  h: Html.H<M>,
  label: string | ReadonlyArray<string>,
  text: string,
  key?: string,
) =>
  h.div
    .class("rounded bg-kumo-tint p-3 text-sm")
    .children(
      h.strong.children(
        key === undefined
          ? label
          : textRuns(h, `${key}-label`, ...[label].flat()),
      ),
      key === undefined ? [" ", text] : textRuns(h, key, " ", text),
    );

/** Tests: `value={objectOrNull}` with strictNullChecks. */
export const SelectStrictNullChecksDemo = <M>(h: Html.H<M>) =>
  h.div.class("space-y-4").children(
    Select(h, {
      key: "select-strict-null-checks",
      label: "Select User (Object | Null)",
      placeholder: "Choose a user...",
      defaultValue: null,
      renderValue: (id: string) => {
        const user = users.find((u) => u.id === id);
        return h.span.children(`${user?.name} (${user?.email})`);
      },
      children: (select) =>
        users.map((user) =>
          Select.Option(h, select, { value: user.id, children: user.name }),
        ),
    }),
    status(h, "Selected:", "None"),
  );

interface Country {
  code: string;
  name: string;
  flag: string;
}

const countries: Country[] = [
  { code: "us", name: "United States", flag: "🇺🇸" },
  { code: "uk", name: "United Kingdom", flag: "🇬🇧" },
  { code: "de", name: "Germany", flag: "🇩🇪" },
  { code: "fr", name: "France", flag: "🇫🇷" },
  { code: "jp", name: "Japan", flag: "🇯🇵" },
];

/** Tests: renderValue is not called with null; the placeholder shows instead. */
export const SelectRenderValuePlaceholderDemo = <M>(h: Html.H<M>) =>
  h.div.class("space-y-4").children(
    Select(h, {
      key: "select-render-value-placeholder",
      label: "Select Country",
      placeholder: "Pick a country...",
      defaultValue: null,
      renderValue: (code: string) => {
        const c = countries.find((country) => country.code === code);
        return h.span.children(`${c?.flag} ${c?.name}`);
      },
      children: (select) =>
        countries.map((c) =>
          Select.Option(h, select, {
            value: c.code,
            children: `${c.flag} ${c.name}`,
          }),
        ),
    }),
    status(
      h,
      "Status:",
      "No selection (placeholder should be visible above)",
      "select-stress-placeholder-status",
    ),
  );

interface Priority {
  level: number;
  name: string;
  color: string;
}

const priorities: Priority[] = [
  { level: 1, name: "Critical", color: "text-kumo-danger" },
  { level: 2, name: "High", color: "text-kumo-warning" },
  { level: 3, name: "Medium", color: "text-kumo-default" },
  { level: 4, name: "Low", color: "text-kumo-subtle" },
];

/** Tests: items prop with an array of `{ label, value }` objects. */
export const SelectItemsArrayDemo = <M>(h: Html.H<M>) =>
  h.div.class("space-y-4").children(
    Select(h, {
      key: "select-items-array",
      label: "Priority (items array)",
      placeholder: "Select priority...",
      defaultValue: null,
      // TODO(select): item labels are strings, so React's colored label span can't be drawn in the list.
      items: priorities.map((p) => ({
        label: `[${p.level}] ${p.name}`,
        value: String(p.level),
      })),
      renderValue: (level: string) => {
        const p = priorities.find((x) => String(x.level) === level);
        return h.span
          .class(p?.color ?? "")
          .children(`[${p?.level}] ${p?.name}`);
      },
    }),
    status(h, "Selected:", "None"),
  );

/** Tests: multiple selection with object values. */
export const SelectMultipleDemo = <M>(h: Html.H<M>) =>
  h.div.class("space-y-4").children(
    Select(h, {
      key: "select-stress-multiple",
      label: "Select Users (Multiple)",
      placeholder: "Choose users...",
      multiple: true,
      defaultValue: [],
      renderValue: (ids: ReadonlyArray<string>) =>
        h.span.children(
          ids.map((id) => users.find((u) => u.id === id)?.name).join(", ") ||
            "None selected",
        ),
      children: (select) =>
        users.map((user) =>
          Select.Option(h, select, { value: user.id, children: user.name }),
        ),
    }),
    status(
      h,
      ["Selected (", "0", "):"],
      "None",
      "select-stress-multiple-status",
    ),
  );
