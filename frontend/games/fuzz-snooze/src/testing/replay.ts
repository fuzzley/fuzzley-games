// The recorded games: whole games a sketch of the rules played, one for each
// of its bots at each speed, kept in src/rules/golden/. This reads them, and
// plays them again on the rules, which golden.spec.ts there holds to them.
//
// A recorded game is its seed, its speed and a mark for each wave that came
// and for its end, each with the keys held in every step since the mark
// before it and what happened in them.
//
// They are pinned. Unless the owner asked for the change, a game that no
// longer matches is a fault in it, never a file to write again so it passes.
//
// A rule or a number changed at the owner's word has the games it moves
// recorded again, in the same commit and from the same seeds, as these were:
// nothing held for 60 steps, then what players/play.ts has the bot do, its
// `pace` at 1, but with the keys alone. A key slides it toward its `to` while
// that is over half a step's slide away. Jolt is pressed too in the step after
// every 1,200 the field has counted, its `steps`, where its static is then
// over a step short of full, which comes to nothing. A spec that stands on a
// moment found in one, as kept_games.ts's does, then has its moment found
// again.

import { createHash } from "node:crypto";
import { eventsSince } from "@fz/core/testing";
import type { FieldEvent } from "../rules/field/events";
import {
  type Field,
  layOut,
  steerField,
  stepField,
} from "../rules/field/field";
import casualNormal from "../rules/golden/casual-normal.json";
import casualSlow from "../rules/golden/casual-slow.json";
import newNormal from "../rules/golden/new-normal.json";
import newSlow from "../rules/golden/new-slow.json";
import steadyNormal from "../rules/golden/steady-normal.json";
import steadySlow from "../rules/golden/steady-slow.json";
import { type Speed, isSpeed } from "../rules/speed";
import { PINNED_TUNING, type Tuning } from "../rules/tuning";
import { STILL, type Steer } from "../rules/you/steer";
import { letterOf } from "./field_picture";

/** Describes how a game stood as a wave came or as it ended, and what led to it from the mark before. */
export interface RecordedMark {
  readonly wave: number;
  readonly step: number;
  readonly score: number;
  /** Where you were, in widths. */
  readonly x: number;
  /** Your static, in steps of sliding. */
  readonly static: number;
  /** How many numbers the game had drawn. */
  readonly draws: number;
  /** The keys held in each step, which {@link steersOf} reads. The second mark's begin with the steps the game waited through, which its `step` leaves out. */
  readonly presses: string;
  /** What happened, a word an event, as {@link wordOf} writes one, a space between two. */
  readonly events: string;
  /** The digest of those events' places, as {@link digestOf} takes it. */
  readonly digest: string;
}

/** Describes a recorded game. */
export interface RecordedGame {
  /** The bot that played it. */
  readonly player: string;
  readonly speed: Speed;
  readonly seed: number;
  /** One for each wave that came, the first with nothing held, and one for the end. */
  readonly marks: readonly RecordedMark[];
}

/** Every recorded game. */
export const RECORDED_GAMES: readonly RecordedGame[] = [
  newNormal,
  casualNormal,
  steadyNormal,
  newSlow,
  casualSlow,
  steadySlow,
].map(recordedGameOf);

/**
 * Returns the game a bot played at a speed.
 *
 * @throws {Error} Where none is recorded.
 */
export function recordedGame(player: string, speed: Speed): RecordedGame {
  const game = RECORDED_GAMES.find(
    (recorded) => recorded.player === player && recorded.speed === speed,
  );
  if (game === undefined) {
    throw new Error(`No game of ${player}'s is recorded at ${speed}.`);
  }
  return game;
}

/** Returns the steering of each step of a recorded game, those it waited through before its first among them. */
export function steersIn({ marks }: RecordedGame): readonly Steer[] {
  return marks.flatMap(({ presses }) => steersOf(presses));
}

/** Plays a recorded game's presses on the numbers given for Normal, and yields its field after each frame, one object for the whole of it. */
export function* fieldsOf(
  game: RecordedGame,
  normal: Tuning,
): Generator<Field> {
  const field = layOut(game.seed, game.speed, normal);
  for (const steer of steersIn(game)) {
    steerField(field, steer);
    stepField(field);
    yield field;
  }
}

