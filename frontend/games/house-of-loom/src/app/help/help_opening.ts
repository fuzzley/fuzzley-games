import { type ViewContainerRef, inject } from "@angular/core";
import { type BarCardOpening, barCardOpening } from "../bar/bar_card_opening";
import { LOAD_HELP } from "./load_help";

/** What the announcer says when How to play couldn't be loaded. */
export const HELP_FAILED_WORDS =
  "How to play couldn't be loaded. Check your connection and try again.";

/**
 * Returns How to play's opening: loaded on demand as the bar first asks,
 * and dropped if the player leaves the bar while it loads
 * (`barCardOpening()`).
 *
 * Must be called in an injection context: the page's component, whose end
 * it watches.
 */
export function helpOpening(
  host: () => ViewContainerRef,
  bar: () => HTMLElement,
): BarCardOpening {
  return barCardOpening(
    { load: inject(LOAD_HELP), failedWords: HELP_FAILED_WORDS },
    host,
    bar,
  );
}
