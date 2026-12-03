import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { StatsService } from "./stats.service";

/**
 * Provides Minesweeper's history, which the settings drawer's Clear history
 * empties: its stats.
 *
 * The settings and the game under way are kept, as neither is a record.
 */
export function provideMinesweeperHistory(): Provider {
  return provideGameHistory(
    "You'll lose your best times and games won.",
    StatsService,
  );
}
