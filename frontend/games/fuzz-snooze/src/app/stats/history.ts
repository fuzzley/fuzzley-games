import type { Provider } from "@angular/core";
import { provideGameHistory } from "@fz/game-ui/history";
import { RecordsService } from "./records.service";

/**
 * Provides Fuzz Snooze's history, which the settings drawer's Clear history
 * empties: its records.
 *
 * The settings and the game under way are kept, as neither is a record.
 */
export function provideFuzzSnoozeHistory(): Provider {
  return provideGameHistory(
    "You'll lose your best score at both speeds.",
    RecordsService,
  );
}
