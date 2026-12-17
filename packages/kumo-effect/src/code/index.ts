/**
 * Shiki-powered syntax highlighting, separate from `@kumo-effect/kumo` so
 * consumers that don't need it don't load Shiki.
 */
export {
  CodeHighlighted,
  type CodeHighlightedProps,
} from "./code-highlighted.ts";
export {
  highlightCode,
  highlightToHast,
  normalizeLanguage,
  type HastNode,
} from "./highlighter.ts";
export {
  LANGUAGE_ALIASES,
  type BundledLanguage,
  type CodeHighlightedLabels,
  type CodeHighlightedVariant,
  type LanguageAlias,
  type LanguageInput,
  type ShikiEngine,
  type SupportedLanguage,
} from "./types.ts";
