/**
 * Narrows `Button(h, …)` to its element. Button returns a Tooltip only when
 * given a `title`, so an untitled button is always the element, which a
 * DropdownMenu trigger's `render` and `.onMount` need.
 */
export const untitled = <B>(button: B) =>
  button as Extract<B, { onMount: unknown }>;
