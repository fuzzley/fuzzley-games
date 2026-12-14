import { Injectable, type Signal, computed } from "@angular/core";
import { keysOf, pick } from "@fz/core/records";
import { type Tuning, createTuning } from "@fz/game-ui/debug_menu";
import { PINNED_TIMING, type Timing } from "../../rules/timing";
import {
  FEEL_DESIGN,
  TIMING_DESIGN,
  TUNED_DESIGN,
  type TunedNumbers,
  feelOf,
  lifeOf,
  timingOf,
  touchOf,
} from "../../view/debug/tuned_numbers";
import { TOUCH_FEEL, type TouchFeel } from "../../view/input/touch";
import { type LifeFeel, PINNED_LIFE_FEEL } from "../../view/life/life_feel";
import { type Feel, PINNED_FEEL } from "../../view/timeline/feel";

/**
 * Holds the numbers the game plays by (C9): the pinned records, until the
 * debug menu tunes copies of them, which it keeps nowhere, so they change
 * the player's own game only, until the page loads again. Nothing here
 * writes a pinned record.
 *
 * Each record is a signal, the pinned record itself while none of its own
 * numbers is tuned off it, and a new one only as they change. It is for
 * the play to read `timing()` in place of `PINNED_TIMING`, the rules'
 * beats and the view's timelines alike, so that a beat tuned moves the
 * busy pile and the motion together, and for the scene to read the others
 * in place of theirs, each as a frame needs it.
 */
@Injectable({ providedIn: "root" })
export class TuningService {
  /** The numbers the debug menu tunes, the pinned ones until it tunes them. */
  readonly tuning: Tuning<TunedNumbers> = createTuning(TUNED_DESIGN);

  /** The clock's numbers in use, the beats' among them. */
  readonly timing: Signal<Timing> = this.recordOf(
    TIMING_DESIGN,
    timingOf,
    PINNED_TIMING,
  );

  /** The view's feel in use, before Less motion (`feelFor()`). */
  readonly feel: Signal<Feel> = this.recordOf(FEEL_DESIGN, feelOf, PINNED_FEEL);

  /** The numbers a finger on the board is read by. */
  readonly touch: Signal<TouchFeel> = this.recordOf(
    TOUCH_FEEL,
    touchOf,
    TOUCH_FEEL,
  );

  /** The numbers of the fuzzballs' life in use. */
  readonly life: Signal<LifeFeel> = this.recordOf(
    PINNED_LIFE_FEEL,
    lifeOf,
    PINNED_LIFE_FEEL,
  );

  /**
   * Returns a record in use, made from a group of the numbers: the pinned
   * one while each is at its design, or else one made from them as tuned,
   * made again only as one of them changes.
   */
  private recordOf<K extends keyof TunedNumbers, R>(
    design: Pick<TunedNumbers, K>,
    make: (group: Pick<TunedNumbers, K>) => R,
    pinned: R,
  ): Signal<R> {
    const keys = keysOf(design);
    const group = computed(() => pick(this.tuning.tuning(), keys), {
      equal: (was, is) => keys.every((key) => was[key] === is[key]),
    });
    return computed(() => {
      const tuned = group();
      return keys.every((key) => tuned[key] === design[key])
        ? pinned
        : make(tuned);
    });
  }
}
