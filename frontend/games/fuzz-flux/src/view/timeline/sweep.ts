// A gust's sweep: its sound, and its lines of wind crossing the board the
// way the wind now blows. It goes with the first fall the new way: as the
// wind turns, where the turn lets anything fall, and otherwise as the next
// move that lets anything fall hops off. A turn on a full board lets
// nothing fall, so its sweep comes with the move it changes.

import type { Gust, MoveRecord, Wave } from "../../rules/move/record";
import type { AfterPlay, GustEvent } from "./after_waves";
import { gustLines } from "./events/gust";
import { gustSound } from "./events/gust_sound";
import type { Part } from "./part";

/** Each event a gust's sweep plays by, its sound's first. */
const SWEEP_EVENTS: readonly GustEvent[] = [gustSound, gustLines];

/** Returns the parts of a gust's sweep from a moment, on the board as it stands then. */
export function sweepOf(gust: Gust, play: AfterPlay): readonly Part[] {
  return SWEEP_EVENTS.flatMap((event) => event(gust, play));
}

/** Returns whether a gust's sweep plays as the wind turns: where the turn lets anything fall. */
export function sweepsAtTurn(gust: Gust): boolean {
  return gust.waves.some(letsFall);
}

/** Returns the wave of a move that plays the sweep of a gust owed as it starts, the first that lets anything fall, or none where no gust is owed or no wave lets anything fall. */
export function sweepingWave(
  waves: readonly Wave[],
  owed: Gust | null,
): Wave | undefined {
  return owed === null ? undefined : waves.find(letsFall);
}

/**
 * Returns the gust whose sweep a move leaves owed, from the one owed as it
 * started: the gust it turns the wind with, where that turn lets nothing
 * fall; none where the turn lets anything fall, or, turning no wind, the
 * move plays the one owed; and else the one owed still, as after a swap
 * refused.
 */
export function gustOwedAfter(
  { gust, waves }: MoveRecord,
  owed: Gust | null,
): Gust | null {
  if (gust !== null) return sweepsAtTurn(gust) ? null : gust;
  return sweepingWave(waves, owed) === undefined ? owed : null;
}

/** Returns whether a wave lets anything fall. */
function letsFall(wave: Wave): boolean {
  return wave.falls.length > 0;
}
