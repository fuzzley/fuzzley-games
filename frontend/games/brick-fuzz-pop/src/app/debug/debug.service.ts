import { Injectable } from "@angular/core";
import { WallDebugService } from "@fz/brick-wall/app/debug_service";
import {
  TUNED_NUMBERS,
  type TunedNumbers,
  staleCertificates,
} from "../../view/debug/debug_tuning";

/**
 * Holds what the debug menu sets: the numbers it tunes, the field's depth
 * over the room's and whether every level is open. It keeps none of them,
 * as they change the player's own game only, until the page loads again.
 *
 * The game reads it: the numbers through `paceOf()` and `rulesOf()`, each
 * change heard through `tuning.onTune()`, the depth between rounds, every
 * level open in the Levels dialog, and `runOffRecord` for whether the run
 * under way keeps its records, telling it each run begun with
 * `startRun()`.
 */
@Injectable({ providedIn: "root" })
export class DebugService extends WallDebugService<TunedNumbers> {
  constructor() {
    super(TUNED_NUMBERS, staleCertificates);
  }
}
