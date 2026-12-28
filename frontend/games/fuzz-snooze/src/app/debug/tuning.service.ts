import { Injectable, type Signal, computed } from "@angular/core";
import { keysOf, pick } from "@fz/core/records";
import { createTuning } from "@fz/game-ui/debug_menu";
import { PINNED_TUNING, type Tuning } from "../../rules/tuning";
import {
  TUNED_DESIGN,
  type TunedNumbers,
} from "../../view/debug/tuned_numbers";
import { type Feel, PINNED_FEEL } from "../../view/feel";

/**
 * Holds the numbers the game plays by: the pinned ones, until the debug menu
 * tunes copies of them, which it keeps nowhere, so they change the player's
 * own game only, until the page loads again.
 */
@Injectable({ providedIn: "root" })
export class TuningService {
  /** The numbers the debug menu tunes, the rules' and the feel's in one record. */
  readonly numbers = createTuning(TUNED_DESIGN);

  /** The rules' numbers in use, at Normal: a new record only as one of them changes. */
  readonly rules: Signal<Tuning> = this.recordOf(PINNED_TUNING);

  /** The feel's numbers in use, before Less motion: a new record only as one of them changes. */
  readonly feel: Signal<Feel> = this.recordOf(PINNED_FEEL);

  /** Returns a pinned record's numbers as they are in use. */
  private recordOf<K extends keyof TunedNumbers>(
    pinned: Pick<TunedNumbers, K>,
  ): Signal<Pick<TunedNumbers, K>> {
    const ids = keysOf(pinned);
    return computed(() => pick(this.numbers.tuning(), ids), {
      equal: (was, is) => ids.every((id) => was[id] === is[id]),
    });
  }
}
