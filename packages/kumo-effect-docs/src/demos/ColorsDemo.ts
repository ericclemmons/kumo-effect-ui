import { Icon, textRuns } from "@kumo-effect/kumo";
import { WarningIcon } from "@kumo-effect/kumo/icons";
import type { Html } from "effect/ui/html";
import { type ColorToken, kumoColors } from "virtual:kumo-colors";
import registry from "virtual:kumo-registry";

/**
 * Port of kumo-docs-astro's `ColorsDemo.tsx`. The docs have no theme switch,
 * so `TailwindColorTokens` shows the `kumo` theme, as Astro renders it until
 * `data-theme` changes on `<body>`.
 */

const registryNames = Object.keys(
  (registry as { components: Record<string, unknown> }).components,
);
const componentNames = new Set(registryNames.map((n) => n.toLowerCase()));

// `--color-kumo-badge-red` → `badge`, when `badge` is a registry component.
const componentOf = (tokenName: string) => {
  const semantic = tokenName
    .replace(/^--text-color-/, "")
    .replace(/^--color-/, "");
  if (!semantic.startsWith("kumo-")) return null;
  const segments = semantic.slice("kumo-".length).split("-");
  if (segments.length < 2) return null;
  const [first = ""] = segments;
  return componentNames.has(first) ? first : null;
};

const semanticTokens = kumoColors.filter(
  (c) => c.tokenType === "semantic" && c.theme === "kumo",
);
const componentTokens = new Map<string, Array<ColorToken>>();
const otherTokens: Array<ColorToken> = [];
for (const token of semanticTokens) {
  const component = componentOf(token.name);
  if (component) {
    componentTokens.set(component, [
      ...(componentTokens.get(component) ?? []),
      token,
    ]);
  } else {
    otherTokens.push(token);
  }
}
const componentGroups = [...componentTokens.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([component, tokens]) => ({
    component,
    displayName:
      registryNames.find((n) => n.toLowerCase() === component) ??
      component.charAt(0).toUpperCase() + component.slice(1),
    tokens,
  }));
const textColors = otherTokens.filter((c) =>
  c.name.toLowerCase().startsWith("--text-color-"),
);
const colors = otherTokens.filter(
  (c) => !c.name.toLowerCase().startsWith("--text-color-"),
);
const componentTokenCount = componentGroups.reduce(
  (sum, g) => sum + g.tokens.length,
  0,
);

// ColorsDemo's `colorToHex` reads the browser's canvas, whose oklch → sRGB
// rounding differs from the build-time hex by a step on some tokens, so the
// browser redraws with the canvas's value. The server keeps the build-time hex.
const canvasHex = new Map<string, string | null>();
const browserHex = (value: string, built: string | null) => {
  if (built === null || typeof document === "undefined") return built;
  const cached = canvasHex.get(value);
  if (cached !== undefined) return cached;
  const ctx = Object.assign(document.createElement("canvas"), {
    width: 1,
    height: 1,
  }).getContext("2d");
  let hex = built;
  if (ctx) {
    ctx.fillStyle = value.match(/^var\([^,]+,\s*(.+)\)$/)?.[1] ?? value;
    ctx.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
    hex = `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
  }
  canvasHex.set(value, hex);
  return hex;
};

const ColorSwatch = <M>(
  h: Html.H<M>,
  label: string,
  value: string,
  builtHex: string | null,
) => {
  const hex = browserHex(value, builtHex);
  return h.div
    .class("flex min-w-0 items-start gap-2")
    .children(
      h.span
        .class("inline-flex h-8 w-8 shrink-0 rounded border border-kumo-fill")
        .style({ background: value }),
      h.div
        .class("flex min-w-0 flex-col text-xs text-kumo-default")
        .children(
          h.span
            .class("text-[10px] tracking-wide uppercase opacity-70")
            .children(label),
          h.span
            .class("text-[10px] leading-tight break-normal opacity-60")
            .children(
              value,
              hex
                ? h.span
                    .class("ml-1 font-mono font-medium text-kumo-default")
                    .children(hex)
                : null,
            ),
        ),
    );
};

const TokenGrid = <M>(h: Html.H<M>, tokens: ReadonlyArray<ColorToken>) =>
  h.div.class("grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-2").children(
    tokens.map((token) =>
      h.div
        .key(token.name)
        .class(
          "flex min-w-0 items-center gap-3 rounded-md border bg-kumo-base px-3 py-2 text-xs border-kumo-fill",
        )
        .children(
          h.div
            .class("flex min-w-0 flex-1 flex-col gap-1")
            .children(
              h.div
                .class("flex flex-wrap items-center gap-2")
                .children(
                  h.span
                    .class("font-mono text-xs font-medium break-normal")
                    .children(token.name),
                ),
              ColorSwatch(h, "Light", token.light, token.lightHex),
              ColorSwatch(h, "Dark", token.dark, token.darkHex),
            ),
        ),
    ),
  );

export const TailwindColorTokens = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-col gap-6 text-kumo-default").children(
    h.div
      .class("flex flex-col gap-1")
      .children(
        h.h2.class("m-0 text-2xl font-semibold").children("Colors"),
        h.div
          .class("text-sm text-kumo-default")
          .children(
            ...textRuns(
              h,
              "displaying",
              "Displaying ",
              textColors.length + colors.length + componentTokenCount,
              " tokens",
            ),
          ),
      ),
    h.section
      .class("flex flex-col gap-3")
      .children(
        h.h2
          .class("text-sm font-semibold")
          .children(
            ...textRuns(h, "text-colors", "Text Colors (", textColors.length, ")"),
          ),
        TokenGrid(h, textColors),
      ),
    h.section
      .class("flex flex-col gap-3")
      .children(
        h.h2
          .class("text-sm font-semibold")
          .children(
            ...textRuns(
              h,
              "colors",
              "Surface, State & Theme Colors (",
              colors.length,
              ")",
            ),
          ),
        TokenGrid(h, colors),
      ),
    componentGroups.length > 0
      ? h.section.class("flex flex-col gap-3").children(
          h.h2
            .class("text-sm font-semibold")
            .children(
              ...textRuns(h, "component-colors", "Component Colors (", componentTokenCount, ")"),
            ),
          componentGroups.map((group) =>
            h.div
              .key(group.component)
              .class("flex flex-col gap-3")
              .children(
                h.h3
                  .class("!m-0 text-xs font-semibold text-kumo-subtle")
                  .children(
                    ...textRuns(
                      h,
                      `group-${group.component}`,
                      group.displayName,
                      " (",
                      group.tokens.length,
                      ")",
                    ),
                  ),
                TokenGrid(h, group.tokens),
              ),
          ),
        )
      : null,
  );

export const StatusBannerDemo = <M>(h: Html.H<M>) =>
  h.div
    .class("flex items-center gap-2 rounded-lg bg-kumo-danger-tint/70 p-4")
    .children(
      Icon(h, WarningIcon, { weight: "fill", className: "fill-kumo-danger" }),
      h.span
        .class("text-sm text-kumo-danger")
        .children("Something went wrong."),
    );
