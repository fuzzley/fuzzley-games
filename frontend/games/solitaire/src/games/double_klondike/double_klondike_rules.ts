import type { PileRole } from "@/engine/core/card/card_pile";
import { Rank } from "@/engine/core/card/playing_card";
import {
  type PlacementRule,
  byEmptiness,
  cardIs,
  hasRank,
} from "@/engine/tableau/rules/placement";
import {
  descendingAlternatingColor,
  suitFoundation,
} from "@/engine/tableau/rules/builds";
import { STANDARD_ROLES } from "../common/pile_roles";

/** The parts a pile can play in a Double Klondike game. */
export const DoubleKlondikeRole = {
  /** The face-down draw pile. */
  STOCK: STANDARD_ROLES.STOCK,
  /** The face-up pile of drawn cards. */
  WASTE: STANDARD_ROLES.WASTE,
  /** A suit pile built up from Ace to King. */
  FOUNDATION: STANDARD_ROLES.FOUNDATION,
  /** A board column built down in alternating colors. */
  TABLEAU: STANDARD_ROLES.TABLEAU,
} as const satisfies Record<string, PileRole>;

/** Names one of the parts a Double Klondike pile can play. */
export type DoubleKlondikeRole =
  (typeof DoubleKlondikeRole)[keyof typeof DoubleKlondikeRole];

/**
 * A Double Klondike column: a King starts an empty one, and anything after
 * builds down in alternating colors.
 */
export const DOUBLE_KLONDIKE_TABLEAU_RULE: PlacementRule = byEmptiness(
  cardIs(hasRank(Rank.KING)),
  descendingAlternatingColor,
);

/** A Double Klondike foundation: the standard Ace-up-by-suit pile. */
export const DOUBLE_KLONDIKE_FOUNDATION_RULE: PlacementRule = suitFoundation;
