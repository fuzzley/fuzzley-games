import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { RecentGamesService } from "../service/recent_games.service";

/**
 * Provides the Solitaire Collection's history, which the settings drawer's
 * Clear history empties: the games played recently.
 *
 * The game on the table, the rules chosen and the settings are kept, as
 * none is a record.
 */
export function provideSolitaireHistory(): Provider {
  return provideGameHistory(
    "You'll lose your list of recent games.",
    RecentGamesService,
  );
}
