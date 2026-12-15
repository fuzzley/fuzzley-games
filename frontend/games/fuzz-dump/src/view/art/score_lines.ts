// The words of the lines over the board, a clear's points and a chain's
// mark, and the numbers of their look.

import { formatPoints } from "@fz/core/format";

/** How a line over the board is written: its size and the outline round it, in shares of a square, and its weight. */
export const LINE_LOOK = { size: 0.62, outline: 0.12, weight: 700 } as const;

/** Returns the words a clear's points show: "+1,200". */
export function pointsWords(points: number): string {
  return `+${formatPoints(points)}`;
}

/** Returns the words a chain's mark shows, from the wave's place in its chain: "×2". */
export function chainWords(times: number): string {
  return `×${String(times)}`;
}