/**
 * Returns a recorded game's field at the first step at which it is as asked,
 * looked for in each game in turn, every one unless told which.
 *
 * @throws {Error} Where none ever is.
 */
export function fieldWhere(
  isAsAsked: (field: Field) => boolean,
  games: readonly RecordedGame[] = RECORDED_GAMES,
): Field {
  for (const game of games) {
    for (const field of fieldsOf(game, PINNED_TUNING)) {
      if (isAsAsked(field)) return field;
    }
  }
  throw new Error("No recorded game's field is ever as asked.");
}

/** Plays a recorded game's presses on the rules, and returns a mark for each of its own, as its file writes one. */
export function replay(game: RecordedGame): readonly RecordedMark[] {
  const field = layOut(game.seed, game.speed, PINNED_TUNING);
  let heard = 0;
  return game.marks.map(({ presses }) => {
    const words: string[] = [];
    const events: FieldEvent[] = [];
    const hear = (): void => {
      const since = eventsSince(field.events, heard);
      events.push(...since);
      words.push(...since.map((event) => wordOf(event, field.steps)));
      heard = field.events.latest;
    };
    hear();
    for (const steer of steersOf(presses)) {
      steerField(field, steer);
      stepField(field);
      hear();
    }
    return {
      wave: field.wave,
      step: field.steps,
      score: field.score,
      x: field.you.x,
      static: field.you.static,
      draws: field.draws,
      presses,
      events: words.join(" "),
      digest: digestOf(events),
    };
  });
}

/** A run of steps as a mark writes it: what is held, `l` or `r` for a slide, `s` for sparks and `j` for a jolt, or `-` for nothing, and for how many steps, one or more. */
const RUN = /^(?:-|(?=[lrsj])([lr])?(s)?(j)?)([1-9]\d*)$/;

/**
 * Returns the steering of each step that a mark's presses hold.
 *
 * @throws {Error} For a run of no such form.
 */
export function steersOf(presses: string): readonly Steer[] {
  if (presses === "") return [];
  return presses.split(" ").flatMap((run) => {
    const read = RUN.exec(run);
    if (read === null) throw new Error(`"${run}" is no run of presses.`);
    const [, way, sparks, jolt, steps] = read;
    const steer: Steer = {
      ...STILL,
      way: way === undefined ? 0 : way === "l" ? -1 : 1,
      sparks: sparks !== undefined,
      jolt: jolt !== undefined,
    };
    return Array.from({ length: Number(steps) }, () => steer);
  });
}

/**
 * Returns an event as a mark writes it: its step, its kind, its place, its
 * sleeper's letter, its count, what brought it on and where it set out from,
 * a comma between two.
 *
 * A place is to a hundredth of a width. What is 0 or null is left empty, and
 * so are the commas after the last that isn't.
 */
export function wordOf(event: Readonly<FieldEvent>, step: number): string {
  const { kind, x, y, sleeper, count, by, fromX, fromY } = event;
  const parts = [
    hundredthsOf(x),
    hundredthsOf(y),
    sleeper && letterOf(sleeper),
    count,
    by,
    hundredthsOf(fromX),
    hundredthsOf(fromY),
  ];
  const written = parts.map((part) => (part ? String(part) : ""));
  return [step, kind, ...written].join(",").replace(/,+$/, "");
}

/** Returns the digest of events' places, in which a difference in the last bit of one shows: the first 8 hex digits of the SHA-256 of their JSON, unrounded. */
export function digestOf(events: readonly Readonly<FieldEvent>[]): string {
  const places = events.map(({ x, y, fromX, fromY }) => [x, y, fromX, fromY]);
  const hash = createHash("sha256").update(JSON.stringify(places));
  return hash.digest("hex").slice(0, 8);
}

/** Returns a recorded game as its file holds it, or throws for one of no speed of the rules'. */
function recordedGameOf(
  file: Omit<RecordedGame, "speed"> & { readonly speed: string },
): RecordedGame {
  const { speed } = file;
  if (!isSpeed(speed)) throw new Error(`No game is played at "${speed}".`);
  return { ...file, speed };
}

/** Returns a length to a hundredth of a width. */
function hundredthsOf(length: number): number {
  return Math.round(length * 100) / 100;
}
