/**
 * `virtual:kumo-colors`: kumo-docs-astro's `vite-plugin-kumo-colors.ts`, the
 * color tokens from `packages/kumo/scripts/theme-generator/config.ts`. Each
 * value also carries the hex that kumo-docs-astro's `ColorsDemo` draws
 * through a canvas in the browser, computed here instead.
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Plugin } from "vite";

const id = "virtual:kumo-colors";
const resolvedId = `\0${id}`;
const configPath = resolve(
  import.meta.dirname,
  "../../kumo/scripts/theme-generator/config.ts",
);

interface TokenDefinition {
  readonly theme: Record<string, { light: string; dark: string } | undefined>;
}

// `var(--name, fallback)` → `fallback`, as ColorsDemo's `extractColorValue`.
const fallback = (value: string) =>
  value.match(/^var\([^,]+,\s*(.+)\)$/)?.[1] ?? value;

type Oklch = readonly [l: number, c: number, h: number, alpha?: number];

const parseOklch = (value: string): Oklch | undefined => {
  const match = value.match(
    /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)\s*)?\)$/,
  );
  if (!match) return undefined;
  const [, l, percent, c, h, alpha] = match;
  return [
    percent ? Number(l) / 100 : Number(l),
    Number(c),
    Number(h),
    alpha === undefined ? 1 : Number(alpha),
  ];
};

// `color-mix(in oklch, <oklch>, black N%)`; black has no hue, so the other's is kept.
const parseMix = (value: string): Oklch | undefined => {
  const match = value.match(
    /^color-mix\(in oklch,\s*(oklch\([^)]*\)),\s*black\s+([\d.]+)%\)$/,
  );
  const color = match && parseOklch(match[1]!);
  if (!color) return undefined;
  const keep = 1 - Number(match[2]) / 100;
  return [color[0] * keep, color[1] * keep, color[2]];
};

// OKLCH → sRGB, clipped per channel as a 2D canvas draws it.
const toHex = ([l, c, h, alpha = 1]: Oklch) => {
  // The canvas stores the pixel premultiplied by alpha; getImageData divides it back out.
  const a8 = Math.round(alpha * 255);
  const roundTrip = (byte: number) =>
    a8 === 255
      ? byte
      : a8 === 0
        ? 0
        : Math.round((Math.round((byte * a8) / 255) * 255) / a8);
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const lms = [
    l + 0.3963377774 * a + 0.2158037573 * b,
    l - 0.1055613458 * a - 0.0638541728 * b,
    l - 0.0894841775 * a - 1.291485548 * b,
  ].map((x) => x ** 3) as [number, number, number];
  const linear = [
    4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2],
    -1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2],
    -0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2],
  ];
  return `#${linear
    .map((x) => {
      const encoded =
        x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
      const byte = roundTrip(
        Math.round(Math.min(1, Math.max(0, encoded)) * 255),
      );
      return Math.min(255, byte).toString(16).padStart(2, "0");
    })
    .join("")}`;
};

// ColorsDemo's `colorToHex`: none for hex and `transparent`.
const hexOf = (value: string) => {
  const color = fallback(value);
  if (color.startsWith("#") || color === "transparent") return null;
  const parsed = parseOklch(color) ?? parseMix(color);
  return parsed ? toHex(parsed) : null;
};

const tokens = (
  config: Record<string, TokenDefinition>,
  prefix: string,
  themes: ReadonlyArray<string>,
) =>
  Object.entries(config).flatMap(([name, def]) =>
    themes.flatMap((theme) => {
      const colors = def.theme[theme];
      if (!colors) return [];
      return [
        {
          name: `${prefix}${name}`,
          light: colors.light,
          dark: colors.dark,
          lightHex: hexOf(colors.light),
          darkHex: hexOf(colors.dark),
          theme,
          tokenType: theme === "kumo" ? "semantic" : "override",
        },
      ];
    }),
  );

export const kumoColorsPlugin = (): Plugin => ({
  name: "kumo-effect-docs:kumo-colors",
  resolveId: (source) => (source === id ? resolvedId : undefined),
  async load(loaded) {
    if (loaded !== resolvedId) return;
    this.addWatchFile(configPath);
    // Node strips config.ts's types; it imports nothing at runtime.
    const { THEME_CONFIG, AVAILABLE_THEMES } = (await import(
      `${pathToFileURL(configPath).href}?t=${Date.now()}`
    )) as {
      THEME_CONFIG: {
        text: Record<string, TokenDefinition>;
        color: Record<string, TokenDefinition>;
      };
      AVAILABLE_THEMES: ReadonlyArray<string>;
    };
    // Text tokens first, as kumo-docs-astro lists them.
    const colors = [
      ...tokens(THEME_CONFIG.text, "--text-color-", AVAILABLE_THEMES),
      ...tokens(THEME_CONFIG.color, "--color-", AVAILABLE_THEMES),
    ];
    return `export const kumoColors = ${JSON.stringify(colors)};`;
  },
});
