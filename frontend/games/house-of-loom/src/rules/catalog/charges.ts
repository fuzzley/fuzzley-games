// The 4 charges of static, from fur brushed flat to fur on end.

/** Every charge, from Sleek, a look's charge 0, to Frizzy, its charge 3. */
export const CHARGES = [
  "sleek",
  "soft",
  "fluffy",
  "frizzy",
] as const satisfies readonly string[];

/** A charge by its name, such as "fluffy". */
export type ChargeName = (typeof CHARGES)[number];

/** A look's charge of static: its charge's place in {@link CHARGES}. */
export type Charge = 0 | 1 | 2 | 3;

/** Returns whether a value is a look's charge: a whole number from 0 to 3. */
export function isCharge(value: unknown): value is Charge {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < CHARGES.length
  );
}
