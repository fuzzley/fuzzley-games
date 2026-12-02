// What a visit's 3 wishes come to: which a look or a room grants, its stars,
// and what one tap did to them. Each knows nothing of what a wish asks.

/** Describes a visit's 3 wishes, or one thing of each, in their order. */
export type Wishes<T> = readonly [T, T, T];

/** A wish's place among a visit's 3. */
export type WishIndex = 0 | 1 | 2;

/** A visit's stars: one for each wish granted. */
export type Stars = 0 | 1 | 2 | 3;

/** Describes a visit judged: which of its wishes are granted, and its stars. */
export interface Judged {
  readonly granted: Wishes<boolean>;
  readonly stars: Stars;
}

/** Describes what one tap did to a visit's wishes: those it granted, those it broke, and whether the visitor minds. */
export interface WishTurn {
  /** The wishes it granted, in their order. */
  readonly ticked: readonly WishIndex[];
  /** The wishes it broke, in their order. */
  readonly unticked: readonly WishIndex[];
  /**
   * Whether the visitor minds: it granted none, and the first it broke is
   * of a kind the visitor minds seeing broken, as a thing it won't wear.
   */
  readonly minded: boolean;
}
