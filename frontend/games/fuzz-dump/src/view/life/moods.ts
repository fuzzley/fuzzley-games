// The pile's life (C6): each fuzzball's face, where it looks and how it
// stands, worked out from the game, what the life remembers and the time
// alone, so the same moment always looks the same. The eyes follow the game,
// never the pointer.

import { type Square, squareOf } from "@fz/core/grid";
import type { Shift } from "@fz/core/motion";
import { squaresOf } from "../../rules/clumps/clump";
import type { ShownGame } from "../../rules/game/shown";
import type { PlayEvent } from "../../rules/play/events";
import { landingOf } from "../../rules/tray/landing";
import { COLUMNS } from "../../rules/tray/tray";
import type { Eyes } from "../art/frame_names";
import { clumpFuzzballId } from "../board/frame";
import type { Feel } from "../timeline/feel";
import { type PlayMs, playMsAtStep, playMsOf } from "../timeline/play_ms";
import { type LifeFeel, PINNED_LIFE_FEEL } from "./life_feel";
import { type PileSight, sightOf } from "./pile_sight";

/** Describes how a fuzzball looks of itself: its face, where it looks, its fur, and how it stands. */
export interface Mood {
  /** Its face, or worry, the game's own look of the eyes. */
  readonly face: Eyes;
  /** Where its eyes look, each way a share of the farthest they look, from -1 to 1. */
  readonly gaze: Readonly<Shift>;
  /** How far its fur stands on end, from 0 to 1, which its frame draws in its body's coat at rest or on end. */
  readonly lift: number;
  /** How much taller it stands, as a share of its height, its foot where it rests. */
  readonly stretch: number;
  /** How far it rises off where it rests, in squares. */
  readonly rise: number;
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
  /** When the pile is at rest again after the latest rest or shake, as the rules keep it busy. */
  busyUntil: PlayMs;
}

/** A fuzzball at peace: at rest with the rest face, looking ahead, its fur flat, standing as it rests. */
export const AT_PEACE: Mood = {
  face: "rest",
  gaze: { x: 0, y: 0 },
  lift: 0,
  stretch: 0,
  rise: 0,
};

/** Returns a memory of no past, as a game begins. */
export function createMemory(): LifeMemory {
  return {
    wokeAt: new Map(),
    shookAt: null,
    glance: null,
    busyUntil: playMsOf(0),
  };
}

/**
 * Returns each fuzzball's mood, from the game, what the life remembers, the
 * time of play, the view's feel, whether the player welcomes motion, and the
 * life's feel: those in the tray by their ids, and those of the clump in
 * play by `clumpFuzzballId()` of their places among its shape's cells.
 *
 * Stand-in (V3): no fuzzball in the tray dozes, wakes or blinks.
 */
export function moodsOf(
  game: ShownGame,
  memory: LifeMemory,
  now: PlayMs,
  _feel: Feel,
  motion = true,
  life: LifeFeel = PINNED_LIFE_FEEL,
): Moods {
  const moods = new Map<number, Mood>();
  const sight = sightOf(game.tray, life);
  game.tray.forEach((cell, index) => {
    if (cell === null) return;
    moods.set(cell.id, restingMood(squareOf(index, COLUMNS), sight, life));
  });
  if (game.clump !== null) {
    const falling = fallingMood(memory, now, life);
    squaresOf(game.clump).forEach((_, place) => {
      moods.set(clumpFuzzballId(place), falling);
    });
    // Set last, so the landing tell comes before worry and the gap's look.
    if (now >= memory.busyUntil) {
      const { restsOn, snug } = landingOf(game.tray, game.clump);
      const waiting = waitingMood(snug, now, motion, life);
      for (const { cell } of restsOn) moods.set(cell.id, waiting);
    }
  }
  return moods;
}

/**
 * Keeps in the memory what the life needs of an event, heard at a time of
 * play: a rest and a shake by the steps they carry, and a move by the time it
 * was heard, so without one it keeps no glance.
 *
 * Stand-in (V3): it keeps the clump's moves and how long the pile is busy
 * alone, nothing of what a rest or a shake wakes.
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
    case "rested":
    case "shook":
      memory.busyUntil = playMsAtStep(event.busyUntil);
      return;
    case "turned":
    case "refused":
    case "stepped":
    case "pocketed":
    case "meterFull":
    case "level":
    case "nearRim":
    case "over":
      return;
  }
}

/**
 * Returns how a fuzzball at rest looks at what it sees of the pile: worried,
 * looking up, in the top rows of a pile near the rim; at the gap of its row
 * where that is 1 short; and otherwise at peace.
 */
function restingMood(
  { x, y }: Square,
  { gaps, worriedTo }: PileSight,
  life: LifeFeel,
): Mood {
  if (worriedTo !== null && y <= worriedTo) {
    return { ...AT_PEACE, face: "worry", gaze: { x: 0, y: -life.worryLook } };
  }
  const gap = gaps.get(y);
  return gap === undefined
    ? AT_PEACE
    : { ...AT_PEACE, gaze: { x: Math.sign(gap - x), y: 0 } };
}

/** Returns how the clump in play looks as it falls: down, and the way it last moved while its glance lasts. */
function fallingMood(memory: LifeMemory, now: PlayMs, life: LifeFeel): Mood {
  const { glance } = memory;
  const aside =
    glance !== null && now - glance.at < life.glanceMs
      ? glance.way * life.glance
      : 0;
  return { ...AT_PEACE, gaze: { x: aside, y: 1 } };
}

/**
 * Returns how a fuzzball the clump will land on waits for it, as the pile
 * tells where it lands: looking up, smiling where it will fit with no gap
 * under it, and, where the player welcomes motion, standing taller and
 * bobbing.
 */
function waitingMood(
  snug: boolean,
  now: PlayMs,
  motion: boolean,
  life: LifeFeel,
): Mood {
  return {
    ...AT_PEACE,
    face: snug ? "happy" : "rest",
    gaze: { x: 0, y: -1 },
    ...(motion
      ? {
          stretch: life.tellStretch,
          rise: life.tellBob * (1 + Math.sin(now / life.tellBobRadianMs)),
        }
      : {}),
  };
}
