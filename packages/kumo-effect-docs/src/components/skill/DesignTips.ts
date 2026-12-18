import { Button, cn, LayerCard, Text, Icon, textRuns } from "@kumo-effect/kumo";
import { CodeHighlighted } from "@kumo-effect/kumo/code";
import {
  CheckCircleIcon,
  WarningIcon,
  XCircleIcon,
} from "@kumo-effect/kumo/icons";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { inline } from "../../lib/page.ts";

/**
 * Port of kumo-docs-astro's `components/skill`: `design-tips.tsx`,
 * `DesignTips.tsx`, `DesignTip.tsx` and `CollapseSizeExample.tsx`.
 */

type View = <M>(h: Html.H<M>) => any;

interface DesignTipExample {
  readonly variant: "good" | "bad";
  /** `CodeExample`: lays the tip's examples out vertically. */
  readonly code?: boolean;
  readonly jsx: View;
}

export interface DesignTip {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly examples: ReadonlyArray<DesignTipExample>;
}

const CodeExample =
  (code: string): View =>
  (h) =>
    CodeHighlighted(h, {
      engine: "javascript",
      className: "code-block p-2 p-6 [&_pre]:text-base!",
      code,
      lang: "tsx",
      variant: "plain",
    });

const CollapseMessage = UiSchema.TaggedEnum({ Toggled: {} });

const collapseSize = (name: string, preserveContentSize: boolean) =>
  Html.component({
    name,
    model: Schema.Struct({ open: Schema.Boolean }),
    message: CollapseMessage,
  }).make({
    init: () => ({ open: true }),
    update: { Toggled: ($) => $.evolve({ open: (open) => !open }) },
    view: (h, { open }) =>
      h.div.class(cn("grid w-full gap-4")).children(
        Button(h, {
          "aria-expanded": open ? "true" : "false",
          onClick: CollapseMessage.Toggled(),
          variant: "secondary",
          children: open ? "Close" : "Open",
        }),
        h.div
          // motion's `animate` leaves only the width in the style attribute;
          // global.css animates it.
          .class(cn("overflow-hidden rounded-lg ring ring-kumo-line"))
          .style({ width: open ? "256px" : "0px" })
          .children(
            LayerCard(h, {
              className: cn(
                "grid gap-1 p-4 ring-0",
                preserveContentSize ? "w-64" : "w-full min-w-0",
              ),
              children: [
                Text(h, {
                  as: "h3",
                  variant: "heading",
                  children: "Web Analytics",
                }),
                Text(h, {
                  variant: "secondary",
                  children: "Measure traffic without changing your code.",
                }),
              ],
            }),
          ),
      ),
  });

const CollapsePreserved = collapseSize("CollapseSizePreservedExample", true);
const CollapseShrinking = collapseSize("CollapseSizeExample", false);

const tokenRows = <M>(h: Html.H<M>) =>
  [
    "Production token",
    "Preview token",
    "Staging token",
    "Development token",
    "Testing token",
  ]
    .concat([
      "Production token",
      "Preview token",
      "Staging token",
      "Development token",
      "Testing token",
    ])
    .map((label) => Text(h, { children: label }));

const stickyCard =
  (border: boolean): View =>
  (h) =>
    LayerCard(h, {
      className: "h-56 w-full overflow-auto",
      children: [
        h.div
          .class(
            border
              ? "sticky top-0 z-10 flex items-center justify-between border-b border-kumo-line bg-kumo-base px-3 py-2"
              : "sticky top-0 z-10 flex items-center justify-between bg-kumo-base px-3 py-2",
          )
          .children(
            Text(h, { bold: true, children: "API tokens" }),
            Button(h, { size: "sm", children: "Create" }),
          ),
        h.div.class("grid gap-4 p-3").children(tokenRows(h)),
      ],
    });

