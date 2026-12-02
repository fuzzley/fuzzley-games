// The colors a granted wish's mark is drawn in, as the design's
// sketch/room/screen.mjs wishLine() draws it: a disc of the palette's good,
// its check white where the accent's words are white, and the page's color
// where they are dark.

import type { ArtPalette } from "../art/art_palette";

/** Describes the colors a granted wish's mark is drawn in: its disc, and the check on it. */
export interface WishInks {
  readonly granted: number;
  readonly onGranted: number;
}

/** White, as the accent's words are in a palette that writes them light. */
const WHITE = 0xffffff;

/** Returns the colors a granted wish's mark is drawn in, in a palette. */
export function wishInks(palette: ArtPalette): WishInks {
  return {
    granted: palette.good,
    onGranted: palette.onAccent === WHITE ? WHITE : palette.page,
  };
}
