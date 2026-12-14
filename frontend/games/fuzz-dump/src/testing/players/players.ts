// The design's sketch's four players. None of them is a person: a player
// never slides a clump under an overhang, and its slips are dice, so what
// their games measure is how the rules compare, not how long a person
// lasts.

/** Every player, by name, in the order the sketch's figures list them. */
export const PLAYER_NAMES = [
  "careful",
  "steady",
  "casual",
  "new",
] as const satisfies readonly string[];

/** One of the players, such as "casual". */
export type PlayerName = (typeof PLAYER_NAMES)[number];

/** Describes how a player plays. */
export interface Player {
  /** Whether it uses the pocket. */
  readonly pockets: boolean;
  /** The chance that it takes the best place on offer, and otherwise, with the same chance, the next best, and so on down. */
  readonly care: number;
  /** The chance that a clump lands a column off at level 1. */
  readonly slip: number;
  /** How much that chance grows each level past 1. */
  readonly slipPerLevel: number;
  /** Whether it shakes the pile. */
  readonly shakes: boolean;
}

/** Each player, by name, as the sketch has them. */
export const PLAYERS = {
  careful: {
    pockets: true,
    care: 1,
    slip: 0,
    slipPerLevel: 0,
    shakes: true,
  },
  steady: {
    pockets: false,
    care: 0.9,
    slip: 0.01,
    slipPerLevel: 0.008,
    shakes: true,
  },
  casual: {
    pockets: false,
    care: 0.75,
    slip: 0.03,
    slipPerLevel: 0.014,
    shakes: true,
  },
  new: {
    pockets: false,
    care: 0.6,
    slip: 0.06,
    slipPerLevel: 0.02,
    shakes: true,
  },
} as const satisfies Readonly<Record<PlayerName, Player>>;
