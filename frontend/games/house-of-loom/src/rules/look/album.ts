// The album as the game keeps it (decision 18): up to 24 looks, oldest
// first, kept apart from the game under a key of their own, and read back
// with each look as `readLook()` reads one.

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

/** Describes the album as storage keeps it: its looks, oldest first. */
export interface SavedAlbum {
  readonly looks: readonly Look[];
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
