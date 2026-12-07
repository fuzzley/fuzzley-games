import { Injectable, computed } from "@angular/core";
import { WallDebugService } from "@fz/brick-wall/app/debug_service";
import {
  TUNED_NUMBERS,
  type TunedNumbers,
  staleCertificates,
  tunedPace,
  tunedRules,
} from "../../view/debug/debug_tuning";

/**
 * Holds what the debug menu sets: the numbers it tunes, the field's depth
 * over the room's and whether every level is open. It keeps none of them,
 * as they change the player's own game only, until the page loads again.
 *
 * The game reads it: the numbers as `rules()` and `pace()`, each change
 * heard through `tuning.onTune()`, the depth between rounds, every level
 * open in the Levels dialog, and `runOffRecord` for whether the run under
 * way keeps its records, telling it each run begun with `startRun()`; a
 * bug report's state sets the depth its round started on.
 */
@Injectable({ providedIn: "root" })
export class DebugService extends WallDebugService<TunedNumbers> {
  /** The rules' numbers a round is released on and the guide cast on, as the menu tunes them. */
  readonly rules = computed(() => tunedRules(this.tuning.tuning()));

  /** How fast a flight plays back, as the menu tunes it. */
  readonly pace = computed(() => tunedPace(this.tuning.tuning()));

  constructor() {
    super(TUNED_NUMBERS, staleCertificates);
  }
}
