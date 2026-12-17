import type { Html } from "effect/ui/html";
import { cn } from "../../utils/cn.ts";
import { resolveVariant } from "../../utils/resolve-variant.ts";

/** Code language variant definitions. */
export const KUMO_CODE_VARIANTS = {
  lang: {
    ts: { classes: "", description: "TypeScript code" },
    tsx: { classes: "", description: "TypeScript JSX code" },
    jsonc: { classes: "", description: "JSON with comments" },
    bash: { classes: "", description: "Shell/Bash commands" },
    css: { classes: "", description: "CSS styles" },
  },
} as const;

export const KUMO_CODE_DEFAULT_VARIANTS = { lang: "ts" } as const;

/** Styling metadata for Code (for AI/Figma plugin consumption). */
export const KUMO_CODE_STYLING = {
  baseTokens: ["text-kumo-subtle"],
  typography: {
    fontFamily: "font-mono",
    fontSize: "text-sm",
    lineHeight: "leading-[20px]",
  },
  dimensions: { margin: "m-0", padding: "p-0", width: "w-auto" },
  appearance: {
    borderRadius: "rounded-none",
    border: "border-none",
    background: "bg-transparent",
  },
} as const;

/** Styling metadata for CodeBlock (for AI/Figma plugin consumption). */
export const KUMO_CODEBLOCK_STYLING = {
  baseTokens: ["bg-kumo-base", "border-kumo-fill"],
  container: {
    minWidth: "min-w-0",
    borderRadius: "rounded-md",
    border: "border border-kumo-fill",
    background: "bg-kumo-base",
  },
  innerPadding: "[&>pre]:p-2.5",
  dimensions: { borderRadius: 6, padding: 10 },
} as const;

export type KumoCodeLang = keyof typeof KUMO_CODE_VARIANTS.lang;
export type CodeLang = KumoCodeLang;
/** @deprecated Use CodeLang instead */
export type BundledLanguage = CodeLang;

export interface KumoCodeVariantsProps {
  /** @default "ts" */
  readonly lang?: KumoCodeLang | undefined;
}

export function codeVariants({
  lang = KUMO_CODE_DEFAULT_VARIANTS.lang,
}: KumoCodeVariantsProps = {}) {
  return cn(
    "m-0 w-auto rounded-none border-none bg-transparent p-0 font-mono text-sm leading-[20px] text-kumo-subtle",
    resolveVariant(
      KUMO_CODE_VARIANTS.lang,
      lang,
      KUMO_CODE_DEFAULT_VARIANTS.lang,
    ).classes,
  );
}

export interface CodeProps extends KumoCodeVariantsProps {
  readonly code: string;
  /** Template values for `{{key}}` interpolation (unused by the plain renderer, as in Kumo). */
  readonly values?:
    | Readonly<
        Record<string, { readonly value: string; readonly highlight?: boolean }>
      >
    | undefined;
  readonly className?: string | undefined;
  readonly style?: Html.Style | undefined;
}

/** @deprecated Use `CodeHighlighted` from `@kumo-effect/kumo/code`. Plain code without highlighting. */
const CodeComponent = <M>(h: Html.H<M>, props: CodeProps) => {
  const el = h.pre.class(
    cn(codeVariants({ lang: props.lang }), props.className),
  );
  return (props.style ? el.style(props.style) : el).children(props.code);
};

export interface CodeBlockProps {
  readonly code: string;
  readonly lang?: CodeLang | undefined;
}

/** @deprecated Use `CodeHighlighted` from `@kumo-effect/kumo/code`. Code inside a bordered container. */
export const CodeBlock = <M>(h: Html.H<M>, props: CodeBlockProps) =>
  h.div
    .class(
      "min-w-0 rounded-md border border-kumo-fill bg-kumo-base [&>pre]:p-2.5!",
    )
    .children(CodeComponent(h, { lang: props.lang, code: props.code }));

/** @deprecated Use `CodeHighlighted` from `@kumo-effect/kumo/code`. */
export const Code = Object.assign(CodeComponent, { Block: CodeBlock });
