import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const layerCardFixtures: ReadonlyArray<Fixture> = [
  {
    id: "layer-card/simple",
    component: "LayerCard",
    props: { className: "p-4" },
    children: "Get started with Kumo",
  },
  {
    id: "layer-card/layered",
    component: "LayerCard",
    props: { className: "w-80" },
    children: [
      { component: "LayerCard.Secondary", children: "Next Steps" },
      { component: "LayerCard.Primary", children: "Get started with Kumo" },
    ],
  },
  {
    id: "layer-card/layered-actions",
    component: "LayerCard",
    props: { className: "w-80" },
    children: [
      {
        component: "LayerCard.Secondary",
        props: { className: "justify-between" },
        children: [
          "Next Steps",
          {
            component: "Button",
            props: {
              variant: "ghost",
              size: "sm",
              shape: "square",
              icon: { icon: "ArrowRight" },
              "aria-label": "Go",
            },
          },
        ],
      },
      {
        component: "LayerCard.Primary",
        props: { "data-testid": "primary" },
        children: "Get started with Kumo",
      },
    ],
  },
  {
    id: "surface/default",
    component: "Surface",
    props: { className: "rounded-lg p-4" },
    children: "Card content",
  },
  {
    id: "surface/secondary-section",
    component: "Surface",
    props: { color: "secondary", as: "section", className: "p-6" },
    children: "Section content",
  },
];
