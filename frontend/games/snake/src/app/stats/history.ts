import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { StatsService } from "./stats.service";

/**
 * Provides Snake's history, which the settings drawer's Clear history empties:
 * its stats.
 *
 * The settings and the run under way are kept, as neither is a record.
 */
export function provideSnakeHistory(): Provider {
  return provideGameHistory(
    "You'll lose your best score at every speed.",
    StatsService,
  );
}
