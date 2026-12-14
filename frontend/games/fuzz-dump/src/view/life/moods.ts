// The pile's life (C6): each fuzzball's face, where it looks and how it
// stands, worked out from the game, what the life remembers and the time
// alone, so the same moment always looks the same. The eyes follow the game,
// never the pointer.

import { type Square, squareOf } from "@fz/core/grid";
import type { Shift } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import { beatsOf } from "../../rules/beats/beats";
import { squaresOf } from "../../rules/clumps/clump";
import type { RestRecord } from "../../rules/game/records";
import type { ShownGame } from "../../rules/game/shown";
import { type PlayEvent, reckonedWith } from "../../rules/play/events";
import { PINNED_TIMING, type Timing } from "../../rules/timing";
import { landingOf } from "../../rules/tray/landing";
import { COLUMNS, type Placed, type Tray } from "../../rules/tray/tray";
import type { Eyes } from "../art/frame_names";
import { clumpFuzzballId } from "../board/clump_ids";
import { nodsOffAfterMs } from "../timeline/end";
import type { Feel } from "../timeline/feel";
import { type PlayMs, playMsAtStep, playMsOf } from "../timeline/play_ms";
import { isBlinking } from "./blink";
import { isDozing } from "./doze";
import type { LifeFeel } from "./life_feel";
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

/** Describes the clump in play's last move: the way it went, left (-1) or right (1), and when in play it came. */
export interface Glance {
  readonly way: -1 | 1;
  readonly at: PlayMs;
}

/** Describes what the fuzzballs' life keeps of the past, which `remember()` writes as each event comes. */
export interface LifeMemory {
  /** When each fuzzball last woke, by its id: as it last came to rest, with its clump or at the end of a fall. */
  readonly wokeAt: Map<number, PlayMs>;
  /** When each fuzzball's clump came to rest, by its id, which wakes those beside it. */
  readonly landedAt: Map<number, PlayMs>;
  /** When the pile last shook, or null before the first shake. */
  shookAt: PlayMs | null;
  /** The clump in play's last move, or null where it has made none since it came in. */
  glance: Glance | null;
  /** When the pile is at rest again after the latest rest or shake, as the rules keep it busy, or as the game ended, which brings it to rest. */
  busyUntil: PlayMs;
  /** The timing the latest rest was reckoned with, by which a clump the game ended on nods off. */
  timing: Timing;
}

/** A fuzzball at peace: at rest with the rest face, looking ahead, its fur flat, standing as it rests. */
export const AT_PEACE: Mood = {
  face: "rest",
  gaze: { x: 0, y: 0 },
  lift: 0,
  stretch: 0,
  rise: 0,
};

/** A fuzzball dozing, its eyes shut, looking nowhere. */
const DOZING: Mood = { ...AT_PEACE, face: "sleepy" };

/** A fuzzball nodding off, the blink before it dozes. */
const NODDING: Mood = { ...AT_PEACE, face: "blink" };

/** Returns a memory of no past, as a game begins. */
export function createMemory(): LifeMemory {
  return {
    wokeAt: new Map(),
    landedAt: new Map(),
    shookAt: null,
    glance: null,
    busyUntil: playMsOf(0),
    timing: PINNED_TIMING,
  };
}

/**
 * Returns each fuzzball's mood, from the game, what the life remembers, the
 * time of play, the view's feel and the life's, as `lifeFor()` gives it for
 * the player's setting of motion: those in the tray by their ids, and those
 * of the clump in play by `clumpFuzzballId()` of their places among its
 * shape's cells.
 *
 * A fuzzball in the tray that is awake blinks now and then, keeping where it
 * looks. Once the game is over and its moment done, those in the tray doze,
 * and the clump the game ended on nods off with them.
 */
