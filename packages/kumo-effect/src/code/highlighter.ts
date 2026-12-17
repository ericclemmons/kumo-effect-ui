import type { HighlighterCore } from "shiki/core";
import {
  LANGUAGE_ALIASES,
  type LanguageAlias,
  type ShikiEngine,
  type SupportedLanguage,
} from "./types.ts";

const BUNDLED_LANGS: Record<
  SupportedLanguage,
  () => Promise<{ default: unknown }>
> = {
  javascript: () => import("@shikijs/langs/javascript"),
  typescript: () => import("@shikijs/langs/typescript"),
  jsx: () => import("@shikijs/langs/jsx"),
  tsx: () => import("@shikijs/langs/tsx"),
  json: () => import("@shikijs/langs/json"),
  jsonc: () => import("@shikijs/langs/jsonc"),
  html: () => import("@shikijs/langs/html"),
  css: () => import("@shikijs/langs/css"),
  python: () => import("@shikijs/langs/python"),
  yaml: () => import("@shikijs/langs/yaml"),
  markdown: () => import("@shikijs/langs/markdown"),
  graphql: () => import("@shikijs/langs/graphql"),
  sql: () => import("@shikijs/langs/sql"),
  bash: () => import("@shikijs/langs/bash"),
  shell: () => import("@shikijs/langs/shellscript"),
  diff: () => import("@shikijs/langs/diff"),
  hcl: () => import("@shikijs/langs/hcl"),
  toml: () => import("@shikijs/langs/toml"),
};

/** Canonical language name for a name or alias, or `null` when unsupported. */
export function normalizeLanguage(lang: string): SupportedLanguage | null {
  if (lang in BUNDLED_LANGS) return lang as SupportedLanguage;
  if (lang in LANGUAGE_ALIASES) return LANGUAGE_ALIASES[lang as LanguageAlias];
  return null;
}

/** A node of Shiki's HAST output. */
export type HastNode =
  | { readonly type: "root"; readonly children: ReadonlyArray<HastNode> }
  | {
      readonly type: "element";
      readonly tagName: string;
      readonly properties: Readonly<
        Record<
          string,
          string | number | boolean | ReadonlyArray<string | number> | null
        >
      >;
      readonly children: ReadonlyArray<HastNode>;
    }
  | { readonly type: "text"; readonly value: string };

const THEMES = { light: "github-light", dark: "vesper" } as const;
// The first tokenization compiles the grammar's regexes; on a busy machine it
// can pass Shiki's 500ms default limit and fall back to coarse tokens.
const TOKENIZE = { tokenizeTimeLimit: 0 } as const;

const createCore = async (
  engine: ShikiEngine,
  langs: ReadonlyArray<SupportedLanguage>,
) => {
  const { createHighlighterCore } = await import("shiki/core");
  const engineInstance =
    engine === "wasm"
      ? await import("shiki/engine/oniguruma").then((m) =>
          m.createOnigurumaEngine(import("shiki/wasm")),
        )
      : await import("shiki/engine/javascript").then((m) =>
          m.createJavaScriptRegexEngine(),
        );
  const [githubLight, vesper] = await Promise.all([
    import("@shikijs/themes/github-light"),
    import("@shikijs/themes/vesper"),
  ]);
  const langModules = await Promise.all(
    langs.map((lang) => BUNDLED_LANGS[lang]()),
  );
  return createHighlighterCore({
    themes: [githubLight.default, vesper.default],
    langs: langModules.map((m) => m.default) as never,
    engine: engineInstance,
  });
};

// One highlighter per engine, shared by every CodeHighlighted (React's
// ShikiProvider), loading languages as they are first asked for.
const cores = new Map<ShikiEngine, Promise<HighlighterCore>>();

const coreWith = async (engine: ShikiEngine, lang: SupportedLanguage) => {
  let core = cores.get(engine);
  if (!core) {
    core = createCore(engine, [lang]);
    cores.set(engine, core);
  }
  const highlighter = await core;
  if (!highlighter.getLoadedLanguages().includes(lang)) {
    await highlighter.loadLanguage(
      (await BUNDLED_LANGS[lang]()).default as never,
    );
  }
  return highlighter;
};

/**
 * Highlights code as HAST with Kumo's themes (`github-light`, `vesper` for
 * dark). Returns `null` for an unsupported language.
 */
export const highlightToHast = async (
  code: string,
  lang: string,
  engine: ShikiEngine = "javascript",
): Promise<HastNode | null> => {
  const normalized = normalizeLanguage(lang);
  if (!normalized) {
    console.warn(
      `[Kumo CodeHighlighted] Language "${lang}" is not supported. Rendering as plain text.`,
    );
    return null;
  }
  const highlighter = await coreWith(engine, normalized);
  return highlighter.codeToHast(code, {
    lang: normalized,
    themes: THEMES,
    ...TOKENIZE,
  }) as unknown as HastNode;
};

/** Highlights code and returns Shiki's HTML, as `@cloudflare/kumo/code/server`'s `highlightCode`. */
export const highlightCode = async (
  code: string,
  lang: SupportedLanguage,
  options: { readonly engine?: ShikiEngine } = {},
): Promise<string> => {
  const highlighter = await coreWith(options.engine ?? "javascript", lang);
  return highlighter.codeToHtml(code, { lang, themes: THEMES, ...TOKENIZE });
};
