import type { PileRole } from "@/engine/core/card/card_pile";
import { rankBelowWrapping } from "@/engine/core/card/playing_card";
import type { PlacementRule } from "@/engine/tableau/rules/placement";
import { baseRankFoundation, baseRankOf } from "@/engine/tableau/rules/builds";
import { isSameSuitRunWrapping } from "@/engine/tableau/rules/adjacency";
import { type ColumnRules, runColumn } from "@/engine/tableau/rules/run_column";
import { STANDARD_ROLES } from "../common/pile_roles";

/** The parts a pile can play in a Penguin game. */
export const PenguinRole = {
  /** A suit pile built up from the beak's rank. */
  FOUNDATION: STANDARD_ROLES.FOUNDATION,
  /** One of the seven cells of the flipper, each holding one card. */
  CELL: STANDARD_ROLES.CELL,
  /** A column built down in suit. */
  TABLEAU: STANDARD_ROLES.TABLEAU,
} as const satisfies Record<string, PileRole>;

/** Names one of the parts a Penguin pile can play. */
export type PenguinRole = (typeof PenguinRole)[keyof typeof PenguinRole];

/** A foundation: the beak's rank starts it, then up in suit with wrap. */
export const PENGUIN_FOUNDATION_RULE: PlacementRule = baseRankFoundation(
  PenguinRole.FOUNDATION,
);

/**
 * A space: takes only a card of the rank below the beak, or a run headed by
 * one, since that is the rank every finished column ends on.
 */
const PENGUIN_SPACE_RULE: PlacementRule = (context) => {
  const base = baseRankOf(context.board, PenguinRole.FOUNDATION);
  return base === undefined || context.card.rank === rankBelowWrapping(base);
};

/** A column: builds down in suit, an Ace taking a King. */
export const PENGUIN_COLUMN: ColumnRules = runColumn({
  adjacent: isSameSuitRunWrapping,
  whenEmpty: PENGUIN_SPACE_RULE,
});