export function moodsOf(
  game: ShownGame,
  memory: LifeMemory,
  now: PlayMs,
  feel: Feel,
  life: LifeFeel,
): Moods {
  if (game.over && now >= memory.busyUntil) {
    return asleep(game, memory, now, feel, life);
  }
  const moods = new Map<number, Mood>();
  const resting: Resting = {
    tray: game.tray,
    sight: sightOf(game.tray, life),
    memory,
    now,
    life,
  };
  const waiting = waitingMoods(game, memory, now, life);
  game.tray.forEach((cell, place) => {
    if (cell === null) return;
    // The landing tell comes before worry, the gap's look and dozing.
    const mood = waiting.get(cell.id) ?? restingMood(place, resting);
    moods.set(
      cell.id,
      mood.face !== "sleepy" && isBlinking(cell.id, memory, now, feel, life)
        ? { ...mood, face: "blink" }
        : mood,
    );
  });
  if (game.clump !== null) {
    const falling = fallingMood(memory, now, life);
    squaresOf(game.clump).forEach((_, place) => {
      moods.set(clumpFuzzballId(place), falling);
    });
  }
  return moods;
}

/**
 * Returns whether two sets of moods are alike, each fuzzball in one in the
 * other with the same face, gaze, lift, stretch and rise, so what they draw
 * need not be worked out again.
 */
export function sameMoods(a: Moods, b: Moods): boolean {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const [id, mood] of a) {
    const other = b.get(id);
    if (other === undefined || !sameMood(mood, other)) return false;
  }
  return true;
}

/** Returns whether two moods are alike. */
function sameMood(a: Mood, b: Mood): boolean {
  return (
    a === b ||
    (a.face === b.face &&
      a.gaze.x === b.gaze.x &&
      a.gaze.y === b.gaze.y &&
      a.lift === b.lift &&
      a.stretch === b.stretch &&
      a.rise === b.rise)
  );
}

/**
 * Keeps in the memory what the life needs of an event that came at a time
 * of play: a rest, a shake and the game's end by the steps they carry, the
 * pile at rest as the game ends, and a move by that time, so without one it
 * keeps no glance.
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
      rememberRest(
        memory,
        event.record,
        playMsAtStep(event.at),
        reckonedWith(event),
      );
      memory.busyUntil = playMsAtStep(event.busyUntil);
      memory.timing = reckonedWith(event);
      return;
    case "shook":
      memory.shookAt = playMsAtStep(event.at);
      forget(memory, event.record.cleared);
      memory.busyUntil = playMsAtStep(event.busyUntil);
      return;
    case "over":
      memory.busyUntil = playMsAtStep(event.at);
      return;
    case "turned":
    case "refused":
    case "stepped":
    case "pocketed":
    case "meterFull":
    case "level":
    case "nearRim":
      return;
  }
}

/** Describes what the moods of the fuzzballs at rest are worked out from in a frame. */
interface Resting {
  readonly tray: Tray;
  readonly sight: PileSight;
  readonly memory: LifeMemory;
  readonly now: PlayMs;
  readonly life: LifeFeel;
}

/**
 * Returns how a fuzzball at rest, by its place in the tray, looks at what it
 * sees of the pile: worried, looking up, in the top rows of a pile
 * near the rim; at the gap of its row where that is 1 short; dozing where it
 * has been left under others long enough; and otherwise at peace.
 */
function restingMood(place: number, resting: Resting): Mood {
  const { tray, sight, memory, now, life } = resting;
  const { x, y } = squareOf(place, COLUMNS);
  if (sight.worriedTo !== null && y <= sight.worriedTo) {
    return { ...AT_PEACE, face: "worry", gaze: { x: 0, y: -life.worryLook } };
  }
  const gap = sight.gaps.get(y);
  if (gap !== undefined) {
    return { ...AT_PEACE, gaze: { x: Math.sign(gap - x), y: 0 } };
  }
  return isDozing(tray, place, memory, now, life) ? DOZING : AT_PEACE;
}