const headingCard =
  (secondary: View): View =>
  (h) =>
    LayerCard(h, {
      children: [
        LayerCard.Secondary(h, { children: secondary(h) }),
        LayerCard.Primary(h, {}),
      ],
    });

const relatedText =
  (good: boolean): View =>
  (h) => {
    const heading = Text(h, {
      as: "h3",
      variant: "heading",
      children: "Web Analytics",
    });
    const body = Text(h, {
      variant: "secondary",
      DANGEROUS_className: "text-pretty",
      children: "Measure site traffic without changing your code.",
    });
    const button = Button(h, {
      className: "justify-self-start",
      children: "Configure",
    });
    return LayerCard(h, {
      className: "w-full p-5",
      children: good
        ? h.div
            .class("grid gap-6")
            .children(
              h.div.class("grid gap-1.5").children(heading, body),
              button,
            )
        : h.div.class("grid gap-4").children(heading, body, button),
    });
  };

const hoverButton =
  (className: string): View =>
  (h) =>
    h.button.attr("type", "button").class(className).children("Hover me");

const shadowCard =
  (good: boolean): View =>
  (h) =>
    LayerCard(h, {
      className: good
        ? "w-full shadow-md ring ring-kumo-line"
        : "w-full border border-kumo-line shadow-md ring-0",
      children: LayerCard.Primary(h, {
        className: good ? "grid gap-1 p-5" : "grid gap-1 p-5 ring-0",
        children: [
          Text(h, { as: "h3", variant: "heading", children: "Workers API" }),
          Text(h, {
            variant: "secondary",
            children: "Last deployed 4 minutes ago",
          }),
        ],
      }),
    });

const concentric =
  (inner: string): View =>
  (h) =>
    h.div
      .class("size-40 overflow-hidden")
      .children(
        h.div
          .class(
            "size-80 rounded-[48px] bg-kumo-tint p-4 ring-2 ring-kumo-line ring-inset",
          )
          .children(
            h.div.class(
              `size-full ${inner} bg-kumo-base ring-2 ring-kumo-line ring-inset`,
            ),
          ),
      );

const iconText = <M>(h: Html.H<M>) =>
  Text(h, {
    children: "API token permissions cannot be changed after creation.",
  });

const fontWeight =
  (good: boolean): View =>
  (h) =>
    h.div.class("grid gap-1").children(
      good
        ? Text(h, {
            as: "h3",
            variant: "heading",
            children: "Account settings",
          })
        : Text(h, {
            as: "h3",
            DANGEROUS_className: "text-lg font-bold",
            children: "Account settings",
          }),
      Text(h, {
        // React's `This action is{" "}` is two text nodes.
        children: [
          ...textRuns(
            h,
            good ? "required-intro-good" : "required-intro-bad",
            "This action is",
            " ",
          ),
          good
            ? Text(h, { as: "strong", bold: true, children: "required" })
            : Text(h, {
                as: "strong",
                DANGEROUS_className: "font-bold",
                children: "required",
              }),
          ".",
        ],
      }),
    );

const textSpacing =
  (className: string): View =>
  (h) =>
    LayerCard(h, {
      className,
      children: Text(h, { bold: true, children: "Production" }),
    });

const nesting =
  (good: boolean): View =>
  (h) => {
    const title = Text(h, {
      as: "h3",
      bold: true,
      children: "Recent Requests",
    });
    const cell = (children: string, header: boolean, variant?: "error") =>
      good
        ? Text(h, { bold: header, size: "sm", variant, children })
        : Text(h, { bold: header, variant, children });
    const table = LayerCard(h, {
      children: [
        LayerCard.Secondary(h, {
          className: good
            ? "grid h-12 grid-cols-3 items-center gap-4 px-3 py-0"
            : "grid h-12 grid-cols-3 gap-4 px-3 py-0",
          children: [
            cell("Time", true),
            cell("Status", true),
            cell("Query", true),
          ],
        }),
        LayerCard.Primary(h, {
          className: "grid h-10 grid-cols-3 items-center gap-4 px-3 py-0",
          children: [
            cell("00:50 UTC", false),
            cell("Error", false, "error"),
            cell("kumo", false),
          ],
        }),
      ],
    });
    return good
      ? h.div
          .class("grid w-full")
          .children(
            h.div.class("flex h-10 items-center").children(title),
            table,
          )
      : LayerCard(h, {
          className: "w-full",
          children: [
            h.div.class("flex h-10 items-center px-3").children(title),
            table,
          ],
        });
  };

