// The pile's life (C6): each fuzzball's face, where it looks and how it
// stands, worked out from the game, what the life remembers and the time
// alone, so the same moment always looks the same. The eyes follow the game,
// never the pointer.

import type { Shift } from "@fz/core/motion";
import { itemAt } from "@fz/core/records";
import { beatsOf } from "../../rules/beats/beats";
import { type Clump, turnedCellsOf } from "../../rules/clumps/clump";
import type { RestRecord } from "../../rules/game/records";
import type { ShownGame } from "../../rules/game/shown";
import type { PlayEvent } from "../../rules/play/events";
import type { Timing } from "../../rules/timing";
import { landingOf } from "../../rules/tray/landing";
import {
  COLUMNS,
  type Placed,
  type Tray,
  sameCells,
} from "../../rules/tray/tray";
import type { Eyes } from "../art/frame_names";
import { clumpFuzzballId } from "../board/clump_ids";
import { nodsOffAfterMs } from "../timeline/end";
import type { Feel } from "../timeline/feel";
import { type PlayMs, playMsAtStep, playMsOf } from "../timeline/play_ms";
import { isBlinking } from "./blink";
import { isDozing } from "./doze";
import type { LifeFeel } from "./life_feel";
import { type PileSight, sightOf } from "./pile_sight";

/** Describes how a fuzzball looks of itself: its face, where it looks, and how it stands. */
export interface Mood {
  /** Its face, or worry, the game's own look of the eyes. */
  readonly face: Eyes;
  /** Where its eyes look, each way a share of the farthest they look, from -1 to 1. */
  readonly gaze: Readonly<Shift>;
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
  /**
   * The timing a clump the game ended on nods off by: the latest rest's,
   * whose moment plays an end the rest brought, or the end's own where no
   * rest brought it, as where the clump out of the pocket had no room; or
   * null before the life heard either.
   */
  timing: Timing | null;
}

/** A fuzzball at peace: at rest with the rest face, looking ahead, standing as it rests. */
export const AT_PEACE: Mood = {
  face: "rest",
  gaze: { x: 0, y: 0 },
  stretch: 0,
  rise: 0,
};

