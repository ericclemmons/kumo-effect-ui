import type { Html } from "effect/ui/html";

export interface Shortcut {
  readonly keys: ReadonlyArray<string>;
  readonly description: string;
}

/** Port of `KeyboardShortcuts.astro`. */
export const KeyboardShortcuts = <M>(
  h: Html.H<M>,
  { shortcuts }: { readonly shortcuts: ReadonlyArray<Shortcut> },
) =>
  h.div
    .class("my-4 space-y-2")
    .children(
      ...shortcuts.map(({ keys, description }) =>
        h.div
          .class("flex items-center gap-3")
          .children(
            h.span
              .class("flex items-center gap-1")
              .children(
                ...keys.flatMap((key, i) => [
                  h.kbd
                    .class(
                      "inline-flex items-center justify-center rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5 text-xs font-medium min-w-[1.5rem]",
                    )
                    .children(key),
                  i < keys.length - 1 &&
                    h.span.class("text-kumo-subtle text-xs").children("+"),
                ]),
              ),
            h.span.class("text-kumo-subtle").children(description),
          ),
      ),
    );
