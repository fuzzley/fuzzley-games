/** Describes the numbers of the fuzzballs' life (C9): how they look about as the game goes on. */
export interface LifeFeel {
  /** How far the clump in play glances the way it moves, as a share of the farthest its eyes look. */
  readonly glance: number;
  /** How long a glance lasts after a move, in milliseconds. */
  readonly glanceMs: number;
}

/** The numbers of the fuzzballs' life, as the design and its sketch pin them. */
export const PINNED_LIFE_FEEL: LifeFeel = {
  glance: 0.7,
  glanceMs: 220,
};
