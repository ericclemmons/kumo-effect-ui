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
  return { ToastDemo };
};
