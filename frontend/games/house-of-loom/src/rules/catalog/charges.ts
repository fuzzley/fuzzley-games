// The 4 charges of static, from fur brushed flat to fur on end.

import { isOneOf } from "@fz/core/records";

/** Every charge, from Sleek, a look's charge 0, to Frizzy, its charge 3. */
export const CHARGES = [
  "sleek",
  "soft",
  "fluffy",
  "frizzy",
] as const satisfies readonly string[];

/** A charge by its name, such as "fluffy". */
export type ChargeName = (typeof CHARGES)[number];

/** Describes the words a player reads of a charge, as the catalog lists them: its name and its line. */
export interface ChargeWords {
  readonly id: ChargeName;
  /** The word a player reads on its tile. */
  readonly name: string;
  /** The line a player reads of it on its shelf. */
  readonly line: string;
}

/** The words a player reads of each charge, by its name, from Sleek to Frizzy. */
export const CHARGE_WORDS = {
  sleek: { id: "sleek", name: "Sleek", line: "Fur brushed down flat." },
  soft: { id: "soft", name: "Soft", line: "Fur at rest." },
  fluffy: {
    id: "fluffy",
    name: "Fluffy",
    line: "Fur puffed up with a little static.",
  },
  frizzy: {
    id: "frizzy",
    name: "Frizzy",
    line: "Fur standing on end, with sparks.",
  },
} as const satisfies Readonly<Record<ChargeName, ChargeWords>>;

/** Every charge a look takes, by its place in {@link CHARGES}, from Sleek to Frizzy. */
export const CHARGE_LEVELS = [0, 1, 2, 3] as const satisfies readonly number[];

/** A look's charge of static: its charge's place in {@link CHARGES}. */
export type Charge = (typeof CHARGE_LEVELS)[number];

/** Returns whether a value is a look's charge: a whole number from 0 to 3. */
export function isCharge(value: unknown): value is Charge {
  return isOneOf(value, CHARGE_LEVELS);
}

/** Returns the words a player reads of a look's charge. */
export function chargeWordsOf(charge: Charge): ChargeWords {
  return CHARGE_WORDS[CHARGES[charge]];
}
