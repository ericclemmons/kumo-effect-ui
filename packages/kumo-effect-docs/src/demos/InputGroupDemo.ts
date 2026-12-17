// Port of kumo-docs-astro/src/components/demos/InputGroupDemo.tsx.
import { Icon, InputGroup, Loader } from "@kumo-effect/kumo";
import { CheckCircleIcon } from "@kumo-effect/kumo/icons/CheckCircle";
import { EyeIcon } from "@kumo-effect/kumo/icons/Eye";
import { EyeSlashIcon } from "@kumo-effect/kumo/icons/EyeSlash";
import { LinkIcon } from "@kumo-effect/kumo/icons/Link";
import { MagnifyingGlassIcon } from "@kumo-effect/kumo/icons/MagnifyingGlass";
import { QuestionIcon } from "@kumo-effect/kumo/icons/Question";
import { XCircleIcon } from "@kumo-effect/kumo/icons/XCircle";
import { XIcon } from "@kumo-effect/kumo/icons/X";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const SubdomainMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  Settled: { attempt: Schema.Number },
});

// React's `setTimeout(() => setStatus("success"), 1500)`; a newer edit makes the older timer stale.
const Settle = Command.make(
  "InputGroupDemo.settle",
  { args: { attempt: Schema.Number } },
  ({ attempt }) =>
    Effect.sleep("1500 millis").pipe(
      Effect.as(SubdomainMessage.Settled({ attempt })),
    ),
);

const Subdomain = Html.component({
  name: "InputGroupDemo",
  model: Schema.Struct({
    status: Schema.Literals(["idle", "loading", "success"]),
    value: Schema.String,
    attempt: Schema.Number,
  }),
  message: SubdomainMessage,
}).make({
  init: () => ({ status: "success" as const, value: "kumo", attempt: 0 }),
  update: ($, message) =>
    SubdomainMessage.match(message, {
      Changed: ({ value }) => {
        const attempt = $.model.attempt + 1;
        if (value.length === 0)
          return $.evolve({ value, attempt, status: "idle" });
        return $.evolve({ value, attempt, status: "loading" }).run(
          Settle.make({ attempt }),
        );
      },
      Settled: ({ attempt }) =>
        attempt === $.model.attempt
          ? $.evolve({ status: "success" })
          : $.set($.model),
    }),
  view: (h, { status, value }) =>
    h.div.class("w-full max-w-2xs").children(
      InputGroup(h, {
        children: [
          InputGroup.Input(h, {
            maxLength: 20,
            onChange: ({ value }) => SubdomainMessage.Changed({ value }),
            value,
          }),
          InputGroup.Suffix(h, { children: ".workers.dev" }),
          status !== "idle"
            ? InputGroup.Addon(h, {
                align: "end",
                children:
                  status === "loading"
                    ? Loader(h)
                    : Icon(h, CheckCircleIcon, {
                        weight: "duotone",
                        className: "text-kumo-success",
                      }),
              })
            : null,
        ],
      }),
    ),
});

export const InputGroupDemo = <M>(h: Html.H<M>) => (Subdomain as any)(h, {});

export const InputGroupIconsDemo = <M>(h: Html.H<M>) =>
  InputGroup(h, {
    className: "w-full max-w-3xs",
    children: [
      InputGroup.Addon(h, { children: Icon(h, LinkIcon) }),
      InputGroup.Input(h, {
        placeholder: "Paste a link...",
        "aria-label": "Link",
      }),
    ],
  });

export const InputGroupTextDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-4").children(
    InputGroup(h, {
      className: "w-full max-w-3xs",
      children: [
        InputGroup.Addon(h, { children: "@" }),
        InputGroup.Input(h, {
          placeholder: "username",
          "aria-label": "Username",
        }),
      ],
    }),
    InputGroup(h, {
      className: "w-full max-w-3xs",
      children: [
        InputGroup.Input(h, { placeholder: "email", "aria-label": "Email" }),
        InputGroup.Addon(h, { align: "end", children: "@example.com" }),
      ],
    }),
    InputGroup(h, {
      className: "w-full max-w-3xs",
      children: [
        InputGroup.Addon(h, { children: "/api/" }),
        InputGroup.Input(h, {
          placeholder: "endpoint",
          "aria-label": "API path",
        }),
        InputGroup.Addon(h, { align: "end", children: ".json" }),
      ],
    }),
  );

