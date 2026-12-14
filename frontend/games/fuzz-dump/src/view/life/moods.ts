// The pile's life (C6): each fuzzball's face, where it looks and how it
// stands, worked out from the game, what the life remembers and the time
// alone, so the same moment always looks the same. The eyes follow the game,
// never the pointer.

import type { Shift } from "@fz/core/motion";
import type { FuzzballFace } from "@fz/style/fuzzball";
import { squaresOf } from "../../rules/clumps/clump";
import type { ShownGame } from "../../rules/game/shown";
import type { PlayEvent } from "../../rules/play/events";
import { clumpFuzzballId } from "../board/frame";
import type { Feel } from "../timeline/feel";
import type { PlayMs } from "../timeline/play_ms";
import { type LifeFeel, PINNED_LIFE_FEEL } from "./life_feel";

/** Describes how a fuzzball looks of itself: its face, where it looks, and its fur. */
export interface Mood {
  readonly face: FuzzballFace;
  /** Where its eyes look, each way a share of the farthest they look, from -1 to 1. */
  readonly gaze: Readonly<Shift>;
  /** How far its fur stands on end, from 0 to 1, which its frame draws in its body's coat at rest or on end. */
  readonly lift: number;
}

/** Describes each fuzzball's mood, by its id. */
export type Moods = ReadonlyMap<number, Mood>;

/** Describes the clump in play's last move: the way it went, left (-1) or right (1), and when it was heard. */
export interface Glance {
  readonly way: -1 | 1;
  readonly at: PlayMs;
}

/** Describes what the fuzzballs' life keeps of the past, which `remember()` writes as each event comes. */
export interface LifeMemory {
  /** When each fuzzball last woke, by its id. */
  readonly wokeAt: Map<number, PlayMs>;
  /** When the pile last shook, or null before the first shake. */
  shookAt: PlayMs | null;
  /** The clump in play's last move, or null where it has made none since it came in. */
  glance: Glance | null;
}

/** A fuzzball at peace: at rest with the rest face, looking ahead, its fur flat. */
export const AT_PEACE: Mood = { face: "rest", gaze: { x: 0, y: 0 }, lift: 0 };

/** Returns a memory of no past, as a game begins. */
export function createMemory(): LifeMemory {
  return { wokeAt: new Map(), shookAt: null, glance: null };
}

/**
 * Returns each fuzzball's mood, from the game, what the life remembers, the
 * time of play, and the view's and the life's feels: those in the tray by
 * their ids, and those of the clump in play by `clumpFuzzballId()` of their
 * places among its shape's cells.
 *
 * Stand-in (V3): every fuzzball in the tray at peace.
 */
export function moodsOf(
  game: ShownGame,
  memory: LifeMemory,
  now: PlayMs,
  _feel: Feel,
  life: LifeFeel = PINNED_LIFE_FEEL,
): Moods {
  const moods = new Map<number, Mood>();
  for (const cell of game.tray) {
    if (cell !== null) moods.set(cell.id, AT_PEACE);
  }
  if (game.clump !== null) {
    const falling = fallingMood(memory, now, life);
    squaresOf(game.clump).forEach((_, place) => {
      moods.set(clumpFuzzballId(place), falling);
    });
  }
  return moods;
}

/**
 * Keeps in the memory what the life needs of an event, heard at a time of
 * play: a move by the time it was heard, so without one it keeps no glance.
 *
 * Stand-in (V3): it keeps the clump's moves alone, nothing of a rest or a
 * shake.
 */
export function remember(
  memory: LifeMemory,
  event: PlayEvent,
  now?: PlayMs,
): void {
  switch (event.type) {
    case "arrived":
      memory.glance = null;
      return;
    case "moved":
      if (now !== undefined) memory.glance = { way: event.by, at: now };
      return;
    case "turned":
    case "refused":
    case "stepped":
    case "rested":
    case "shook":
    case "pocketed":
    case "meterFull":
    case "level":
    case "nearRim":
    case "over":
      return;
  }
}

/** Returns how the clump in play looks as it falls: down, and the way it last moved while its glance lasts. */
function fallingMood(memory: LifeMemory, now: PlayMs, life: LifeFeel): Mood {
  const { glance } = memory;
  const aside =
    glance !== null && now - glance.at < life.glanceMs
      ? glance.way * life.glance
      : 0;
  return { face: "rest", gaze: { x: aside, y: 1 }, lift: 0 };
}
