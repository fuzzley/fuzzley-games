import { type ViewContainerRef, inject } from "@angular/core";
import { type BarCardOpening, barCardOpening } from "../bar/bar_card_opening";
import { LOAD_LOOKS } from "./load_looks";

/** What the announcer says where Looks couldn't be loaded. */
export const LOOKS_FAILED_WORDS =
  "Looks couldn't be loaded. Check your connection and try again.";

/**
 * Returns Looks' opening, as the top panel asks: loaded on demand the
 * first time, a chunk of its own, and dropped if the player leaves the
 * panel while it loads, as a card the bar opens is dropped as the player
 * leaves the bar (`barCardOpening()`), the panel in the bar's place.
 *
 * Picture is in the panel, so the page drops the opening as Picture is
 * pressed (`drop`), and Looks never opens with Your picture.
 *
 * Must be called in an injection context: the page's component, whose end
 * it watches.
 */
export function looksOpening(
  host: () => ViewContainerRef,
  panel: () => HTMLElement,
): BarCardOpening {
  return barCardOpening(
    { load: inject(LOAD_LOOKS), failedWords: LOOKS_FAILED_WORDS },
    host,
    panel,
  );
}