const ButtonsMessage = UiSchema.TaggedEnum({
  ToggledShow: {},
  ChangedSearch: { value: Schema.String },
  ClearedSearch: {},
});

const Buttons = Html.component({
  name: "InputGroupButtonsDemo",
  model: Schema.Struct({ show: Schema.Boolean, searchValue: Schema.String }),
  message: ButtonsMessage,
}).make({
  init: () => ({ show: false, searchValue: "search" }),
  update: ($, message) =>
    ButtonsMessage.match(message, {
      ToggledShow: () => $.evolve({ show: !$.model.show }),
      ChangedSearch: ({ value }) => $.evolve({ searchValue: value }),
      ClearedSearch: () => $.evolve({ searchValue: "" }),
    }),
  view: (h, { show, searchValue }) =>
    h.div.class("flex flex-col gap-4").children(
      InputGroup(h, {
        className: "w-full max-w-3xs",
        children: [
          InputGroup.Input(h, {
            type: show ? "text" : "password",
            defaultValue: "password",
            "aria-label": "Password",
          }),
          InputGroup.Addon(h, {
            align: "end",
            children: InputGroup.Button(h, {
              shape: "square",
              className: "text-kumo-subtle",
              icon: show ? EyeSlashIcon : EyeIcon,
              "aria-label": show ? "Hide password" : "Show password",
              onClick: ButtonsMessage.ToggledShow(),
            }),
          }),
        ],
      }),
      InputGroup(h, {
        className: "w-full max-w-3xs",
        children: [
          InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
          InputGroup.Input(h, {
            value: searchValue,
            placeholder: "Search",
            "aria-label": "Search",
            onChange: ({ value }) => ButtonsMessage.ChangedSearch({ value }),
          }),
          searchValue
            ? InputGroup.Addon(h, {
                align: "end",
                className: "pr-1",
                children: InputGroup.Button(h, {
                  shape: "square",
                  icon: XIcon,
                  "aria-label": "Clear search",
                  onClick: ButtonsMessage.ClearedSearch(),
                }),
              })
            : null,
          // React's `onClick={() => {}}` sends nothing, so it is left out.
          InputGroup.Button(h, { variant: "secondary", children: "Search" }),
        ],
      }),
    ),
});

export const InputGroupButtonsDemo = <M>(h: Html.H<M>) =>
  (Buttons as any)(h, {});

export const InputGroupTooltipButtonDemo = <M>(h: Html.H<M>) =>
  InputGroup(h, {
    className: "w-full max-w-2xs",
    children: [
      InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
      InputGroup.Input(h, {
        placeholder: "Search with query language...",
        "aria-label": "Search",
      }),
      InputGroup.Addon(h, {
        align: "end",
        children: InputGroup.Button(h, {
          shape: "square",
          className: "text-kumo-subtle",
          icon: QuestionIcon,
          "aria-label": "Query language help",
          tooltip: "Query language help",
        }),
      }),
    ],
  });

// TODO(input-group): Addon doesn't pass `size` to non-icon children as React's cloneElement does, so these demos set it.
export const InputGroupKbdDemo = <M>(h: Html.H<M>) =>
  InputGroup(h, {
    className: "w-full max-w-3xs",
    children: [
      InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
      InputGroup.Input(h, { placeholder: "Search...", "aria-label": "Search" }),
      InputGroup.Addon(h, {
        align: "end",
        children: h.kbd
          .class("border-none! bg-none!")
          .attr("size", "18")
          .children("⌘K"),
      }),
    ],
  });

export const InputGroupLoadingDemo = <M>(h: Html.H<M>) =>
  InputGroup(h, {
    className: "w-full max-w-3xs",
    children: [
      InputGroup.Input(h, { defaultValue: "kumo", "aria-label": "kumo" }),
      InputGroup.Addon(h, { align: "end", children: Loader(h, { size: 18 }) }),
    ],
  });

