import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { ProgressService } from "./progress.service";
import { RecordsService } from "./records.service";

/**
 * Provides Fuzz Flux's history, which the settings drawer's Clear history
 * empties: the levels cleared and each level's record.
 *
 * The settings and the game under way are kept, as neither is a record.
 */
export function provideFuzzFluxHistory(): Provider {
  return provideGameHistory(
    "You'll lose your stars and unlocked levels.",
    ProgressService,
    RecordsService,
  );
}
