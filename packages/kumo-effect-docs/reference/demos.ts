// Fixture-only React components, for flows a single Kumo element can't
// show. kumo-effect's src/fixtures/toast-demo.ts has the same names. React
// and Kumo come in as arguments: this package doesn't depend on React.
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
    readonly items: ReadonlyArray<string | { readonly value: string; readonly label: string }>;
    /** Item groups, drawn with Group and GroupLabel instead of `items`. */
    readonly groups?: ReadonlyArray<{
      readonly value: string;
      readonly items: ReadonlyArray<{ readonly value: string; readonly label: string }>;
    }>;
    readonly placeholder?: string;
    readonly empty?: string;
    readonly root?: Record<string, unknown>;
  }
  const labelOf = (item: any) => (typeof item === "string" ? item : item.label);
  const keyOf = (item: any) => (typeof item === "string" ? item : item.value);
  /** A Combobox in one of Kumo's documented compositions. */
  const ComboboxDemo = ({ trigger, items, groups, placeholder, empty, root = {} }: ComboboxDemoProps) => {
    const C = Kumo.Combobox;
    const item = (it: any) => React.createElement(C.Item, { key: keyOf(it), value: it }, labelOf(it));
    const triggerNode =
      trigger === "input"
        ? React.createElement(C.TriggerInput, { placeholder })
        : trigger === "value"
          ? React.createElement(C.TriggerValue, { placeholder })
          : React.createElement(C.TriggerMultipleWithInput, {
              placeholder,
              renderItem: (it: any) => React.createElement(C.Chip, { key: keyOf(it) }, labelOf(it)),
            });
    return React.createElement(
      C,
      { items: groups ?? items, ...root },
      triggerNode,
      React.createElement(
        C.Content,
        null,
        trigger === "value" ? React.createElement(C.Input, { placeholder: "Search" }) : null,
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
  return { ComboboxDemo, ToastDemo };
};