/** Returns a memory of no past, as a game begins. */
export function createMemory(): LifeMemory {
  return {
    wokeAt: new Map(),
    landedAt: new Map(),
    shookAt: null,
    glance: null,
    busyUntil: playMsOf(0),
    timing: null,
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
  const book = new MoodBook();
  book.write(game, memory, now, feel, life);
  return book.moods;
}

/** Describes which fuzzballs the clump in play of a game shown, `game`, will land on, by their ids, and whether it lands snug, as worked out for that game. */
interface FoundLanding {
  readonly game: ShownGame;
  readonly ids: ReadonlySet<number>;
  readonly snug: boolean;
}

/** Describes a mood the book holds, written over in place as it is worked out anew. */
interface HeldMood {
  face: Eyes;
  readonly gaze: Shift;
  stretch: number;
  rise: number;
}

/**
 * Holds each fuzzball's mood as `moodsOf()` works them out, written over in
 * place frame by frame, and what they are worked out from that changes only
 * with the tray, the game shown or the life, so a frame makes nothing where
 * no fuzzball comes or goes.
 */
export class MoodBook {
  /** Each fuzzball's mood, by its id, written over in place. */
  private readonly held = new Map<number, HeldMood>();
  /** The write each fuzzball's mood was last written in, by its id. */
  private readonly writtenIn = new Map<number, number>();
  /** How many writes the book has had. */
  private writes = 0;
  /** How many moods the write under way has written. */
  private written = 0;
  /** Whether the write under way has changed a mood. */
  private changed = false;
  /** What the fuzzballs at rest see of a tray, as the life last had it. */
  private sight: {
    readonly tray: Tray;
    readonly life: LifeFeel;
    readonly sight: PileSight;
  } | null = null;
  /** Which fuzzballs the clump in play of a game shown will land on, and whether snug, or null before the first. */
  private landing: FoundLanding | null = null;
  /** A square to work a place out in, written over. */
  private readonly square = { x: 0, y: 0 };

  /** Each fuzzball's mood, by its id, as last written: the same map each time, written over in place. */
  get moods(): Moods {
    return this.held;
  }

  /**
   * Works each fuzzball's mood out anew, as `moodsOf()` has them, into the
   * moods the book holds, and returns whether any came out otherwise than
   * they were, or came or went.
   */
  write(
    game: ShownGame,
    memory: LifeMemory,
    now: PlayMs,
    feel: Feel,
    life: LifeFeel,
  ): boolean {
    this.writes += 1;
    this.written = 0;
    this.changed = false;
    if (game.over && now >= memory.busyUntil) {
      this.writeAsleep(game, memory, now, feel, life);
    } else {
      this.writeAwake(game, memory, now, feel, life);
    }
    if (this.held.size !== this.written) this.forgetUnwritten();
    return this.changed;
  }

  /** Writes the moods of a game under way: those in the tray at rest or waiting for the clump, blinking now and then, and the clump's falling. */
  private writeAwake(
    game: ShownGame,
    memory: LifeMemory,
    now: PlayMs,
    feel: Feel,
    life: LifeFeel,
  ): void {
    const { tray, clump } = game;
    const sight = this.cachedSight(tray, life);
    const landing =
      clump === null || now < memory.busyUntil
        ? null
        : this.cachedLanding(game, clump);
    const bob = life.tellBob * (1 + Math.sin(now / life.tellBobRadianMs));
    for (let place = 0; place < tray.length; place++) {
      const cell = itemAt(tray, place);
      if (cell === null) continue;
      const { id } = cell;
      // The landing tell comes before worry, the gap's look and dozing.
      if (landing?.ids.has(id) === true) {
        const face = landing.snug ? "happy" : "rest";
        this.put(
          id,
          isBlinking(id, memory, now, feel, life) ? "blink" : face,
          0,
          -1,
          life.tellStretch,
          bob,
        );
      } else {
        this.putResting(id, place, tray, sight, memory, now, feel, life);
      }
    }
    if (clump !== null) {
      const aside = glanceOf(memory, now, life);
      const count = turnedCellsOf(clump).length;
      for (let place = 0; place < count; place++) {
        this.put(clumpFuzzballId(place), "rest", aside, 1, 0, 0);
      }
    }
  }

  /**
   * Writes how a fuzzball at rest, by its place in the tray, looks at what
   * it sees of the pile: worried, looking up, in the top rows of a pile
   * near the rim; at the gap of its row where that is 1 short; dozing where
   * it has been left under others long enough; and otherwise at peace;
   * blinking now and then where it doesn't doze.
   */
  private putResting(
    id: number,
    place: number,
    tray: Tray,
    sight: PileSight,
    memory: LifeMemory,
    now: PlayMs,
    feel: Feel,
    life: LifeFeel,
  ): void {
    const x = place % COLUMNS;
    const y = (place - x) / COLUMNS;
    let face: Eyes = "rest";
    let gazeX = 0;
    let gazeY = 0;
    const gap = sight.gaps.get(y);
    if (sight.worriedTo !== null && y <= sight.worriedTo) {
      face = "worry";
      gazeY = -life.worryLook;
    } else if (gap !== undefined) {
      gazeX = Math.sign(gap - x);
    } else if (isDozing(tray, place, memory, now, life)) {
      face = "sleepy";
    }
    if (face !== "sleepy" && isBlinking(id, memory, now, feel, life)) {
      face = "blink";
    }
    this.put(id, face, gazeX, gazeY, 0, 0);
  }

  /**
   * Writes the moods of a game over: those in the tray dozing, as the end's
   * moment leaves them, and any of the clump the game ended on nodding off
   * with them, as the end's moment has each in the tray do: looking down as
   * it fell till `nodsOffAfterMs()` of its square after the pile came to
   * rest, by the memory's timing, then blinking, then dozing; or dozing at
   * once where the life heard nothing of the end, as in a game taken up
   * over, whose pile nodded off long since.
   */
  private writeAsleep(
    game: ShownGame,
    memory: LifeMemory,
    now: PlayMs,
    feel: Feel,
    life: LifeFeel,
  ): void {
    for (const cell of game.tray) {
      if (cell !== null) this.put(cell.id, "sleepy", 0, 0, 0, 0);
    }
    const { clump } = game;
    if (clump === null) return;
    const { square } = this;
    const cells = turnedCellsOf(clump);
    for (let place = 0; place < cells.length; place++) {
      const id = clumpFuzzballId(place);
      if (memory.timing === null) {
        this.put(id, "sleepy", 0, 0, 0, 0);
        continue;
      }
      const cell = itemAt(cells, place);
      square.x = clump.at.x + cell.x;
      square.y = clump.at.y + cell.y;
      const sinceMs =
        now - memory.busyUntil - nodsOffAfterMs(square, memory.timing);
      if (sinceMs < 0) {
        this.put(id, "rest", glanceOf(memory, now, life), 1, 0, 0);
      } else {
        this.put(
          id,
          sinceMs < feel.blink.blinkMs ? "blink" : "sleepy",
          0,
          0,
          0,
          0,
        );
      }
    }
  }

  /** Writes a fuzzball's mood, noting whether it came out otherwise than it was. */
  private put(
    id: number,
    face: Eyes,
    gazeX: number,
    gazeY: number,
    stretch: number,
    rise: number,
  ): void {
    const mood = this.held.get(id);
    if (mood === undefined) {
      this.held.set(id, {
        face,
        gaze: { x: gazeX, y: gazeY },
        stretch,
        rise,
      });
      this.changed = true;
    } else if (
      mood.face !== face ||
      mood.gaze.x !== gazeX ||
      mood.gaze.y !== gazeY ||
      mood.stretch !== stretch ||
      mood.rise !== rise
    ) {
      mood.face = face;
      mood.gaze.x = gazeX;
      mood.gaze.y = gazeY;
      mood.stretch = stretch;
      mood.rise = rise;
      this.changed = true;
    }
    this.writtenIn.set(id, this.writes);
    this.written += 1;
  }

  /** Lets go of the moods of fuzzballs the latest write didn't write, gone from the game. */
  private forgetUnwritten(): void {
    for (const [id, write] of this.writtenIn) {
      if (write !== this.writes) {
        this.writtenIn.delete(id);
        this.held.delete(id);
        this.changed = true;
      }
    }
  }

  /**
   * Returns what the fuzzballs at rest see of a tray, worked out again only
   * for another life or a tray holding other fuzzballs, not for the copy
   * each game shown holds.
   */
  private cachedSight(tray: Tray, life: LifeFeel): PileSight {
    const { sight } = this;
    if (sight !== null && sight.life === life && sameCells(sight.tray, tray)) {
      return sight.sight;
    }
    const seen = sightOf(tray, life);
    this.sight = { tray, life, sight: seen };
    return seen;
  }

  /**
   * Returns which fuzzballs a game's clump in play will land on, handed in
   * as `clump`, which must be `game.clump`, worked out again only for
   * another game shown.
   */
  private cachedLanding(game: ShownGame, clump: Clump): FoundLanding {
    const { landing } = this;
    if (landing !== null && landing.game === game) return landing;
    const { restsOn, snug } = landingOf(game.tray, clump);
    const found = {
      game,
      ids: new Set(restsOn.map(({ cell }) => cell.id)),
      snug,
    };
    this.landing = found;
    return found;
  }
}

/**
 * Keeps in the memory what the life needs of an event that came at a time
 * of play: a rest, a shake and the game's end by the steps they carry, the
 * pile at rest as the game ends, the timing a clump the game ended on nods
 * off by, and a move by that time.
 */
export function remember(
  memory: LifeMemory,
  event: PlayEvent,
  now: PlayMs,
): void {
  switch (event.type) {
    case "arrived":
      memory.glance = null;
      return;
    case "moved":
      memory.glance = { way: event.by, at: now };
      return;
    case "rested":
      rememberRest(memory, event.record, playMsAtStep(event.at), event.timing);
      memory.busyUntil = playMsAtStep(event.busyUntil);
      memory.timing = event.timing;
      return;
    case "shook":
      memory.shookAt = playMsAtStep(event.at);
      forget(memory, event.record.cleared);
      memory.busyUntil = playMsAtStep(event.busyUntil);
      return;
    case "over":
      memory.busyUntil = playMsAtStep(event.at);
      // A rest that ended the game plays its end by the rest's own timing.
      if (!event.byRest) memory.timing = event.timing;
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

/** Returns how far the clump in play looks aside as it falls: the way it last moved while its glance lasts, or none. */
function glanceOf(memory: LifeMemory, now: PlayMs, life: LifeFeel): number {
  const { glance } = memory;
  return glance !== null && now - glance.at < life.glanceMs
    ? glance.way * life.glance
    : 0;
}
