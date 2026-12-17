import {
  Button,
  type ButtonProps,
  kumoToast,
  type KumoToastOptions,
  Toasty,
} from "@kumo-effect/kumo";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";

const ClickMessage = UiSchema.TaggedEnum({ Clicked: {} });

/** A Toasty around a button that adds one toast per click. */
const addToastDemo = (
  name: string,
  label: string,
  toast: KumoToastOptions,
  buttonProps: Partial<ButtonProps<typeof ClickMessage.Type>> = {},
) => {
  const ToastButton = Html.component({
    name,
    model: Schema.Null,
    message: ClickMessage,
  }).make({
    init: () => null,
    update: {
      Clicked: ($) => $.send(ToastProvider, kumoToast.add(toast)),
    },
    view: (h) =>
      Button(h, {
        ...buttonProps,
        onClick: ClickMessage.Clicked(),
        children: label,
      }),
  });
  return <M>(h: Html.H<M>) => Toasty(h, { children: ToastButton(h, {}) });
};

export const ToastBasicDemo = addToastDemo("ToastTriggerButton", "Show toast", {
  title: "Toast created",
  description: "This is a toast notification.",
});

const FunctionalUpdateMessage = UiSchema.TaggedEnum({
  Clicked: {},
  ElapsedDeploy: {},
});

const WaitDeploy = Command.make("docs/ToastWaitDeploy", { args: {} }, () =>
  Effect.sleep(1200).pipe(Effect.as(FunctionalUpdateMessage.ElapsedDeploy())),
);

const ToastFunctionalUpdateButton = Html.component({
  name: "ToastFunctionalUpdateButton",
  model: Schema.Null,
  message: FunctionalUpdateMessage,
}).make({
  init: () => null,
  update: {
    Clicked: ($) =>
      $.send(
        ToastProvider,
        kumoToast.add({
          id: "functional-update",
          title: "Deploying Worker",
          description: "Uploading your changes.",
          variant: "info",
          // TODO(toast): React also passes data: { deployment: "in progress" };
          // the kit's toast data holds strings only.
        }),
      ).run(WaitDeploy.make({})),
    // React updates from the toast's current data; the kit can't hold it.
    ElapsedDeploy: ($) =>
      $.send(
        ToastProvider,
        kumoToast.update("functional-update", {
          title: "Worker deployed",
          description: "Deployment was in progress.",
          variant: "success",
        }),
      ),
  },
  view: (h) =>
    Button(h, {
      onClick: FunctionalUpdateMessage.Clicked(),
      children: "Deploy Worker",
    }),
});

/** Demonstrates updating a toast from its current state. */
export const ToastFunctionalUpdateDemo = <M>(h: Html.H<M>) =>
  Toasty(h, { children: ToastFunctionalUpdateButton(h, {}) });

export const ToastTitleOnlyDemo = addToastDemo(
  "ToastTitleOnlyButton",
  "Title only",
  { title: "Settings saved" },
);

export const ToastDescriptionOnlyDemo = addToastDemo(
  "ToastDescriptionOnlyButton",
  "Description only",
  { description: "Your changes have been saved successfully." },
);

export const ToastSuccessDemo = addToastDemo(
  "ToastSuccessButton",
  "Deploy Worker",
  {
    title: "Deployed successfully",
    description: "Your Worker is now live.",
    variant: "success",
  },
  { variant: "primary" },
);

const MultipleMessage = UiSchema.TaggedEnum({
  Clicked: {},
  Elapsed: { step: Schema.Literals([2, 3]) },
});

const WaitMultiple = Command.make(
  "docs/ToastWaitMultiple",
  { args: { step: Schema.Literals([2, 3]) } },
  ({ step }) =>
    Effect.sleep(step === 2 ? 500 : 1000).pipe(
      Effect.as(MultipleMessage.Elapsed({ step })),
    ),
);

const ToastMultipleButton = Html.component({
  name: "ToastMultipleButton",
  model: Schema.Null,
  message: MultipleMessage,
}).make({
  init: () => null,
  update: {
    Clicked: ($) =>
      $.send(
        ToastProvider,
        kumoToast.add({
          title: "First toast",
          description: "This is the first notification.",
        }),
      )
        .run(WaitMultiple.make({ step: 2 }))
        .run(WaitMultiple.make({ step: 3 })),
    Elapsed: ($, { step }) =>
      $.send(
        ToastProvider,
        kumoToast.add(
          step === 2
            ? {
                title: "Second toast",
                description: "This is the second notification.",
              }
            : {
                title: "Third toast",
                description: "This is the third notification.",
              },
        ),
      ),
  },
  view: (h) =>
    Button(h, {
      onClick: MultipleMessage.Clicked(),
      children: "Show multiple toasts",
    }),
});

export const ToastMultipleDemo = <M>(h: Html.H<M>) =>
  Toasty(h, { children: ToastMultipleButton(h, {}) });

/** Reuses a stable ID so repeated triggers bump one toast instead of adding copies. */
export const ToastDeduplicatedDemo = addToastDemo(
  "ToastDeduplicatedButton",
  "Show same toast",
  {
    id: "deduplicated-toast",
    title: "Connection lost",
    description: "Click again: this toast bumps instead of stacking a copy.",
  },
);

