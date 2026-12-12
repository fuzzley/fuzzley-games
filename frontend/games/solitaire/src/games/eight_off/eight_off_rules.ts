import type { PileRole } from "@/engine/core/card/card_pile";
import { Rank } from "@/engine/core/card/playing_card";
import {
  type PlacementRule,
  cardIs,
  hasRank,
} from "@/engine/tableau/rules/placement";
import {
  cellStagingLimit,
  singleCardCell,
  suitFoundation,
} from "@/engine/tableau/rules/builds";
import { isSameSuitRun } from "@/engine/tableau/rules/adjacency";
import { type ColumnRules, runColumn } from "@/engine/tableau/rules/run_column";
import { STANDARD_ROLES } from "../common/pile_roles";

/**
 * The parts a pile can play in an Eight Off game, or in Seahaven Towers,
 * which plays by the same rules with fewer cells and another deal.
 */
export const EightOffRole = {
  /** A single-card holding cell. */
  CELL: STANDARD_ROLES.CELL,
  /** A suit pile built up from Ace to King. */
  FOUNDATION: STANDARD_ROLES.FOUNDATION,
  /** A board column built down in a single suit. */
  TABLEAU: STANDARD_ROLES.TABLEAU,
} as const satisfies Record<string, PileRole>;

/** Names one of the parts an Eight Off or Seahaven Towers pile can play. */
export type EightOffRole = (typeof EightOffRole)[keyof typeof EightOffRole];

/**
 * How many cards may be moved at once: `free cells + 1`, as
 * {@link cellStagingLimit} explains.
 */
export const supermoveLimit = cellStagingLimit(EightOffRole.CELL);

/**
 * An Eight Off or Seahaven Towers column: only a King may start an empty one,
 * anything after builds down in the same suit, and no more may move at once
 * than the cells can actually shuffle around.
 */
export const EIGHT_OFF_COLUMN: ColumnRules = runColumn({
  adjacent: isSameSuitRun,
  whenEmpty: cardIs(hasRank(Rank.KING)),
  maxStack: supermoveLimit,
});

/** A free cell: one card, any card. */
export const EIGHT_OFF_CELL_RULE: PlacementRule = singleCardCell;

/** A foundation: the standard Ace-up-by-suit pile. */
export const EIGHT_OFF_FOUNDATION_RULE: PlacementRule = suitFoundation;
