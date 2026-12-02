// What the fur's shelves do to a look's fur: a cut, a dye, a pattern and
// its second dye, and the charge of static, put by a tile, stepped a level
// by a key, or sprung to the nearest level as a hold lets go.

import { itemAt } from "@fz/core/records";
import { CHARGE_LEVELS, type Charge } from "../catalog/charges";
import type { CutId } from "../catalog/cuts";
import type { DyeId } from "../catalog/dyes";
import type { PatternId } from "../catalog/patterns";
import type { Look } from "./look";
import type { Restyled } from "./restyled";

/** The second dye a pattern takes where it was given none, which a look leaves out. */
export const SECOND_DYE = "cotton" satisfies DyeId;

/** Returns a look with its fur given a cut, or null where it has that cut already. */
export function cutFur(look: Look, cut: CutId): Restyled | null {
  if (look.cut === cut) return null;
  return {
    look: { ...look, cut },
    change: { kind: "cut", was: look.cut, is: cut },
  };
}

/** Returns a look with its fur given a dye, or null where it has that dye already. */
export function dyeFur(look: Look, dye: DyeId): Restyled | null {
  if (look.dye === dye) return null;
  return {
    look: { ...look, dye },
    change: { kind: "dye", part: "fur", was: look.dye, is: dye },
  };
}

/** Returns a look with its fur given a pattern, its second dye as it was, or null where it has that pattern already. */
export function patternFur(look: Look, pattern: PatternId): Restyled | null {
  if (look.pattern === pattern) return null;
  return {
    look: { ...look, pattern },
    change: { kind: "pattern", was: look.pattern, is: pattern },
  };
}

/** Returns the second dye a look's pattern shows: the one it was given, or else Cotton white. */
export function secondOf(look: Look): DyeId {
  return look.second ?? SECOND_DYE;
}

/**
 * Returns a look with its pattern given a second dye, as a swatch on the
 * pattern's shelf gives it, the dye left out where it is Cotton white, or
 * null where the fur is plain or its pattern shows that dye already.
 */
export function dyeSecond(look: Look, dye: DyeId): Restyled | null {
  const was = secondOf(look);
  if (look.pattern === "plain" || was === dye) return null;
  return {
    look: withSecond(look, dye),
    change: { kind: "dye", part: "second", was, is: dye },
  };
}

/** Returns a look with its pattern's second dye, left out where it is Cotton white. */
export function withSecond(look: Look, dye: DyeId): Look {
  if (dye !== SECOND_DYE) return { ...look, second: dye };
  const { second: _given, ...ungiven } = look;
  return ungiven;
}

/** Returns a look with its fur at a charge, as a charge's tile puts it, or null where it is at that charge already. */
export function chargeFur(look: Look, charge: Charge): Restyled | null {
  if (look.charge === charge) return null;
  return {
    look: { ...look, charge },
    change: { kind: "charge", was: look.charge, is: charge },
  };
}

/**
 * Returns a look with its fur's charge stepped up a level, from Frizzy
 * round to Sleek, as Enter on the fuzzball or C steps it, since a key
 * can't be held as a finger can.
 */
export function stepCharge(look: Look): Restyled {
  const next = itemAt(CHARGE_LEVELS, (look.charge + 1) % CHARGE_LEVELS.length);
  return {
    look: { ...look, charge: next },
    change: { kind: "charge", was: look.charge, is: next },
  };
}

/**
 * Returns a look with its fur sprung to the level nearest the one a hold
 * reached as it is let go, a level between two springing up from the
 * half, or null where that is the charge it had.
 *
 * The level a hold reached is the view's to work out, from how long it
 * was held.
 */
export function springCharge(look: Look, reached: number): Restyled | null {
  const nearest = CHARGE_LEVELS.reduce((best, level) =>
    Math.abs(level - reached) <= Math.abs(best - reached) ? level : best,
  );
  return chargeFur(look, nearest);
}
