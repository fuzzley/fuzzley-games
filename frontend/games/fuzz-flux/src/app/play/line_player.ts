// Debug-menu automatic move playback: steps through a certificate or replay
// line one move per board rest, dropping the line whenever the player takes
// over, a move is refused, or another run starts.

import type { LevelInPlay, Move } from "../../rules/run/saved_game";

/**
 * Steps through a queued line of moves one move per board rest, stopping
 * whenever the player picks up a fuzzball, the level in play changes
 * externally, a move is refused, or the line finishes.
 */
export class LinePlayer {
  /** The moves still to make and the level in play the last left, or null. */
  private line: {
    readonly moves: readonly Move[];
    readonly on: LevelInPlay;
  } | null = null;

  /** Queues a line of moves to play on a level in play, replacing any previous line. */
  start(moves: readonly Move[], on: LevelInPlay): void {
    this.line = { moves, on };
  }

  /**
   * Makes the next queued move if one is pending, the level in play is still
   * the one expected, and no fuzzball is held; otherwise drops the line.
   */
  step(
    current: LevelInPlay,
    held: boolean,
    playMove: (move: Move) => LevelInPlay,
  ): void {
    const line = this.line;
    if (line === null) return;
    const [next, ...moves] = line.moves;
    if (next === undefined || line.on !== current || held) {
      this.line = null;
      return;
    }
    const after = playMove(next);
    this.line = after === line.on ? null : { moves, on: after };
  }
}
