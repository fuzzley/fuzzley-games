import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { RecordsService } from "./records.service";

/**
 * Provides Fuzz Dump's history, which the settings drawer's Clear history
 * empties: the best, the relaxed best and the games played.
 *
 * The settings and the game under way are kept, as neither is a record.
 */
export function provideFuzzDumpHistory(): Provider {
  return provideGameHistory(
    "You'll lose your best and your relaxed best.",
    RecordsService,
  );
}