export const designTips: ReadonlyArray<DesignTip> = [
  {
    id: "content-text-size",
    title: "Use 14px for content text",
    description:
      "All content text—body, buttons, data, other interactables—must be 14px in size. 16px and above are restricted to headings and subheadings.",
    examples: (["good", "bad"] as const).map((variant) => ({
      variant,
      jsx: (h) =>
        LayerCard(h, {
          className: "grid w-full gap-1 p-5",
          children: [
            Text(h, { as: "h3", variant: "heading", children: "API tokens" }),
            Text(h, {
              size: variant === "bad" ? "lg" : undefined,
              children: "Production token expires in 30 days.",
            }),
          ],
        }),
    })),
  },
  {
    id: "heading-case",
    title: "Always sentence case headings",
    description:
      "Never capitalize or uppercase headings. Product names must be title-cased.",
    examples: [
      { variant: "good", jsx: headingCard(() => "Recent requests") },
      {
        variant: "bad",
        jsx: headingCard((h) =>
          h.span.class("capitalize").children("Recent Requests"),
        ),
      },
      {
        variant: "bad",
        jsx: headingCard((h) =>
          h.span.class("uppercase").children("Recent Requests"),
        ),
      },
    ],
  },
  {
    id: "font-tracking",
    title: "Never change the font's tracking",
    description:
      "Do not use the `tracking-*` classes to change the spacing between characters.",
    examples: [
      {
        variant: "good",
        jsx: (h) => h.span.class("text-lg").children("Worker Metrics"),
      },
      {
        variant: "bad",
        jsx: (h) =>
          h.span.class("text-lg tracking-tight").children("Worker Metrics"),
      },
    ],
  },
  {
    id: "font-weight",
    title: "Never use `font-bold`",
    description:
      "Use `font-semibold` for headings and `font-medium` for bold inline text.",
    examples: [
      { variant: "good", jsx: fontWeight(true) },
      { variant: "bad", jsx: fontWeight(false) },
    ],
  },
  {
    id: "related-text-spacing",
    title: "Put related text closer together",
    description:
      "Related text should have smaller spacing around it than the content it belongs to.",
    examples: [
      { variant: "good", jsx: relatedText(true) },
      { variant: "bad", jsx: relatedText(false) },
    ],
  },
  {
    id: "text-spacing",
    title: "Optically align spacing around text",
    description:
      "Spacing around text should take into account its line height. Typically this means vertical spacing should be slightly smaller than horizontal.",
    examples: [
      { variant: "good", jsx: textSpacing("px-5 py-4") },
      { variant: "bad", jsx: textSpacing("p-5") },
    ],
  },
  {
    id: "hover-color-transitions",
    title: "Never transition colors for hover states",
    description:
      "Color changes on hover must be immediate. Transitions on fast interactions make the UI feel sluggish.",
    examples: [
      {
        variant: "good",
        jsx: hoverButton(
          "cursor-pointer rounded-lg bg-kumo-base px-4 py-2 font-medium ring ring-kumo-line hover:bg-kumo-tint",
        ),
      },
      {
        variant: "bad",
        jsx: hoverButton(
          "cursor-pointer rounded-lg bg-kumo-base px-4 py-2 font-medium ring ring-kumo-line transition-colors duration-300 hover:bg-kumo-tint",
        ),
      },
    ],
  },
  {
    id: "shadow-borders",
    title: "Never use borders with drop shadows",
    description:
      "Use `ring ring-kumo-line` to create a transparent border that maintains sharp edges.",
    examples: [
      { variant: "good", jsx: shadowCard(true) },
      { variant: "bad", jsx: shadowCard(false) },
    ],
  },
  {
    id: "concentric-border-radius",
    title: "Use concentric border radii",
    description:
      "When borders or rings are 8px or less apart, their corner radii must be mathematically concentric: outer radius = inner radius + padding.",
    examples: [
      { variant: "good", jsx: concentric("rounded-4xl") },
      { variant: "bad", jsx: concentric("rounded-[48px]") },
    ],
  },
  {
    id: "icon-alignment",
    title: "Align icons with the first line of text",
    description:
      "Inline icons must be optically the same size as and be center-aligned with text. Use `h-lh flex items-center` for multi-line alignment.",
    examples: [
      {
        variant: "good",
        jsx: (h) =>
          h.div
            .class("flex max-w-64 items-start gap-2")
            .children(
              h.span
                .class("flex h-lh shrink-0 items-center")
                .children(
                  Icon(h, WarningIcon, { size: 14 }).attr(
                    "aria-hidden",
                    "true",
                  ),
                ),
              iconText(h),
            ),
      },
      {
        variant: "bad",
        jsx: (h) =>
          h.div
            .class("flex max-w-64 items-start gap-2")
            .children(
              h.span
                .class("flex shrink-0 items-center")
                .children(
                  Icon(h, WarningIcon, { size: 14 }).attr(
                    "aria-hidden",
                    "true",
                  ),
                ),
              iconText(h),
            ),
      },
      {
        variant: "bad",
        jsx: (h) =>
          h.div
            .class("flex max-w-64 items-center gap-2")
            .children(
              Icon(h, WarningIcon, { className: "shrink-0", size: 14 }).attr(
                "aria-hidden",
                "true",
              ),
              iconText(h),
            ),
      },
    ],
  },
  {
    id: "inline-monospace-size",
    title: "Reduce the font size of inline monospaced text",
    description:
      "Monospaced text should have a slightly smaller font size (~0.9em) when mixed with regular text.",
    examples: [
      {
        variant: "good",
        jsx: (h) =>
          Text(h, {
            size: "lg",
            children: [
              "Edit ",
              h.span.class("font-mono text-[0.9em]").children("wrangler.toml"),
              // React's `{" "}` then `to continue.` are two text nodes.
              ...textRuns(h, "monospace-good-tail", " ", "to continue."),
            ],
          }),
      },
      {
        variant: "bad",
        jsx: (h) =>
          Text(h, {
            size: "lg",
            children: [
              "Edit ",
              h.span.class("font-mono").children("wrangler.toml"),
              " to continue.",
            ],
          }),
      },
    ],
  },
  {
    id: "sticky-borders",
    title: "Use `border` to separate sticky elements from the content",
    examples: [
      { variant: "good", jsx: stickyCard(true) },
      { variant: "bad", jsx: stickyCard(false) },
    ],
  },
  {
    id: "collapse-content-size",
    title: "Maintain content size during collapse animations",
    description:
      "Collapsible content must maintain its content size while closing to avoid its content shifting during animations.",
    examples: [
      { variant: "good", jsx: (h) => CollapsePreserved(h, {}) },
      { variant: "bad", jsx: (h) => CollapseShrinking(h, {}) },
    ],
  },
  {
    id: "layer-card-nesting",
    title: "Never stack `LayerCard` on top of one another",
    examples: [
      { variant: "good", jsx: nesting(true) },
      { variant: "bad", jsx: nesting(false) },
    ],
  },
  {
    id: "dialog-rendering",
    title: "Never conditionally render dialogs",
    description:
      "Conditionally rendering dialogs disables their open/close animation. Use the `open` prop to determine if a dialog should be visible or not.",
    examples: [
      {
        variant: "good",
        code: true,
        jsx: CodeExample(`<LayerDialog.Root open={open} onOpenChange={setOpen}>
  <LayerDialog.Content>
    <LayerDialog.Title>Edit Worker</LayerDialog.Title>
    <LayerDialog.Description>Update this Worker's settings.</LayerDialog.Description>
    <LayerDialog.Body>{/* form fields */}</LayerDialog.Body>
  </LayerDialog.Content>
</LayerDialog.Root>`),
      },
      {
        variant: "bad",
        code: true,
        jsx: CodeExample(`{open && (
  <LayerDialog.Root open>
    <LayerDialog.Content>
      <LayerDialog.Title>Edit Worker</LayerDialog.Title>
      <LayerDialog.Body>{/* form fields */}</LayerDialog.Body>
    </LayerDialog.Content>
  </LayerDialog.Root>
)}`),
      },
    ],
  },
];

