import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from "@angular/core";
import { THEME_COLOR_ROLE } from "@fz/ui/theme";
import { provideHouseOfLoomBugReports } from "./bug_report/house_of_loom_bug_reports";
import { provideHouseOfLoomHistory } from "./play/history";
import { SavedGameService } from "./play/saved_game.service";

/**
 * Returns what the game starts with, beside the browser's error listeners:
 * the toolbar's color, Report a bug, Clear history and the saved game
 * taken up.
 *
 * `main.ts` starts the game with it, and the page's specs render with it,
 * so one that falls out of it fails a spec.
 */
export function provideHouseOfLoom(): EnvironmentProviders {
  return makeEnvironmentProviders([
    // The browser's toolbar takes the page's color: on a phone the bar
    // stands at the bottom, and the page runs to the top.
    { provide: THEME_COLOR_ROLE, useValue: "page" },
    // The settings drawer offers Report a bug where a game provides this.
    provideHouseOfLoomBugReports(),
    // The settings drawer offers Clear history, which begins a new game.
    provideHouseOfLoomHistory(),
    // Takes up the saved game before anything asks for the game.
    provideAppInitializer(() => {
      inject(SavedGameService);
    }),
  ]);
}
