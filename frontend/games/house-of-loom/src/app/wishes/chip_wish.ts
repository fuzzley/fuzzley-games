// What a visit's wish chip reads, and what is said as a tap grants or
// breaks a wish: each wish by its chip's words, and how many are granted.

import type { WishTurn, Wishes } from "../../rules/judge/judged";

/** Describes a wish its chip shows by its words. */
export interface PlainChipWish {
  /** The words its chip reads, such as "A hat", in the game's words. */
  readonly words: string;
  readonly secret?: false;
}

/** Describes a secret wish: its chip reads "A secret wish" until it is granted, and the visitor gives a hint at it. */
export interface SecretChipWish {
  /** The words its chip reads once it is granted. */
  readonly words: string;
  readonly secret: true;
  /** What the visitor says of it, such as "I stay up late to look at the sky." */
  readonly hint: string;
}

/** Describes a wish as its chip shows it, plain or secret. */
export type ChipWish = PlainChipWish | SecretChipWish;

/** What a secret wish's chip reads until it is granted. */
const SECRET_WORDS = "A secret wish";

/** Returns what a wish's chip reads: its words, or "A secret wish" for a secret wish not granted. */
export function chipWords(wish: ChipWish, granted: boolean): string {
  return wish.secret === true && !granted ? SECRET_WORDS : wish.words;
}

/**
 * Returns what is said of the wishes a tap granted and broke, such as "A
 * hat: granted. 1 of 3.", each by what its chip reads now, then, where one
 * was granted, how many are granted: or "" where the tap changed none.
 *
 * The game says it after its own words for the tap, in one announcement
 * ("Beanie on. A hat: granted. 1 of 3."), since the announcer says one
 * thing at a time.
 */
export function wishTurnWords(
  wishes: Wishes<ChipWish>,
  { ticked, unticked }: WishTurn,
  granted: Wishes<boolean>,
): string {
  const said = [
    ...ticked.map((at) => `${chipWords(wishes[at], true)}: granted.`),
    ...unticked.map(
      (at) => `${chipWords(wishes[at], false)}: no longer granted.`,
    ),
  ];
  if (ticked.length > 0) {
    const count = granted.filter(Boolean).length;
    said.push(`${String(count)} of ${String(granted.length)}.`);
  }
  return said.join(" ");
}
