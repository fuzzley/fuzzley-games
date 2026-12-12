import type { PileRole } from "@/engine/core/card/card_pile";

/**
 * Spells, once, each part a pile plays in more than one game, which each
 * game's own roles take their values from.
 */
export const STANDARD_ROLES = {
  /** The pile cards are drawn or dealt from. */
  STOCK: "stock",
  /** The pile drawn cards are turned onto. */
  WASTE: "waste",
  /** A pile cards are played onto, which the game is won by filling. */
  FOUNDATION: "foundation",
  /** A column on the board. */
  TABLEAU: "tableau",
  /** A place that holds one card at most. */
  CELL: "cell",
  /** A pile dealt aside, whose cards wait to be played. */
  RESERVE: "reserve",
  /** Where cards go once they leave play. */
  DISCARD: "discard",
  /** The card turned up and not yet played. */
  HAND: "hand",
  /** The marker pressed to redeal, which never holds a card. */
  REDEAL: "redeal",
} as const satisfies Record<string, PileRole>;
