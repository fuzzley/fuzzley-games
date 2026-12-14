// What a clump's rest and a shake did to the tray, kept as records for the
// view to play out and the shell to say: each fuzzball by its id and place
// (C18), never a picture of the tray.

import type { Fall, Placed } from "../tray/tray";

/** Describes one wave of a rest's chain: the rows that cleared at once, what they cut loose, and what the game gave for it. */
export interface Wave {
  /** The rows that cleared, top first. */
  readonly rows: readonly number[];
  /** Each fuzzball of those rows, as it stood. */
  readonly cleared: readonly Placed[];
  /** What fell once the rows had cleared, each group that fell together. */
  readonly falls: readonly Fall[];
  /** The points the wave scored. */
  readonly score: number;
  /** The static the wave added to the meter. */
  readonly static: number;
}

/** Describes what happened as a clump came to rest. */
export interface RestRecord {
  /** The clump's fuzzballs, each with the id it took, where it came to rest. */
  readonly placed: readonly Placed[];
  /** How many rows the player dropped it, 0 for a clump that fell by itself. */
  readonly dropped: number;
  /** Each wave of the chain it set off, in order, none where no row filled. */
  readonly waves: readonly Wave[];
  /** The level before it came to rest. */
  readonly levelBefore: number;
  /** The level the rows it cleared have reached. */
  readonly levelAfter: number;
  /** Whether the game ended with it, the next clump finding no room. */
  readonly over: boolean;
}

/** Describes what a shake did. */
export interface ShakeRecord {
  /** Each fuzzball that tumbled straight down, one to a fall. */
  readonly falls: readonly Fall[];
  /** The rows that filled once the pile had tumbled, top first. */
  readonly rows: readonly number[];
  /** Each fuzzball of those rows, as it stood. */
  readonly cleared: readonly Placed[];
  /** What fell once the rows had cleared. */
  readonly settle: readonly Fall[];
  /** The points the shake scored. */
  readonly score: number;
  /** How many holes the pile held before the shake. */
  readonly holesBefore: number;
}
