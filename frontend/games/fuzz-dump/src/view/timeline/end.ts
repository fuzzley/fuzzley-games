// The end of a game: once the pile is at rest, each of its fuzzballs nods
// off, those nearest where the clumps come in first, 45 ms a square from
// there: it blinks, then sleeps, and the moment holds it asleep for good.
// Only faces change: nothing moves, and nothing fills the board.

import type { Square } from "@fz/core/grid";
import { nodOffMs } from "../../rules/beats/beats";
import { PINNED_TIMING } from "../../rules/timing";
import { COLUMNS, SKY_ROWS, type Tray } from "../../rules/tray/tray";
import type { Draft } from "./draft";

/** Where the clumps come in, from which the pile nods off: the rim, above the tray's middle, on the squares' grid. */
const ENTRY = { x: (COLUMNS - 1) / 2, y: SKY_ROWS };

/**
 * Returns how long after the pile is at rest the fuzzball on a square
 * starts to nod off: 45 ms for each square it lies from where the clumps
 * come in. A clump the game ended on, which stays in play, nods off by it
 * too.
 */
export function nodsOffAfterMs({ x, y }: Square): number {
  return Math.hypot(x - ENTRY.x, y - ENTRY.y) * PINNED_TIMING.nodOffSquareMs;
}

/**
 * Plays the end of a game into a draft from when the pile is at rest:
 * every fuzzball the moment keeps, and the rest where the tray, as the
 * moment found it or left it, has them, nods off.
 */
export function playEnd(draft: Draft, restMs: number, tray: Tray): void {
  const { blinkMs } = draft.feel.blink;
  const pile = new Set([...draft.everyTrack(), ...draft.trackEach(tray)]);
  for (const track of pile) {
    if (track.untilMs !== null) continue;
    const atMs = restMs + nodsOffAfterMs(track.at);
    draft.face(track, atMs, "blink");
    draft.face(track, atMs + blinkMs, "sleepy");
  }
  draft.holdAll();
  draft.endAt(restMs + nodOffMs());
}
