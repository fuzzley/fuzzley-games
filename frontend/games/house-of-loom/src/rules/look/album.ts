// The album as the game keeps it (decision 18): up to 24 looks, oldest
// first, kept apart from the game under a key of their own, and read back
// with each look as `readLook()` reads one; plus keeping a look as the
// newest, deleting one, and listing them newest first.

import { isRecord } from "@fz/core/json";
import type { Look } from "./look";
import { readLook } from "./saved_look";

/** The most looks the album keeps (decision 18). */
export const ALBUM_MOST = 24;

/**
 * The version of the album as storage keeps it, under
 * `house-of-loom-album`; the shell's reader drops any other.
 */
export const ALBUM_VERSION = 1;

/** Describes a look kept in the album, as the album shows it: the look, and its place in the album. */
export interface KeptLook<L = Look> {
  readonly look: L;
  /** Its place in the album, oldest first, as `deleteLook()` takes it. */
  readonly at: number;
}

/** Describes the album as storage keeps it: its looks, oldest first. */
export interface SavedAlbum {
  readonly looks: readonly Look[];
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

/** Returns what storage keeps of the album. */
export function savedAlbumOf(album: readonly Look[]): SavedAlbum {
  return { looks: album };
}

/**
 * Returns the album read back as it was kept, oldest first: each look as
 * `readLook()` reads one, a value that is no look's record dropped, and
 * none past the most the album keeps; or none where it isn't an album's
 * record at all.
 */
export function readAlbum(value: unknown): readonly Look[] {
  const stored = isRecord(value) ? value["looks"] : undefined;
  if (!Array.isArray(stored)) return [];
  const looks: readonly unknown[] = stored;
  return looks
    .flatMap((each) => {
      const look = readLook(each);
      return look === null ? [] : [look];
    })
    .slice(0, ALBUM_MOST);
}
