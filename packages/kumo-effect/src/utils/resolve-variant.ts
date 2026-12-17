/**
 * Resolves a variant config from a variants map, falling back to a
 * known-good default when the key doesn't match. Same as
 * `@cloudflare/kumo`'s `resolveVariant`.
 */
export function resolveVariant<T extends Record<string, unknown>>(
  variants: T,
  key: string,
  fallback: keyof T & string,
): T[keyof T] {
  const config = (variants as Record<string, unknown>)[key] as
    | T[keyof T]
    | undefined;
  if (config !== undefined) return config;
  return variants[fallback];
}