/**
 * Returns the moods of a game over: those in the tray dozing, as the end's
 * moment leaves them, and any of the clump the game ended on nodding off
 * with them.
 */
function asleep(
  game: ShownGame,
  memory: LifeMemory,
  now: PlayMs,
  feel: Feel,
  life: LifeFeel,
): Moods {
  const moods = new Map<number, Mood>();
  for (const cell of game.tray) {
    if (cell !== null) moods.set(cell.id, DOZING);
  }
  if (game.clump !== null) {
    squaresOf(game.clump).forEach((square, place) => {
      moods.set(
        clumpFuzzballId(place),
        noddingOff(square, memory, now, feel, life),
      );
    });
  }
  return moods;
}

/**
 * Returns how a fuzzball of the clump the game ended on nods off, as the
 * end's moment has each in the tray do: looking down as it fell till
 * `nodsOffAfterMs()` of its square after the pile came to rest, by the
 * timing the rest was reckoned with, then blinking, then dozing.
 */
function noddingOff(
  square: Square,
  memory: LifeMemory,
  now: PlayMs,
  feel: Feel,
  life: LifeFeel,
): Mood {
  const sinceMs =
    now - memory.busyUntil - nodsOffAfterMs(square, memory.timing);
  if (sinceMs < 0) return fallingMood(memory, now, life);
  return sinceMs < feel.blink.blinkMs ? NODDING : DOZING;
}

/**
 * Keeps in the memory what a clump's rest woke: its own fuzzballs, landed
 * at its time, and each that fell in its chain, as its fall lands by the
 * rules' beats, reckoned with the timing they were; and forgets each that
 * cleared.
 */
function rememberRest(
  memory: LifeMemory,
  record: RestRecord,
  at: PlayMs,
  timing: Timing,
): void {
  for (const { cell } of record.placed) {
    memory.wokeAt.set(cell.id, at);
    memory.landedAt.set(cell.id, at);
  }
  const { waves } = beatsOf(record, timing);
  record.waves.forEach((wave, w) => {
    forget(memory, wave.cleared);
    const { falls } = itemAt(waves, w);
    wave.falls.forEach((fall, f) => {
      const landed = playMsOf(at + itemAt(falls, f).landMs);
      for (const { cell } of fall.cells) memory.wokeAt.set(cell.id, landed);
    });
  });
}

/** Forgets fuzzballs gone from the tray. */
function forget(memory: LifeMemory, gone: readonly Placed[]): void {
  for (const { cell } of gone) {
    memory.wokeAt.delete(cell.id);
    memory.landedAt.delete(cell.id);
  }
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
 * Returns the moods of the fuzzballs the clump in play will land on, by
 * their ids, while the pile is at rest: none where there is no clump, or
 * while the pile is busy after a rest or a shake.
 */
function waitingMoods(
  game: ShownGame,
  memory: LifeMemory,
  now: PlayMs,
  life: LifeFeel,
): ReadonlyMap<number, Mood> {
  const waiting = new Map<number, Mood>();
  if (game.clump === null || now < memory.busyUntil) return waiting;
  const { restsOn, snug } = landingOf(game.tray, game.clump);
  const mood = waitingMood(snug, now, life);
  for (const { cell } of restsOn) waiting.set(cell.id, mood);
  return waiting;
}

/**
 * Returns how a fuzzball the clump will land on waits for it, as the pile
 * tells where it lands: looking up, smiling where it will fit with no gap
 * under it, standing taller and bobbing, as far as the life's numbers say,
 * which Less motion makes none.
 */
function waitingMood(snug: boolean, now: PlayMs, life: LifeFeel): Mood {
  return {
    ...AT_PEACE,
    face: snug ? "happy" : "rest",
    gaze: { x: 0, y: -1 },
    stretch: life.tellStretch,
    rise: life.tellBob * (1 + Math.sin(now / life.tellBobRadianMs)),
  };
}