export const ToastErrorDemo = addToastDemo(
  "ToastErrorButton",
  "Show error toast",
  {
    title: "Deployment failed",
    description: "Unable to connect to the server.",
    variant: "error",
  },
);

export const ToastWarningDemo = addToastDemo(
  "ToastWarningButton",
  "Show warning toast",
  {
    title: "Rate limit warning",
    description: "You're approaching your API quota.",
    variant: "warning",
  },
);

/** Info toast with blue accent border and info icon. */
export const ToastInfoDemo = addToastDemo(
  "ToastInfoButton",
  "Show info toast",
  {
    title: "New version available",
    description: "Kumo v4.2 includes performance improvements.",
    variant: "info",
  },
);

/** The button only: Kumo Effect's toasts don't take custom content. */
export const ToastCustomContentDemo = <M>(h: Html.H<M>) =>
  Toasty(h, {
    // TODO(toast): React adds a toast whose `content` is
    // <div><div className="flex items-center gap-2"><CheckCircleIcon />
    // <Link href="/">my-first-worker</Link> created!</div></div>.
    children: Button(h, { children: "Show custom content" }),
  });

const TOAST_ACTION_EXAMPLES = [
  {
    label: "Default with Actions",
    variant: "default",
    title: "Need help?",
    description: "Get assistance with your deployment.",
    secondary: "Support",
    primary: "Ask AI",
  },
  {
    label: "Error with Actions",
    variant: "error",
    title: "Deployment failed",
    description: "Your Worker could not be deployed.",
    secondary: "View logs",
    primary: "Retry",
  },
  {
    label: "Warning with Actions",
    variant: "warning",
    title: "Rate limit warning",
    description: "You're approaching your API quota.",
    secondary: "View usage",
    primary: "Upgrade plan",
  },
  {
    label: "Info with Actions",
    variant: "info",
    title: "Update available",
    description: "A new version of Wrangler is ready to install.",
    secondary: "Release notes",
    primary: "Update",
  },
] as const;

const ActionsMessage = UiSchema.TaggedEnum({
  Clicked: { index: Schema.Number },
});

const ToastActionsButtons = Html.component({
  name: "ToastActionsButtons",
  model: Schema.Null,
  message: ActionsMessage,
}).make({
  init: () => null,
  update: {
    Clicked: ($, { index }) => {
      const example = TOAST_ACTION_EXAMPLES[index];
      if (example === undefined) return $.model;
      // TODO(toast): React also passes `actions`, a secondary and a primary
      // button that log `${example.secondary|primary} clicked`; the kit's
      // toast data holds strings only.
      return $.send(
        ToastProvider,
        kumoToast.add({
          title: example.title,
          description: example.description,
          variant: example.variant,
        }),
      );
    },
  },
  view: (h) =>
    h.div.class("flex flex-wrap gap-2").children(
      ...TOAST_ACTION_EXAMPLES.map((example, index) =>
        Button(h, {
          onClick: ActionsMessage.Clicked({ index }),
          children: example.label,
        }),
      ),
    ),
});

export const ToastActionsDemo = <M>(h: Html.H<M>) =>
  Toasty(h, { children: ToastActionsButtons(h, {}) });

const PromiseMessage = UiSchema.TaggedEnum({
  Clicked: {},
  Deployed: { id: Schema.String, name: Schema.String },
  FailedDeploy: { id: Schema.String, message: Schema.String },
});

const SimulateDeployment = Command.make(
  "docs/ToastSimulateDeployment",
  { args: { id: Schema.String } },
  ({ id }) =>
    Effect.sleep(2000).pipe(
      Effect.as(
        Math.random() > 0.3
          ? PromiseMessage.Deployed({ id, name: "my-worker" })
          : PromiseMessage.FailedDeploy({ id, message: "Network error" }),
      ),
    ),
);

const ToastPromiseButton = Html.component({
  name: "ToastPromiseButton",
  model: Schema.Struct({ attempt: Schema.Number }),
  message: PromiseMessage,
}).make({
  init: () => ({ attempt: 0 }),
  update: {
    // `toastManager.promise`: a loading toast, then its result in place.
    Clicked: ($) => {
      const attempt = $.model.attempt + 1;
      const id = `toast-promise-${attempt}`;
      return $.evolve({ attempt })
        .send(ToastProvider, {
          _tag: "RequestedAdd",
          toast: {
            id,
            type: "loading",
            title: "Deploying...",
            description: "Please wait while we deploy your Worker.",
          },
        })
        .run(SimulateDeployment.make({ id }));
    },
    Deployed: ($, { id, name }) =>
      $.send(
        ToastProvider,
        kumoToast.update(id, {
          title: "Deployed!",
          description: `Worker "${name}" is now live.`,
          variant: "success",
        }),
      ),
    FailedDeploy: ($, { id, message }) =>
      $.send(
        ToastProvider,
        kumoToast.update(id, {
          title: "Deployment failed",
          description: message,
          variant: "error",
        }),
      ),
  },
  view: (h) =>
    Button(h, {
      onClick: PromiseMessage.Clicked(),
      children: "Deploy with promise",
    }),
});

export const ToastPromiseDemo = <M>(h: Html.H<M>) =>
  Toasty(h, { children: ToastPromiseButton(h, {}) });
