// What the album does with its looks: one kept as its newest, while it
// holds fewer than the most it may, any one deleted, and all shown newest
// first, each with its place. `album.ts` sets the most, and keeps the album
// in storage.

/** Describes a look kept in the album, as the album shows it: the look, and its place in the album. */
export interface KeptLook<L> {
  readonly look: L;
  /** Its place in the album, oldest first, as `deleteLook()` takes it. */
  readonly at: number;
}

/** Returns an album with a look kept as its newest, or null where it holds the most it may already. */
export function keepLook<L>(
  album: readonly L[],
  look: L,
  most: number,
): readonly L[] | null {
  if (album.length >= most) return null;
  return [...album, look];
}

/** Returns an album without the look at a place in it, or null where it holds none there. */
export function deleteLook<L>(
  album: readonly L[],
  at: number,
): readonly L[] | null {
  if (!Number.isInteger(at) || at < 0 || at >= album.length) return null;
  return album.filter((_, place) => place !== at);
}

/** Returns an album's looks as it shows them, newest first, each with its place in the album. */
export function newestFirst<L>(album: readonly L[]): readonly KeptLook<L>[] {
  return album.map((look, at) => ({ look, at })).reverse();
}
