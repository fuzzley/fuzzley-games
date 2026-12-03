// Going back while a card the player asked for loads: at Esc, or any other
// key or a press outside what asked for it, the bar or House, but those
// that only move along the page, as Close would.

import { DOCUMENT, DestroyRef, inject } from "@angular/core";

/**
 * The keys that move along the page or only modify another, which leave a
 * card's opening, while the card loads, be wherever they are pressed.
 */
export const PASSING_KEYS: ReadonlySet<string> = new Set([
  "Tab",
  "Shift",
  "Control",
  "Alt",
  "Meta",
]);

/**
 * Has Esc, or another key or a press outside what asked for a card, go back
 * while the card loads, as Close would, so a slow connection never leaves
 * the page refusing every tap.
 *
 * `asker` is what asked for the card, the bar or House: a key or a press
 * inside it leaves the card loading. `goBack` is called at each other key
 * or press, and goes back only while its card loads. Must be called in an injection context, whose end
 * stops the listening.
 */
export function goBackWhileLoading(
  asker: () => HTMLElement,
  goBack: () => void,
): void {
  const goBackOutsideAsker = ({ target }: Event): void => {
    if (target instanceof Node && asker().contains(target)) return;
    goBack();
  };

  const gone = new AbortController();
  inject(DestroyRef).onDestroy(() => {
    gone.abort();
  });
  const page = inject(DOCUMENT);
  // Heard on their way down, so the key or the press then plays where the
  // player went back to.
  page.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        goBack();
      } else if (!PASSING_KEYS.has(event.key)) {
        goBackOutsideAsker(event);
      }
    },
    { capture: true, signal: gone.signal },
  );
  page.addEventListener("pointerdown", goBackOutsideAsker, {
    capture: true,
    signal: gone.signal,
  });
}
