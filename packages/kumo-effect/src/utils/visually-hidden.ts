// Base UI's `visuallyHidden` and `visuallyHiddenInput` styles, as React
// serializes them.
const base =
  "clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px";

/** For a hidden input without a `name`. */
export const visuallyHidden = `${base};margin:0;position:fixed;top:0;left:0`;

/** For a hidden input that submits a value. */
export const visuallyHiddenInput = `${base};margin:-1px;position:absolute`;
