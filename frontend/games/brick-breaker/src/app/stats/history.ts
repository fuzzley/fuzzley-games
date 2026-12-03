import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { ProgressService } from "./progress.service";
import { StarsService } from "./stars.service";
import { StatsService } from "./stats.service";

/**
 * Provides Brick Breaker's history, which the settings drawer's Clear history
 * empties: the levels cleared, then the stars, which read them, and the stats.
 *
 * The settings and the run under way are kept, as neither is a record.
 */
export function provideBrickBreakerHistory(): Provider {
  return provideGameHistory(
    "You'll lose your best scores, stars and unlocked levels.",
    ProgressService,
    StarsService,
    StatsService,
  );
}
