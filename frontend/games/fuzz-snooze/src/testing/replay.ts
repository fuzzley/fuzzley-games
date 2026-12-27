// The recorded games: whole games a sketch of the rules played, one for each
// of its bots at each speed, kept in src/rules/golden/. This reads them, and
// writes an event as they do.
//
// A recorded game is its seed, its speed and a mark for each wave that came
// and for its end, each with the keys held in every step since the mark
// before it and what happened in them.

import { createHash } from "node:crypto";
import { keysOf } from "@fz/core/records";
import type { FieldEvent } from "../rules/field/events";
import { LETTERS } from "../rules/flocks/flocks";
import type { SleeperKind } from "../rules/flocks/kinds";
import casualNormal from "../rules/golden/casual-normal.json";
import casualSlow from "../rules/golden/casual-slow.json";
import newNormal from "../rules/golden/new-normal.json";
import newSlow from "../rules/golden/new-slow.json";
import steadyNormal from "../rules/golden/steady-normal.json";
import steadySlow from "../rules/golden/steady-slow.json";
import { type Speed, isSpeed } from "../rules/speed";
import { STILL, type Steer } from "../rules/you/steer";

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

/** Returns the letter a flock's plan writes a kind of sleeper with. */
function letterOf(kind: SleeperKind): string {
  const letter = keysOf(LETTERS).find((each) => LETTERS[each] === kind);
  if (letter === undefined) throw new Error(`No letter writes a ${kind}.`);
  return letter;
}

/** Returns a length to a hundredth of a width. */
function hundredthsOf(length: number): number {
  return Math.round(length * 100) / 100;
}
