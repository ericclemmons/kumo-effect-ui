import { Duration, Effect, Schema } from "effect";
import { Command } from "effect/ui";

/**
 * Writes text to the clipboard and reports whether it worked. It runs inside
 * the click's listener, so the write keeps the click's user activation. Falls
 * back to `execCommand("copy")` where `navigator.clipboard` is missing.
 */
export const CopyText = Command.make(
  "kumo/CopyText",
  { args: { text: Schema.String } },
  ({ text }) =>
    Effect.tryPromise(async () => {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.clipboard?.writeText === "function"
      ) {
        await navigator.clipboard.writeText(text);
        return;
      }
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      const selection = document.getSelection();
      const previousRange = selection?.rangeCount
        ? selection.getRangeAt(0)
        : null;
      textarea.select();
      try {
        document.execCommand("copy");
      } finally {
        document.body.removeChild(textarea);
        if (previousRange) {
          selection?.removeAllRanges();
          selection?.addRange(previousRange);
        }
      }
    }).pipe(
      Effect.match({
        onSuccess: () => true,
        onFailure: (error) => {
          console.warn("Clipboard copy failed", error);
          return false;
        },
      }),
    ),
);

/** Waits `ms`, for resetting copy feedback. */
export const Wait = Command.make(
  "kumo/Wait",
  { args: { ms: Schema.Number } },
  ({ ms }) => Effect.sleep(Duration.millis(ms)),
);