export const InputGroupSuffixDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex w-full max-w-2xs flex-col gap-4").children(
    InputGroup(h, {
      label: "Subdomain",
      children: [
        InputGroup.Input(h, {
          "aria-label": "Subdomain",
          defaultValue: "kumo",
          maxLength: 20,
        }),
        InputGroup.Suffix(h, { children: ".workers.dev" }),
        InputGroup.Addon(h, {
          align: "end",
          children: Icon(h, CheckCircleIcon, {
            weight: "duotone",
            className: "text-kumo-success",
          }),
        }),
      ],
    }),
    InputGroup(h, {
      label: "Subdomain",
      error: { message: "This subdomain is unavailable", match: true },
      children: [
        InputGroup.Input(h, {
          "aria-label": "Subdomain",
          defaultValue: "kumo",
          maxLength: 20,
        }),
        InputGroup.Suffix(h, { children: ".workers.dev" }),
        InputGroup.Addon(h, {
          align: "end",
          children: Icon(h, XCircleIcon, {
            weight: "duotone",
            className: "text-kumo-danger",
          }),
        }),
      ],
    }),
  );

const sizedGroup = <M>(
  h: Html.H<M>,
  size: "xs" | "sm" | "base" | "lg",
  label: string,
  placeholder: string,
) =>
  InputGroup(h, {
    size,
    label,
    children: [
      InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
      InputGroup.Input(h, { placeholder }),
      InputGroup.Addon(h, {
        align: "end",
        children: InputGroup.Button(h, {
          className: "text-kumo-subtle",
          icon: QuestionIcon,
          shape: "square",
          "aria-label": "Help",
        }),
      }),
    ],
  });

export const InputGroupSizesDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex w-full max-w-3xs flex-col gap-4")
    .children(
      sizedGroup(h, "xs", "Extra Small", "Extra small input"),
      sizedGroup(h, "sm", "Small", "Small input"),
      sizedGroup(h, "base", "Base (default)", "Base input"),
      sizedGroup(h, "lg", "Large", "Large input"),
    );

const StatesMessage = UiSchema.TaggedEnum({ ToggledShow: {} });

const States = Html.component({
  name: "InputGroupStatesDemo",
  model: Schema.Struct({ show: Schema.Boolean }),
  message: StatesMessage,
}).make({
  init: () => ({ show: false }),
  update: ($, message) =>
    StatesMessage.match(message, {
      ToggledShow: () => $.evolve({ show: !$.model.show }),
    }),
  view: (h, { show }) =>
    h.div.class("flex w-full max-w-3xs flex-col gap-4").children(
      InputGroup(h, {
        label: "Error State",
        error: { message: "Please enter a valid email address", match: true },
        children: [
          InputGroup.Input(h, { type: "email", defaultValue: "invalid-email" }),
          InputGroup.Addon(h, { align: "end", children: "@example.com" }),
        ],
      }),
      InputGroup(h, {
        label: "Disabled",
        disabled: true,
        children: [
          InputGroup.Addon(h, { children: Icon(h, MagnifyingGlassIcon) }),
          InputGroup.Input(h, { placeholder: "Search..." }),
        ],
      }),
      InputGroup(h, {
        label: "Optional Field",
        required: false,
        children: [
          InputGroup.Addon(h, { children: "$" }),
          InputGroup.Input(h, { placeholder: "0.00" }),
        ],
      }),
      InputGroup(h, {
        label: "With Description",
        description: "Must be at least 8 characters",
        labelTooltip: "Your password is stored securely",
        children: [
          InputGroup.Input(h, {
            type: show ? "text" : "password",
            placeholder: "Password",
          }),
          InputGroup.Addon(h, {
            align: "end",
            children: InputGroup.Button(h, {
              shape: "square",
              className: "text-kumo-subtle",
              icon: show ? EyeSlashIcon : EyeIcon,
              "aria-label": show ? "Hide password" : "Show password",
              onClick: StatesMessage.ToggledShow(),
            }),
          }),
        ],
      }),
    ),
});

export const InputGroupStatesDemo = <M>(h: Html.H<M>) => (States as any)(h, {});