const DesignTipExample = <M>(
  h: Html.H<M>,
  variant: "good" | "bad",
  children: any,
  key: string,
) => {
  const isGood = variant === "good";
  return h.figure
    .key(key)
    .class(cn("relative min-w-0 flex-1"))
    .children(
      h.figcaption.class(cn("absolute top-2 right-2")).children(
        Icon(h, isGood ? CheckCircleIcon : XCircleIcon, {
          size: 32,
          weight: "fill",
          className: cn(isGood ? "text-kumo-success" : "text-kumo-danger"),
        }).attr("aria-hidden", "true"),
        h.span
          .class(cn("sr-only"))
          .children(isGood ? "Recommended example" : "Example to avoid"),
      ),
      h.div
        .class(
          cn(
            "flex h-full min-h-[200px] min-w-0 items-center justify-center p-6 has-[>.code-block]:p-0",
          ),
        )
        .children(children),
    );
};

/** Port of `DesignTips.tsx`, each tip's title and description as Markdown. */
export const DesignTips = <M>(h: Html.H<M>) =>
  designTips.map((tip, tipIndex) => {
    const orientation = tip.examples.some((example) => example.code)
      ? "vertical"
      : "horizontal";
    return h.article
      .key(tip.id)
      .attr("id", tip.id)
      .class(cn("grid min-w-0 scroll-mt-24 grid-cols-[minmax(0,1fr)]"))
      .children(
        Text(h, {
          as: "h3",
          DANGEROUS_className: "text-xl font-semibold leading-tight",
          children: h.span.class("flex items-baseline gap-1.5").children(
            Text(h, {
              variant: "secondary",
              DANGEROUS_className: "text-xl font-semibold hidden md:block",
              as: "span",
              // React's `{tipIndex + 1}.` is two text nodes.
              children: textRuns(h, `tip-number-${tip.id}`, tipIndex + 1, "."),
            }),
            h.span.children(...inline(h, tip.title)),
          ),
        }),
        tip.description
          ? h.div.class("mt-3 md:mt-4").children(
              Text(h, {
                as: "span",
                DANGEROUS_className: "leading-relaxed text-pretty",
                children: h.span.children(...inline(h, tip.description)),
              }),
            )
          : null,
        h.div
          .class(
            "mt-6 rounded-xl bg-kumo-tint p-2 ring ring-kumo-line md:-mx-2",
          )
          .children(
            h.div
              .class(
                cn(
                  "divide-kumo-line overflow-hidden rounded-lg bg-kumo-base shadow-md ring ring-kumo-line",
                  orientation === "horizontal"
                    ? "divide-y md:flex md:divide-x md:divide-y-0"
                    : "divide-y [&>figure>div]:min-h-0",
                ),
              )
              .children(
                tip.examples.map((example, exampleIndex) =>
                  DesignTipExample(
                    h,
                    example.variant,
                    example.jsx(h),
                    `${example.variant}-${exampleIndex}`,
                  ),
                ),
              ),
          ),
      );
  });
