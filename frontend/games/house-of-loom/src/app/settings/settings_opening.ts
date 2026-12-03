import { type ViewContainerRef, inject } from "@angular/core";
import { type BarCardOpening, barCardOpening } from "../bar/bar_card_opening";
import { LOAD_SETTINGS } from "./load_settings";

/** What the announcer says when the settings couldn't be loaded. */
export const SETTINGS_FAILED_WORDS =
  "Settings couldn't be loaded. Check your connection and try again.";

/**
 * Returns the settings' opening: the drawer and the Report a bug dialog it
 * opens, loaded on demand as the bar first asks, and dropped if the player
 * leaves the bar while they load (`barCardOpening()`).
 *
 * Must be called in an injection context: the page's component, whose end
 * it watches.
 */
export function settingsOpening(
  host: () => ViewContainerRef,
  bar: () => HTMLElement,
): BarCardOpening {
  return barCardOpening(
    { load: inject(LOAD_SETTINGS), failedWords: SETTINGS_FAILED_WORDS },
    host,
    bar,
  );
}
