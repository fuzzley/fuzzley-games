// Shared types and hit-origin helpers for moves played by hand.

import type { Goal } from "../../../rules/catalog/goals";
import type { EncoreRecord, Hit, MoveRecord } from "../../../rules/move/record";
import type { BoardPicture, GameOptions } from "../../board_picture";

/** Describes a move played by hand, on the game `gameFrom()` makes of its picture and options. */
export interface MoveFixture {
  readonly picture: BoardPicture;
  readonly options: GameOptions;
  readonly record: MoveRecord;
}

/** Describes the encore played by hand, on a game whose goals are met. */
export interface EncoreFixture {
  readonly picture: BoardPicture;
  readonly options: GameOptions;
  readonly record: EncoreRecord;
}

/** Describes where a hit came from, as a record says of every hit a bunch or a blast makes. */
export type Struck = Pick<
  Extract<Hit, { what: "gathered" }>,
  "square" | "step" | "blast"
>;

/** A goal no fixture's move meets, so that its game plays on. */
export const PLAYING: Goal = { what: "gather", kind: "pink", count: 30 };

/** Returns where a hit on a square in a bunch came from. */
export function inBunch(square: number): Struck {
  return { square, step: 0, blast: null };
}

/** Returns where a hit on a square beside a bunch came from. */
export function besideBunch(square: number): Struck {
  return { square, step: 1, blast: null };
}

/** Returns where a hit on a square a blast struck came from: the blast, by its place in the wave's, and the step it struck at. */
export function byBlast(square: number, step: number, blast: number): Struck {
  return { square, step, blast };
}
