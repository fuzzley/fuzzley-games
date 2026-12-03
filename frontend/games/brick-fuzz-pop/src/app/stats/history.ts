import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { ProgressService } from "./progress.service";
import { StatsService } from "./stats.service";

/**
 * Provides Brick Fuzz Pop's history, which the settings drawer's Clear history
 * empties: the levels cleared and the records.
 *
 * The settings and the run under way are kept, as neither is a record.
 */
export function provideHistory(): Provider {
  return provideGameHistory(
    "You'll lose your best scores, stars and unlocked levels.",
    ProgressService,
    StatsService,
  );
}
