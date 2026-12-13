import { type ViewContainerRef, inject } from "@angular/core";
import { type BarCardOpening, barCardOpening } from "@fz/game-ui/bar_card";
import { coveringPage } from "../cover/page_cover";
import { LOAD_SETTINGS } from "./load_settings";

/** What the announcer says when the settings couldn't be loaded. */
export const SETTINGS_FAILED_WORDS =
  "Settings couldn't be loaded. Check your connection and try again.";

/**
 * Returns the settings' opening: the drawer and the Report a bug dialog it
 * opens, loaded on demand as the bar first asks, and dropped if the player
 * leaves the bar while they load (`barCardOpening()`). From the press, the
 * page counts as covered (`coveringPage()`), so a card the game raises by
 * itself waits for the drawer to close.
 *
 * Must be called in an injection context: the page's component, whose end
 * it watches.
 */
export function settingsOpening(
  host: () => ViewContainerRef,
  bar: () => HTMLElement,
): BarCardOpening {
  return coveringPage(
    barCardOpening(
      { load: inject(LOAD_SETTINGS), failedWords: SETTINGS_FAILED_WORDS },
      host,
      bar,
    ),
  );
}
