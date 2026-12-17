// Fixture-only React components, for flows a single Kumo element can't
// show. kumo-effect's src/fixtures/toast-demo.ts has the same names. React
// and Kumo come in as arguments: this package doesn't depend on React.
import { makeArtifactsPreviewDemos } from "./artifacts-preview-demos.ts";
type ReactLike = {
  createElement: (type: any, props?: any, ...children: any[]) => unknown;
};

export const makeDemos = (React: ReactLike, Kumo: Record<string, any>) => {
  interface ToastDemoProps {
    readonly label?: string;
    readonly toasts: ReadonlyArray<Record<string, unknown>>;
  }
  const ToastButton = ({ label = "Show toast", toasts }: ToastDemoProps) => {
    const manager = Kumo.useKumoToastManager();
    return React.createElement(
      Kumo.Button,
      { onClick: () => toasts.forEach((toast) => manager.add(toast)) },
      label,
    );
  };
  /** A Toasty with a button that adds `toasts`, oldest first. */
  const ToastDemo = (props: ToastDemoProps) =>
    React.createElement(
      Kumo.Toasty,
      null,
      React.createElement(ToastButton, props),
    );
  interface ComboboxDemoProps {
    /** `input`: TriggerInput; `value`: TriggerValue with a search Input in the popup; `multiple`: chips. */
    readonly trigger: "input" | "value" | "multiple";
    readonly items: ReadonlyArray<
      string | { readonly value: string; readonly label: string }
    >;
    /** Item groups, drawn with Group and GroupLabel instead of `items`. */
    readonly groups?: ReadonlyArray<{
      readonly value: string;
      readonly items: ReadonlyArray<{
        readonly value: string;
        readonly label: string;
      }>;
    }>;
    readonly placeholder?: string;
    readonly empty?: string;
    readonly root?: Record<string, unknown>;
  }
  const labelOf = (item: any) => (typeof item === "string" ? item : item.label);
  const keyOf = (item: any) => (typeof item === "string" ? item : item.value);
  /** A Combobox in one of Kumo's documented compositions. */
  const ComboboxDemo = ({
    trigger,
    items,
    groups,
    placeholder,
    empty,
    root = {},
  }: ComboboxDemoProps) => {
    const C = Kumo.Combobox;
    const item = (it: any) =>
      React.createElement(C.Item, { key: keyOf(it), value: it }, labelOf(it));
    const triggerNode =
      trigger === "input"
        ? React.createElement(C.TriggerInput, { placeholder })
        : trigger === "value"
          ? React.createElement(C.TriggerValue, { placeholder })
          : React.createElement(C.TriggerMultipleWithInput, {
              placeholder,
              renderItem: (it: any) =>
                React.createElement(C.Chip, { key: keyOf(it) }, labelOf(it)),
            });
    return React.createElement(
      C,
      { items: groups ?? items, ...root },
      triggerNode,
      React.createElement(
        C.Content,
        null,
        trigger === "value"
          ? React.createElement(C.Input, { placeholder: "Search" })
          : null,
        React.createElement(C.Empty, null, empty),
        React.createElement(
          C.List,
          null,
          groups
            ? (group: any) =>
                React.createElement(
                  C.Group,
                  { key: group.value, items: group.items },
                  React.createElement(C.GroupLabel, null, group.value),
                  React.createElement(C.Collection, null, item),
                )
            : item,
        ),
      ),
    );
  };
  interface AutocompleteDemoProps {
    readonly items: ReadonlyArray<
      string | { readonly value: string; readonly label: string }
    >;
    /** Item groups, drawn with Group, GroupLabel and Collection instead of `items`. */
    readonly groups?: ComboboxDemoProps["groups"];
    readonly placeholder?: string;
    /** Draws Autocomplete.Empty with this text. */
    readonly empty?: string;
    readonly size?: string;
    readonly root?: Record<string, unknown>;
  }
  /** An Autocomplete as Kumo's docs compose it. */
  const AutocompleteDemo = ({
    items,
    groups,
    placeholder,
    empty,
    size,
    root = {},
  }: AutocompleteDemoProps) => {
    const A = Kumo.Autocomplete;
    const item = (it: any) =>
      React.createElement(A.Item, { key: keyOf(it), value: it }, labelOf(it));
    return React.createElement(
      A,
      { items: groups ?? items, ...root },
      React.createElement(A.InputGroup, { placeholder, size }),
      React.createElement(
        A.Content,
        null,
        empty === undefined ? null : React.createElement(A.Empty, null, empty),
        React.createElement(
          A.List,
          null,
          groups
            ? (group: any) =>
                React.createElement(
                  A.Group,
                  { key: group.value, items: group.items },
                  React.createElement(A.GroupLabel, null, group.value),
                  React.createElement(A.Collection, null, item),
                )
            : item,
        ),
      ),
    );
  };
  /** kumo-docs-astro's ToolbarSelectDemo: Select's trigger is a Toolbar.Button. */
  const ToolbarSelectDemo = ({ open }: { readonly open?: boolean }) =>
    React.createElement(
      Kumo.Toolbar,
      null,
      React.createElement(Kumo.Toolbar.Button, null, "Filter"),
      React.createElement(Kumo.Select, {
        "aria-label": "Sort records",
        defaultValue: "name",
        defaultOpen: open,
        items: { name: "Name", created: "Created date", status: "Status" },
        render: React.createElement(Kumo.Toolbar.Button),
      }),
    );
  /** kumo-docs-astro's ToolbarComboboxDemo: Combobox's input is a Toolbar.Input. */
  const ToolbarComboboxDemo = ({ open }: { readonly open?: boolean }) => {
    const C = Kumo.Combobox;
    return React.createElement(
      Kumo.Toolbar,
      { className: "w-full max-w-md" },
      React.createElement(Kumo.Toolbar.Button, null, "Status"),
      React.createElement(
        C,
        {
          items: ["All records", "Active", "Paused", "Failed"],
          defaultOpen: open,
        },
        React.createElement(C.TriggerInput, {
          "aria-label": "Filter status",
          className: "flex-1",
          placeholder: "Filter status…",
          render: React.createElement(Kumo.Toolbar.Input),
        }),
        React.createElement(
          C.Content,
          null,
          React.createElement(C.List, null, (item: string) =>
            React.createElement(C.Item, { key: item, value: item }, item),
          ),
          React.createElement(C.Empty, null, "No matching statuses."),
        ),
      ),
    );
  };
  /** kumo-docs-astro's ComboboxCustomTriggerDemo: a ghost Button trigger with Combobox.Value. */
  const ComboboxCustomTriggerDemo = ({
    open,
    caret,
  }: {
    readonly open?: boolean;
    /** The trigger's caret icon component (CaretUpDownIcon). */
    readonly caret?: any;
  }) => {
    const C = Kumo.Combobox;
    const languages = [
      { value: "en", label: "English", emoji: "🇬🇧" },
      { value: "fr", label: "French", emoji: "🇫🇷" },
      { value: "de", label: "German", emoji: "🇩🇪" },
    ];
    const [first] = languages;
    return React.createElement(
      C,
      { defaultValue: first, items: languages, defaultOpen: open },
      React.createElement(
        C.Trigger,
        {
          render: React.createElement(Kumo.Button, {
            variant: "ghost",
            size: "sm",
          }),
        },
        React.createElement(
          C.Value,
          null,
          React.createElement(
            "span",
            { className: "truncate" },
            `${first.emoji} ${first.label}`,
          ),
        ),
        caret &&
          React.createElement(caret, {
            size: 14,
            className: "shrink-0 text-kumo-subtle",
          }),
      ),
      React.createElement(
        C.Content,
        null,
        React.createElement(C.Input, { placeholder: "Search languages" }),
        React.createElement(C.Empty),
        React.createElement(C.List, null, (item: any) =>
          React.createElement(
            C.Item,
            { key: item.value, value: item, disabled: item.value === "de" },
            `${item.emoji} ${item.label}`,
          ),
        ),
      ),
    );
  };
  return {
    ...makeArtifactsPreviewDemos(React),
    AutocompleteDemo,
    ComboboxCustomTriggerDemo,
    ComboboxDemo,
    ToastDemo,
    ToolbarComboboxDemo,
    ToolbarSelectDemo,
  };
};
