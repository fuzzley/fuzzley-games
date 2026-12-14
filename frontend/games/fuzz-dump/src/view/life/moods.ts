import type { Shift } from "@fz/core/motion";
import type { FuzzballFace } from "@fz/style/fuzzball";
import type { ShownGame } from "../../rules/game/shown";
import type { PlayEvent } from "../../rules/play/events";
import type { Feel } from "../timeline/feel";
import type { PlayMs } from "../timeline/play_ms";

/** Describes how a fuzzball at rest looks of itself: its face, where it looks, and its fur. */
export interface Mood {
  readonly face: FuzzballFace;
  /** Where its eyes look, each way a share of the farthest they look, from -1 to 1. */
  readonly gaze: Readonly<Shift>;
  /** How far its fur stands on end, from 0 to 1, which its frame draws in its body's coat at rest or on end. */
  readonly lift: number;
}

/** Describes each fuzzball's mood, by its id. */
export type Moods = ReadonlyMap<number, Mood>;

/** Describes what the fuzzballs' life keeps of the past, which `remember()` writes as each event comes. */
export interface LifeMemory {
  /** When each fuzzball last woke, by its id. */
  readonly wokeAt: Map<number, PlayMs>;
  /** When the pile last shook, or null before the first shake. */
  shookAt: PlayMs | null;
}

/** A fuzzball at peace: at rest with the rest face, looking ahead, its fur flat. */
export const AT_PEACE: Mood = { face: "rest", gaze: { x: 0, y: 0 }, lift: 0 };

/** Returns a memory of no past, as a game begins. */
export function createMemory(): LifeMemory {
  return { wokeAt: new Map(), shookAt: null };
}

/**
 * Returns each fuzzball's mood in the tray, from the game, what the life
 * remembers, and the time of play.
 *
 * Stand-in (V3): every fuzzball at peace.
 */
export function moodsOf(
  game: ShownGame,
  _memory: LifeMemory,
  _now: PlayMs,
  _feel: Feel,
): Moods {
  const moods = new Map<number, Mood>();
  for (const cell of game.tray) {
    if (cell !== null) moods.set(cell.id, AT_PEACE);
  }
  return moods;
}

/**
 * Keeps in the memory what the life needs of an event.
 *
 * Stand-in (V3): it keeps nothing.
 */
export function remember(_memory: LifeMemory, _event: PlayEvent): void {
  // A stand-in keeps nothing.
}
