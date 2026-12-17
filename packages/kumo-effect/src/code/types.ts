/** Languages `@kumo-effect/kumo/code` can load, as in `@cloudflare/kumo/code`. */
export type SupportedLanguage =
  | "javascript"
  | "typescript"
  | "jsx"
  | "tsx"
  | "json"
  | "jsonc"
  | "html"
  | "css"
  | "python"
  | "yaml"
  | "markdown"
  | "graphql"
  | "sql"
  | "bash"
  | "shell"
  | "diff"
  | "hcl"
  | "toml";

/** @deprecated Use `SupportedLanguage`. */
export type BundledLanguage = SupportedLanguage;

export const LANGUAGE_ALIASES = {
  js: "javascript",
  cjs: "javascript",
  mjs: "javascript",
  ts: "typescript",
  cts: "typescript",
  mts: "typescript",
  sh: "bash",
  zsh: "bash",
  yml: "yaml",
  py: "python",
  md: "markdown",
  gql: "graphql",
} as const satisfies Record<string, SupportedLanguage>;

export type LanguageAlias = keyof typeof LANGUAGE_ALIASES;
export type LanguageInput = SupportedLanguage | LanguageAlias;
export type ShikiEngine = "javascript" | "wasm";
export type CodeHighlightedVariant = "default" | "plain";

export interface CodeHighlightedLabels {
  /** @default "Copy" */
  readonly copy?: string | undefined;
  /** @default "Copied!" */
  readonly copied?: string | undefined;
}
