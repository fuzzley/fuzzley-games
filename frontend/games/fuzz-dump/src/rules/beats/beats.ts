// How long the pile is busy after a rest or a shake, and when each part of
// that moment happens, from its start, in steps, which are milliseconds.
// The clock keeps the pile busy until the moment is over, and the view
// places its tracks by the same beats, so what is drawn and what is played
// end together.

import type { RestRecord, ShakeRecord } from "../game/records";

/** Describes when each part of a wave happens, from the start of the moment it is part of. */
export interface WaveBeats {
  /** When static starts to run along its full rows. */
  readonly startMs: number;
  /** When its rows' fuzzballs hop off. */
  readonly clearMs: number;
  /** When what it cut loose starts to fall. */
  readonly fallMs: number;
  /** When the last of what fell has landed. */
  readonly landMs: number;
}

/** Describes when each part of a record's moment happens, from its start; the view places its tracks by it. */
export interface Beats {
  /** Each wave's beats, in the record's order: a shake's rows, where they fill, are one wave. */
  readonly waves: readonly WaveBeats[];
  /** When the pile is at rest again, and the next clump may come down. */
  readonly readyAfterMs: number;
}

/**
 * Returns the beats of a clump's rest or a shake, each number they read in
 * `PINNED_TIMING`.
 *
 * Stand-in (R1): every wave, and the moment, over as it starts.
 */
export function beatsOf(record: RestRecord | ShakeRecord): Beats {
  // A shake's rows, where any fill, clear as one wave.
  const waves =
    "waves" in record ? record.waves.length : Math.min(record.rows.length, 1);
  return {
    waves: Array.from({ length: waves }, () => AT_ONCE),
    readyAfterMs: 0,
  };
}

/** A wave over as it starts. */
const AT_ONCE: WaveBeats = { startMs: 0, clearMs: 0, fallMs: 0, landMs: 0 };
