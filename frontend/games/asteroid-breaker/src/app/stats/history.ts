import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { ProgressService } from "./progress.service";
import { StatsService } from "./stats.service";

/**
 * Provides Asteroid Breaker's history, which the settings drawer's Clear
 * history empties: the sectors reached and the records.
 *
 * The settings and the run under way are kept, as neither is a record.
 */
export function provideAsteroidBreakerHistory(): Provider {
  return provideGameHistory(
    "You'll lose your best scores and unlocked sectors.",
    ProgressService,
    StatsService,
  );
}
