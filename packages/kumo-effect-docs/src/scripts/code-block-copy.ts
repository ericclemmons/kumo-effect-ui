// BaseLayout.astro's code-block copy handler, delegated once for the
// document. CodeBlock renders the button, so nothing needs wrapping.
const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();

document.addEventListener("click", async (event) => {
  const btn = (event.target as Element).closest?.(".code-block-copy-btn");
  if (!btn) return;
  const pre = btn.closest(".code-block")?.querySelector("pre");
  if (!pre) return;

  const existingTimer = timers.get(btn);
  if (existingTimer) clearTimeout(existingTimer);

  // Optimistic, rolled back on failure.
  btn.setAttribute("data-copied", "");
  btn.setAttribute("aria-label", "Copied!");
  try {
    await navigator.clipboard.writeText(pre.textContent || "");
  } catch {
    btn.removeAttribute("data-copied");
    btn.setAttribute("aria-label", "Copy code to clipboard");
    return;
  }

  timers.set(
    btn,
    setTimeout(() => {
      btn.removeAttribute("data-copied");
      btn.setAttribute("aria-label", "Copy code to clipboard");
      timers.delete(btn);
    }, 1500),
  );
});
