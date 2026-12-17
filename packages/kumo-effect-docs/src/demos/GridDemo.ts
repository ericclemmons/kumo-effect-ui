// Port of kumo-docs-astro/src/components/demos/GridDemo.tsx.
import { Grid, GridItem, Surface, Text } from "@kumo-effect/kumo";
import type { Html } from "effect/ui/html";

const card = <M>(h: Html.H<M>, title: string, description: string) =>
  GridItem(h, {
    children: Surface(h, {
      className: "rounded-lg p-4",
      children: [
        Text(h, { bold: true, children: title }),
        h.div
          .class("mt-1")
          .children(Text(h, { variant: "secondary", children: description })),
      ],
    }),
  });

const numbered = <M>(h: Html.H<M>, count: number) =>
  Array.from({ length: count }, (_, i) =>
    GridItem(h, {
      children: Surface(h, {
        className: "rounded-lg p-4 text-center",
        children: Text(h, { children: String(i + 1) }),
      }),
    }),
  );

const labeled = <M>(h: Html.H<M>, label: string, grid: unknown) =>
  h.div.children(
    h.p.class("mb-2 text-kumo-subtle").children(label),
    grid as any,
  );

export const GridDemo = <M>(h: Html.H<M>) =>
  Grid(h, {
    variant: "2up",
    gap: "base",
    children: [
      card(h, "Item 1", "First grid item"),
      card(h, "Item 2", "Second grid item"),
    ],
  });

export const GridVariantsDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col gap-8")
    .children(
      labeled(
        h,
        'variant="2up"',
        Grid(h, { variant: "2up", gap: "sm", children: numbered(h, 2) }),
      ),
      labeled(
        h,
        'variant="3up"',
        Grid(h, { variant: "3up", gap: "sm", children: numbered(h, 3) }),
      ),
      labeled(
        h,
        'variant="4up"',
        Grid(h, { variant: "4up", gap: "sm", children: numbered(h, 4) }),
      ),
    );

export const GridAsymmetricDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-8").children(
    labeled(
      h,
      'variant="2-1" (66% / 33%)',
      Grid(h, {
        variant: "2-1",
        gap: "sm",
        children: [
          card(h, "Main Content", "Two-thirds width"),
          card(h, "Sidebar", "One-third width"),
        ],
      }),
    ),
    labeled(
      h,
      'variant="1-2" (33% / 66%)',
      Grid(h, {
        variant: "1-2",
        gap: "sm",
        children: [
          card(h, "Sidebar", "One-third width"),
          card(h, "Main Content", "Two-thirds width"),
        ],
      }),
    ),
  );

export const GridGapDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex flex-col gap-8")
    .children(
      labeled(
        h,
        'gap="none"',
        Grid(h, {
          variant: "side-by-side",
          gap: "none",
          children: numbered(h, 2),
        }),
      ),
      labeled(
        h,
        'gap="sm"',
        Grid(h, {
          variant: "side-by-side",
          gap: "sm",
          children: numbered(h, 2),
        }),
      ),
      labeled(
        h,
        'gap="base" (default, responsive)',
        Grid(h, {
          variant: "side-by-side",
          gap: "base",
          children: numbered(h, 2),
        }),
      ),
      labeled(
        h,
        'gap="lg"',
        Grid(h, {
          variant: "side-by-side",
          gap: "lg",
          children: numbered(h, 2),
        }),
      ),
    );

export const GridMobileDividerDemo = <M>(h: Html.H<M>) =>
  Grid(h, {
    variant: "4up",
    gap: "base",
    mobileDivider: true,
    children: [1, 2, 3, 4].map((n) =>
      card(h, `Item ${n}`, "Has divider on mobile"),
    ),
  });
