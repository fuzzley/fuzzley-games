import type { StyledElement } from "./canvas_insets";

/** The family a canvas writes in where the page names none. */
const FALLBACK_FAMILY = "sans-serif";

/**
 * Returns the font family an element takes from the page, as its own window
 * computes its style, for a canvas's text to be written in, since a canvas
 * writes in a family of its own: `sans-serif` where the computed style
 * names none, or in a document with no window.
 *
 * Reading a computed style can make the browser lay the page out again, so
 * it is read once, as what writes in it is made, not each frame.
 */
export function fontFamilyOf(element: StyledElement): string {
  const family =
    element.ownerDocument.defaultView
      ?.getComputedStyle(element)
      .getPropertyValue("font-family") ?? "";
  return family === "" ? FALLBACK_FAMILY : family;
}
